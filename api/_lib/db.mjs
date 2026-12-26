// The one place that talks to MySQL.
import mysql from "mysql2/promise";

const { DATABASE_URL, DATABASE_SSL, DATABASE_CA } = process.env;
if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");

export const pool = mysql.createPool({
  uri: DATABASE_URL,
  connectionLimit: 5,
  timezone: "Z",
  charset: "utf8mb4",
  decimalNumbers: true,
  stringifyObjects: true, // an object sent where text is expected can never become SQL
  ...(DATABASE_SSL === "1" ? { ssl: { rejectUnauthorized: true, ...(DATABASE_CA ? { ca: DATABASE_CA } : {}) } } : {})
});

// Online databases hang up on connections left idle for a few minutes, so one that has been
// resting for over a minute is checked before it's used.
const lastUsed = new WeakMap();
async function connection() {
  for (;;) {
    const conn = await pool.getConnection();
    const used = lastUsed.get(conn.connection);
    if (!used || Date.now() - used < 60_000) return conn;
    const alive = await Promise.race([conn.ping().then(() => true, () => false), new Promise(r => setTimeout(r, 2000, false))]);
    if (alive) return conn;
    conn.destroy();
  }
}
function release(conn) {
  lastUsed.set(conn.connection, Date.now());
  conn.release();
}

// Pass `conn` to run inside a transaction.
export async function rows(sql, params = [], conn = null) {
  if (conn) return (await conn.query(sql, params))[0];
  const c = await connection();
  try { return (await c.query(sql, params))[0]; } finally { release(c); }
}
export async function one(sql, params = [], conn = null) { return (await rows(sql, params, conn))[0] || null; }
export const run = rows;

// Saves a { column: value } row; with `update`, changes those columns if the row is already there.
const columns = (o) => Object.keys(o).map(k => `\`${k}\` = ?`).join(", ");
export function insert(table, row, conn = null, update = null) {
  return run(`INSERT INTO ${table} SET ${columns(row)}${update ? ` ON DUPLICATE KEY UPDATE ${columns(update)}` : ""}`, [...Object.values(row), ...(update ? Object.values(update) : [])], conn);
}
export function updateById(table, id, values) {
  return run(`UPDATE ${table} SET ${columns(values)} WHERE id = ?`, [...Object.values(values), id]);
}

// Everything inside happens, or none of it does.
export async function transaction(fn) {
  const conn = await connection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    release(conn);
  }
}

// MySQL hands JSON columns back parsed, MariaDB (XAMPP) as text.
export const json = (v) => typeof v === "string" ? JSON.parse(v) : v;
