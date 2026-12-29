// ===================== The 21 days: what everyone may see =====================
// Titles only. The modules themselves are in api/_lib/challenge-days.mjs, and the server sends
// them only to people who have the 21 days.

export const CHALLENGE_STAGES = [
  { key: "calm", label: "Stage 1 · Calm", range: [1, 6], description: "Nervous system first. You calm before you dig." },
  { key: "truth", label: "Stage 2 · Truth", range: [7, 12], description: "Facing what's actually true, without cruelty." },
  { key: "choice", label: "Stage 3 · Choice", range: [13, 18], description: "Turning awareness into decisions." },
  { key: "practice", label: "Stage 4 · Practice", range: [19, 21], description: "Making it a way of living, not a one-off." }
];

export const CHALLENGE = [
  { day: 1, stage: "calm", title: "Arrive", focus: "Settling the body before anything else." },
  { day: 2, stage: "calm", title: "Naming the Noise", focus: "Separating signal from static in a busy mind." },
  { day: 3, stage: "calm", title: "Your Body Already Knows", focus: "Reading physical signals as information, not inconvenience." },
  { day: 4, stage: "calm", title: "The Art of Doing Nothing", focus: "Practising stillness without guilt." },
  { day: 5, stage: "calm", title: "Safety Before Insight", focus: "Why we calm before we dig into anything harder." },
  { day: 6, stage: "calm", title: "Calm Is a Skill, Not a Mood", focus: "Closing Stage 1 — calm as something you can practise on demand." },
  { day: 7, stage: "truth", title: "The Good Daughter / Good Son Script", focus: "Naming the role you've been playing to keep everyone comfortable." },
  { day: 8, stage: "truth", title: "What You Actually Want", focus: "Cutting through 'should' to find what you actually want." },
  { day: 9, stage: "truth", title: "The Guilt Audit", focus: "Sorting guilt that's useful from guilt that's just conditioning." },
  { day: 10, stage: "truth", title: "Comparing Yourself Into Silence", focus: "Noticing the comparisons that quietly shrink you." },
  { day: 11, stage: "truth", title: "Truth Without Cruelty", focus: "Honesty that doesn't turn into self-attack." },
  { day: 12, stage: "truth", title: "What Is Actually True", focus: "Closing Stage 2 — naming what you now know, without flinching or dramatising." },
  { day: 13, stage: "choice", title: "Saying No Without a Speech", focus: "Practising a short, guilt-free no." },
  { day: 14, stage: "choice", title: "Choosing Your Weeks, Not Just Your Days", focus: "Zooming out from daily survival to weekly design." },
  { day: 15, stage: "choice", title: "The Cost of Almost", focus: "Looking honestly at what indecision has cost." },
  { day: 16, stage: "choice", title: "Deciding Once", focus: "Making a decision so you stop re-deciding it daily." },
  { day: 17, stage: "choice", title: "Committing Out Loud", focus: "A decision kept private is easier to quietly abandon." },
  { day: 18, stage: "choice", title: "Choosing Differently", focus: "Closing Stage 3 — what changes when you actually choose, instead of default." },
  { day: 19, stage: "practice", title: "Eight Minutes, Every Day", focus: "Turning three weeks of insight into a lasting daily habit." },
  { day: 20, stage: "practice", title: "The Year From Now Letter", focus: "Writing to the version of you twelve months ahead." },
  { day: 21, stage: "practice", title: "A Way of Living", focus: "Closing the 21 days — from challenge to way of living." }
];
