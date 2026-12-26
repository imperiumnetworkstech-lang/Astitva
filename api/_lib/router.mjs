// Every request is POST /api with { do: "name", ...details }. Three lists decide who may do what.
import { ApiError, fail } from "./util.mjs";
import { currentUser, open as accounts } from "./auth.mjs";
import { open as pages, member } from "./member.mjs";
import { member as payments } from "./pay.mjs";
import { admin } from "./admin.mjs";

const OPEN = { ...accounts, ...pages };       // anyone
const MEMBER = { ...member, ...payments };    // signed in
const ADMIN = admin;                          // role = 'admin' in the users table

function siteAddress(host, secure) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return `${secure ? "https" : "http"}://${host}`;
}

export async function handle(request) {
  const h = request.headers;
  const host = h.get("x-forwarded-host") || h.get("host") || "";
  const secure = h.get("x-forwarded-proto") === "https";
  const ctx = { cookies: h.get("cookie") || "", ip: h.get("x-real-ip") || "", secure, site: siteAddress(host, secure), cookie: null };
  const reply = (status, body) => new Response(JSON.stringify(body), {
    status, headers: { "content-type": "application/json", "cache-control": "no-store", ...(ctx.cookie ? { "set-cookie": ctx.cookie } : {}) }
  });
  try {
    // Another website can't use a visitor's sign-in: browsers always say where a request came from.
    const origin = h.get("origin");
    if (request.method !== "POST" || !/^application\/json/.test(h.get("content-type") || "") || (origin && URL.parse(origin)?.host !== host)) fail(403, "not_allowed");
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") fail(400, "bad_value");
    const name = String(body.do), has = (list) => Object.hasOwn(list, name);
    if (has(OPEN)) return reply(200, await OPEN[name](ctx, body));
    if (!has(MEMBER) && !has(ADMIN)) fail(404, "unknown_action");
    const user = await currentUser(ctx);
    if (!user) fail(401, "signed_out");
    if (has(MEMBER)) return reply(200, await MEMBER[name](ctx, body, user));
    if (user.role !== "admin") fail(403, "admins_only");
    return reply(200, await ADMIN[name](ctx, body, user));
  } catch (e) {
    if (e instanceof ApiError) return reply(e.status, { error: e.code });
    console.error(e);
    return reply(500, { error: "server_error" });
  }
}
