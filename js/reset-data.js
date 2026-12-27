// The Digital Life Reset's words, fetched from the server, which sends them only to members who
// have the 21 days. To change the wording: api/_lib/reset-days.mjs and api/_lib/reset-assessment.mjs.
import { call } from "./api.js";

export const {
  LETTER, EVENING, CHAPTERS, DAYS, ARRIVING, PILLAR_CHECK, PROMISE_LINES, CHOICES,
  RESET_PILLARS, BANDS, ACTIVITIES, PLAN
} = await call("reset.content");
export const bandOf = (score) => BANDS.find(b => score >= b.min);
