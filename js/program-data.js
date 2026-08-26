// ===================== Program Content =====================
// FREE_RESET: 7-day free program (the lead-in). CHALLENGE: 21-day paid program in 4 stages.
// Each day follows Watch -> Reflect -> Apply -> Experience, plus a short check-in
// used to mark the day complete. Tone follows the plan's ASA-safe register:
// "you could begin to notice" rather than any claim to treat or cure.

export const FREE_RESET = [
  {
    day: 1,
    title: "Permission to Begin",
    focus: "Naming what's actually loud in your life right now — no fixing yet.",
    watch: "A short welcome from Murti: why eight minutes a day, why this isn't therapy or another app to abandon, and what the next seven days will and won't ask of you.",
    reflect: "If you were completely honest, what is the one thing quietly running in the background of your mind this week?",
    apply: "Write that one thing down somewhere you'll see it again today — a note, a message to yourself, anything.",
    experience: "Most people carry this in their head, unspoken, for months. Naming it on paper is the first shift.",
    checkIn: { type: "text", question: "What did you write down?", placeholder: "Type a sentence or two…" }
  },
  {
    day: 2,
    title: "The Weight You Are Carrying",
    focus: "Separating what's yours to carry from what you picked up on someone else's behalf.",
    watch: "On mental load: the difference between a problem that's actually yours, and one you inherited from family, work or habit.",
    reflect: "Of everything on your mind, what percentage is actually your responsibility to solve — versus something you've simply absorbed?",
    apply: "Pick one thing on your list that isn't actually yours to carry. Notice how it feels to name it as 'not mine' — you don't have to act on it yet.",
    experience: "Awareness alone starts to lighten a load that's been treated as fixed for years.",
    checkIn: { type: "scale", question: "How heavy did that mental load feel today?", options: ["Lighter than usual", "About the same", "Heavier than usual"] }
  },
  {
    day: 3,
    title: "Who Taught You This?",
    focus: "Tracing one belief you live by back to where it actually came from.",
    watch: "Murti on conditioning: the rules we follow that were never actually chosen — inherited from family, culture, or a single hard moment.",
    reflect: "Think of one rule you follow automatically (e.g. 'always say yes to family', 'never show you're struggling'). Where did you learn it?",
    apply: "Ask yourself: is this rule still serving the life you actually want? You don't need an answer today — just the question.",
    experience: "Rules we never chose have enormous power until the moment we notice they were never ours to begin with.",
    checkIn: { type: "text", question: "Which rule did you trace, and where did it come from?", placeholder: "e.g. 'Always put family first — learned from watching my mother.'" }
  },
  {
    day: 4,
    title: "One Honest Yes",
    focus: "Noticing where you say yes automatically, even when part of you means no.",
    watch: "On boundaries as an act of care, not conflict — loving someone and needing space from them can both be true.",
    reflect: "When was the last time you said yes while quietly wishing you'd said no?",
    apply: "Today, if it's genuinely low-stakes, try one honest 'let me think about it' instead of an automatic yes.",
    experience: "Boundaries don't have to be dramatic. A pause is often enough to change the pattern.",
    checkIn: { type: "scale", question: "Did you manage a moment of pause today?", options: ["Yes, at least once", "I noticed but didn't act", "Not today"] }
  },
  {
    day: 5,
    title: "The Story You Tell Yourself",
    focus: "Catching the inner narrative that runs on repeat, especially at 2am.",
    watch: "Overthinking isn't a character flaw — it's a trained survival pattern. Here's how to notice it without adding more thoughts on top.",
    reflect: "What's the sentence your mind repeats most when you're overwhelmed?",
    apply: "Next time you catch that sentence, try replacing 'why is this happening to me' with 'what is this trying to teach me' — just once.",
    experience: "You're not trying to silence the mind. You're changing the question it's asking.",
    checkIn: { type: "text", question: "What sentence did you catch yourself repeating?", placeholder: "Write it exactly as it sounded in your head" }
  },
  {
    day: 6,
    title: "Small Enough To Keep",
    focus: "Choosing one action so small it's impossible to fail at.",
    watch: "Why ambitious New Year's-style resets fail, and why one small, kept promise changes more than ten broken ones.",
    reflect: "What is one thing you could do daily that takes under two minutes and would genuinely help?",
    apply: "Do that one small thing right now, before you close this page.",
    experience: "Consistency beats intensity. A kept two-minute habit outperforms an abandoned hour-long one.",
    checkIn: { type: "scale", question: "Did you complete the small action?", options: ["Yes, done", "Started, not finished", "Not yet"] }
  },
  {
    day: 7,
    title: "Where You Actually Stand",
    focus: "An honest check-in — not a test, a mirror.",
    watch: "Murti reflects on what usually shifts in the first week, and what it means if things haven't moved much yet — that's normal, and there's a next step.",
    reflect: "Looking back at this week, what is different, even slightly, from a week ago?",
    apply: "Answer honestly below. There's no wrong answer — this decides what happens next, not whether you 'passed'.",
    experience: "This is the moment the plan calls the real fork in the road: some people are ready to go deeper, and some need more structure than seven days alone can give.",
    checkIn: {
      type: "satisfaction",
      question: "Right now, how much has actually shifted for you?",
      options: [
        { value: "satisfied", label: "A real shift — I want to keep going" },
        { value: "some", label: "A little better, but I need more structure" },
        { value: "not_satisfied", label: "Honestly, not much has changed yet" }
      ]
    }
  }
];

