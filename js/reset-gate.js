// ===================== The Digital Life Reset: who can open it =====================
// It comes with the 21-Day Alignment Journey. Members who have that get the page; everyone else
// sees what it is and how to get it. (The server also refuses to send its words: js/reset-data.js.)
import { watchAuth, ensureConsent } from "./auth.js";
import { challengeEnrolled } from "./course-logic.js";
import { petals21 } from "./reset-shared.js";

const root = document.getElementById("resetRoot");
const PAGES = { "reset": () => import("./reset.js"), "reset-assessment": () => import("./reset-assessment.js"), "blueprint": () => import("./blueprint.js") };

root.innerHTML = `<p class="rs-wait" role="status">One moment…</p>`;
const trouble = () => { root.innerHTML = `<p class="rs-wait" role="alert">We couldn't open this page. Check your connection, then reload.</p>`; };

watchAuth(async (me) => {
  if (!me || !challengeEnrolled(me, me.access)) return renderLocked(me);
  await ensureConsent(me);
  await PAGES[root.dataset.page]().catch(e => { console.error(e); trouble(); });
}, trouble);

function renderLocked(me) {
  root.innerHTML = `
    <section class="la-hero"><div class="container la-split">
      <div>
        <h1>The Digital Life Reset</h1>
        <p class="lede">The world is on your screen. Do not forget the world around you.</p>
        <a class="btn btn-lg" href="${me ? "challenge.html" : "login.html#signup"}">${me ? "See the 21-Day Journey" : "Create your account"}</a>
        <p class="la-facts"><i class="bi bi-lock-fill" aria-hidden="true"></i> Included in the 21-Day Alignment Journey${me ? "" : ` · <a href="login.html" style="text-decoration:underline;">I already have an account</a>`}</p>
      </div>
      <div class="rs-petals">${petals21({})}</div>
    </div></section>
    <section class="section"><div class="container">
      <div class="la-mirror">
        <h2>21 days to take your attention back.</h2>
        <p>One short activity for each day of your 21-Day Journey, about five minutes long. It is not against technology. It is about the difference between using a tool and being used by its habits.</p>
      </div>
      <ol class="la-pillars rs-how">
        <li><i class="bi bi-calendar-check"></i><h3>21 daily activities</h3><p>Read one idea, do one small thing, carry one step into real life.</p></li>
        <li><i class="bi bi-bar-chart"></i><h3>Before and after</h3><p>Score the five pillars of your digital life on Day 1 and again on Day 21.</p></li>
        <li><i class="bi bi-gift"></i><h3>A gift to keep</h3><p>My Digital Life Blueprint: the digital life you want, in your own words.</p></li>
      </ol>
    </div></section>`;
}