export const CHALLENGE_STAGES = [
  { key: "calm", label: "Stage 1 · Calm", range: [1, 6], description: "Nervous system first. You calm before you dig." },
  { key: "truth", label: "Stage 2 · Truth", range: [7, 11], description: "Facing what's actually true, without cruelty." },
  { key: "choice", label: "Stage 3 · Choice", range: [12, 16], description: "Turning awareness into decisions." },
  { key: "practice", label: "Stage 4 · Practice", range: [17, 21], description: "Making it a way of living, not a one-off." }
];

export const CHALLENGE = [
  // ---------------- Stage 1: Calm (Days 1-6) ----------------
  { day: 1, stage: "calm", title: "Arrive", focus: "Settling the body before anything else.",
    watch: "Welcome to the 21 days. Before any insight work begins, we spend the first stage teaching your nervous system it's safe to slow down.",
    reflect: "Where in your body do you notice tension first — jaw, shoulders, stomach, chest?",
    apply: "Take four slow breaths, longer on the exhale than the inhale. Notice what changes.",
    experience: "This is the whole first stage in miniature: calm isn't found by thinking harder, it's found by settling the body.",
    checkIn: { type: "scale", question: "How settled do you feel right now?", options: ["Calmer", "About the same", "Still wound up"] } },
  { day: 2, stage: "calm", title: "Naming the Noise", focus: "Separating signal from static in a busy mind.",
    watch: "Not every thought needs a response. Today's practice is sorting 'useful thought' from 'background noise'.",
    reflect: "What's one thought that's been on loop today that doesn't actually need solving right now?",
    apply: "Say to yourself: 'Noted. Not now.' Then physically look away from wherever you were when you had it.",
    experience: "You're building a filter, not a wall. The goal is fewer thoughts demanding urgent action.",
    checkIn: { type: "text", question: "What was the noise you set aside?", placeholder: "e.g. an email I haven't replied to" } },
  { day: 3, stage: "calm", title: "Your Body Already Knows", focus: "Reading physical signals as information, not inconvenience.",
    watch: "Tight shoulders, a clenched jaw, shallow breathing — the body often flags stress before the mind admits it. Today we just listen.",
    reflect: "What has your body been telling you this week that you've been too busy to notice?",
    apply: "Set one reminder today to simply check in with your body for ten seconds — no fixing, just noticing.",
    experience: "Noticing earlier means responding sooner, before the small thing becomes the big thing.",
    checkIn: { type: "scale", question: "How connected did you feel to your body today?", options: ["Very", "Somewhat", "Not really"] } },
  { day: 4, stage: "calm", title: "The Art of Doing Nothing", focus: "Practising stillness without guilt.",
    watch: "In a culture of constant output, doing nothing on purpose can feel like failure. It isn't — it's recovery.",
    reflect: "When did you last sit still for five minutes with no phone, no task, no goal?",
    apply: "Do exactly that today — five minutes, nothing else. Set a timer so you don't have to watch the clock.",
    experience: "Rest isn't the reward for finishing. It's part of the work.",
    checkIn: { type: "scale", question: "Did you manage five still minutes?", options: ["Yes, fully", "Partially", "Not today"] } },
  { day: 5, stage: "calm", title: "Safety Before Insight", focus: "Why we calm before we dig into anything harder.",
    watch: "Insight that arrives while you're still dysregulated rarely sticks. Today is about building a baseline of safety before Stage 2 begins.",
    reflect: "What makes you feel safe enough to be honest with yourself — a place, a person, a routine?",
    apply: "Spend two minutes today intentionally in that safe space or routine, even briefly.",
    experience: "You're building the ground you'll stand on when Truth stage asks harder questions.",
    checkIn: { type: "text", question: "What did you choose as your safe space or routine today?", placeholder: "e.g. quiet tea before everyone wakes up" } },
  { day: 6, stage: "calm", title: "Calm Is a Skill, Not a Mood", focus: "Closing Stage 1 — calm as something you can practise on demand.",
    watch: "A recap of the week: calm isn't about circumstances lining up. It's a skill you can call on, even briefly, in the middle of a hard day.",
    reflect: "Which tool from this week — the breath, the pause, the stillness — worked best for you?",
    apply: "Use that tool once today, deliberately, in a moment that would normally spiral.",
    experience: "You now have a calm toolkit, however small. Stage 2 builds directly on it.",
    checkIn: { type: "scale", question: "How ready do you feel for Stage 2: Truth?", options: ["Ready", "Cautiously ready", "Nervous"] } },

  // ---------------- Stage 2: Truth (Days 7-11) ----------------
  { day: 7, stage: "truth", title: "The Good Daughter / Good Son Script", focus: "Naming the role you've been playing to keep everyone comfortable.",
    watch: "Family expectation and 'good daughter' or 'good son' conditioning is one of the most common, least discussed pressures. Today, we name it directly.",
    reflect: "What would you do differently this week if you weren't worried about disappointing someone?",
    apply: "Write one honest sentence about that — just for yourself, not to send to anyone.",
    experience: "The role once felt like the whole self. Naming it is the first separation between the role and you.",
    checkIn: { type: "text", question: "What's one honest sentence you wrote?", placeholder: "Keep it just for you" } },
  { day: 8, stage: "truth", title: "What You Actually Want", focus: "Cutting through 'should' to find what you actually want.",
    watch: "Most of us can list what we should want fluently. Fewer of us can answer what we actually want without qualifying it.",
    reflect: "Finish this sentence without editing yourself: 'What I actually want is…'",
    apply: "Say that sentence out loud once today, even alone in a room.",
    experience: "Wanting something honestly, out loud, is a quietly radical act after years of editing yourself for others.",
    checkIn: { type: "text", question: "How did it feel to say it out loud?", placeholder: "One or two words is fine" } },
  { day: 9, stage: "truth", title: "The Guilt Audit", focus: "Sorting guilt that's useful from guilt that's just conditioning.",
    watch: "Not all guilt means you did something wrong. Some of it is just the sound of an old rule being broken.",
    reflect: "Think of something you feel guilty about that, on reflection, wasn't actually wrong to do. What was it?",
    apply: "Sit with that guilt for one minute without acting on it or apologising for it. Just notice it pass through.",
    experience: "Guilt that isn't tied to real harm tends to lose its grip once it's seen clearly.",
    checkIn: { type: "scale", question: "Was this guilt tied to real harm, or inherited conditioning?", options: ["Real harm", "Mostly conditioning", "Not sure yet"] } },
  { day: 10, stage: "truth", title: "Comparing Yourself Into Silence", focus: "Noticing the comparisons that quietly shrink you.",
    watch: "Comparison is rarely fair — you're comparing your full internal reality to someone else's highlight reel.",
    reflect: "Who do you compare yourself to most, and what does that comparison usually cost you?",
    apply: "Mute, unfollow, or simply avoid that source for the next 24 hours. Notice what opens up in the space.",
    experience: "The goal isn't to never compare — it's to notice when comparison has become a habit that costs more than it teaches.",
    checkIn: { type: "scale", question: "Did the 24-hour pause help?", options: ["Yes, noticeably", "A little", "Didn't try it"] } },
  { day: 11, stage: "truth", title: "Truth Without Cruelty", focus: "Closing Stage 2 — honesty that doesn't turn into self-attack.",
    watch: "There's a difference between 'I was avoiding this' and 'I'm a failure for avoiding this.' Today is about holding truth gently.",
    reflect: "What's one truth from this week that you've been saying to yourself unkindly?",
    apply: "Rewrite that sentence the way you'd say it to someone you love, facing the same truth.",
    experience: "The facts don't have to change for the tone to change — and the tone is often what determines whether you act on the truth or hide from it.",
    checkIn: { type: "scale", question: "How ready do you feel for Stage 3: Choice?", options: ["Ready", "Cautiously ready", "Nervous"] } },

  // ---------------- Stage 3: Choice (Days 12-16) ----------------
  { day: 12, stage: "choice", title: "The Boundary You've Been Avoiding", focus: "Naming the one boundary conversation you keep postponing.",
    watch: "Most people already know which boundary they need to set. The gap isn't clarity — it's the first sentence.",
    reflect: "What's the boundary you've been avoiding, and with whom?",
    apply: "Write the first sentence of that conversation. You don't have to send or say it today — just have it ready.",
    experience: "Loving someone and needing distance or space from a specific pattern can both be true at once.",
    checkIn: { type: "text", question: "What's the first sentence you wrote?", placeholder: "Just for your eyes" } },
  { day: 13, stage: "choice", title: "Saying No Without a Speech", focus: "Practising a short, guilt-free no.",
    watch: "A 'no' doesn't need a paragraph of justification. Over-explaining often invites negotiation. Today, we practise short and kind.",
    reflect: "What's a request you'd like to decline this week, if you could do it simply?",
    apply: "Prepare one short sentence: 'I can't this time, but thank you for asking.' Use it if the moment comes.",
    experience: "A shorter no is often a kinder, clearer one — for both people in the conversation.",
    checkIn: { type: "scale", question: "Did you get to practise a short no this week?", options: ["Yes", "Prepared but didn't need it", "Not yet"] } },
  { day: 14, stage: "choice", title: "Choosing Your Weeks, Not Just Your Days", focus: "Zooming out from daily survival to weekly design.",
    watch: "It's the midpoint of the challenge. Today we zoom out from 'getting through today' to shaping the week ahead on purpose.",
    reflect: "If this coming week was designed entirely around what you need, what's one thing you'd change?",
    apply: "Pencil that one change into your calendar for next week, right now.",
    experience: "Weeks that happen to you feel very different from weeks you shape, even slightly, on purpose.",
    checkIn: { type: "text", question: "What did you pencil in?", placeholder: "e.g. Tuesday evening kept free" } },
  { day: 15, stage: "choice", title: "The Cost of Almost", focus: "Looking honestly at what indecision has cost.",
    watch: "Staying 'almost' decided about something can quietly cost more than choosing wrongly ever would.",
    reflect: "What's one decision you've been sitting 'almost' on for a while now?",
    apply: "Give yourself a real deadline for that decision — a specific date, not 'soon'.",
    experience: "A clear no and a clear yes both move you forward. Staying almost-decided is the only option that doesn't.",
    checkIn: { type: "text", question: "What deadline did you set?", placeholder: "e.g. by end of this month" } },
  { day: 16, stage: "choice", title: "Deciding Once", focus: "Closing Stage 3 — making a decision so you stop re-deciding it daily.",
    watch: "Some decisions, once made properly, don't need to be re-litigated every day. Today is about deciding once, fully.",
    reflect: "Which decision from this stage are you ready to consider settled, at least for now?",
    apply: "Write it as a completed sentence: 'I have decided that…' Read it back once.",
    experience: "Deciding once frees up the mental energy that re-deciding daily quietly drains.",
    checkIn: { type: "scale", question: "How ready do you feel for Stage 4: Practice?", options: ["Ready", "Cautiously ready", "Nervous"] } },

  // ---------------- Stage 4: Practice (Days 17-21) ----------------
  { day: 17, stage: "practice", title: "Eight Minutes, Every Day", focus: "Turning three weeks of insight into a lasting daily habit.",
    watch: "Insight fades without repetition. Today's focus is choosing the version of this practice you'll actually keep doing after day 21.",
    reflect: "Of everything so far, what's the one practice you'd keep even if nothing else survived?",
    apply: "Decide where that practice will live after this challenge ends — same time, same place, written down.",
    experience: "A programme ends. A practice, if it's small enough, doesn't have to.",
    checkIn: { type: "text", question: "What's your one practice going forward?", placeholder: "e.g. morning breath check-in" } },
  { day: 18, stage: "practice", title: "Repairing After a Bad Day", focus: "Building a plan for the days this doesn't go well.",
    watch: "Not every day will go to plan, and that's not a sign of failure. Today is about deciding in advance how you'll get back on track.",
    reflect: "Think of your last genuinely bad day. What would have helped you recover faster?",
    apply: "Write yourself a short 'if today goes badly, I will…' note for future you.",
    experience: "A repair plan written in a calm moment is far more useful than trying to invent one mid-crisis.",
    checkIn: { type: "text", question: "What's in your repair note?", placeholder: "e.g. one short walk, no phone" } },
  { day: 19, stage: "practice", title: "Teaching It To Someone Else", focus: "Insight solidifies when you explain it to another person.",
    watch: "Explaining an idea to someone else is one of the fastest ways to find out if you've actually understood it.",
    reflect: "Which idea from these 21 days would you want to explain to someone you care about?",
    apply: "Share it with them today, even in one sentence — text, call, or in person.",
    experience: "Teaching isn't just generous to them. It's how the idea becomes truly yours.",
    checkIn: { type: "scale", question: "Did you get to share it with someone?", options: ["Yes", "Planned to, not yet", "Not today"] } },
  { day: 20, stage: "practice", title: "The Year From Now Letter", focus: "Writing to the version of you twelve months ahead.",
    watch: "A letter to yourself, one year from today — what you hope has changed, and what you want future-you to remember about right now.",
    reflect: "What do you want to be different a year from today?",
    apply: "Write that letter. Date it, and save it somewhere you'll actually find again in a year.",
    experience: "This letter becomes the measuring stick for whether the last 21 days actually mattered.",
    checkIn: { type: "text", question: "What's the headline of your letter?", placeholder: "One sentence is enough here" } },
  { day: 21, stage: "practice", title: "A Way of Living", focus: "Closing the 21 days — from challenge to way of living.",
    watch: "Murti closes the challenge: this was never meant to end on day 21. It was meant to become how you live, in eight minutes a day.",
    reflect: "Looking back across all 21 days, what's genuinely different now compared to day one?",
    apply: "Write the honest answer below — this becomes part of your story, and possibly someone else's reason to start.",
    experience: "Thank you for showing up for 21 days. That consistency is rarer, and more powerful, than it feels from the inside.",
    checkIn: {
      type: "testimonial",
      question: "What's genuinely different for you now versus day one? (This may be shared, with your permission, as a testimonial.)",
      placeholder: "Share as much or as little as you like…"
    } }
];

export function getStageForDay(day) {
  return CHALLENGE_STAGES.find(s => day >= s.range[0] && day <= s.range[1]);
}
