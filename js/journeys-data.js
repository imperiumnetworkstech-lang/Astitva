// ===================== The 7-day journeys: what everyone may see =====================
// The shop window: names, and each day's title and question. The lessons themselves are in
// api/_lib/journals.mjs and activities.mjs, and the server sends them only to people who paid.
export const LIFE_AREAS = [
  {
    slug: "self", title: "Self", icon: "bi-person-circle", color: "#0F6B6F",
    tagline: "Understanding yourself, thoughts, emotions, confidence and identity.",
    chips: ["Understand yourself deeply", "Build real confidence", "Overthink less", "Feel emotionally stronger"]
  },
  {
    slug: "relationships", title: "Relationships", icon: "bi-heart-fill", color: "#B9506A",
    tagline: "Communication, boundaries, trust, connection and relationships.",
    chips: ["Communicate with confidence", "Healthier boundaries", "Strengthen trust", "Deeper connections"]
  },
  {
    slug: "purpose", title: "Purpose", icon: "bi-compass-fill", color: "#B07F22",
    tagline: "Direction, decisions, work, meaning and contribution.",
    chips: ["Find clear direction", "Confident decisions", "Stop feeling stuck", "Build your future"]
  },
  {
    slug: "life", title: "The Life You Live", icon: "bi-sun-fill", color: "#3E8A5C",
    tagline: "Habits, wellbeing, stress, presence, gratitude and everyday living.",
    chips: ["Calmer each day", "Healthier habits", "Manage stress well", "Enjoy life fully"]
  }
];

// Standard 5-option Notice check-in used at the end of every day (per the design
// document's "5 fixed options + optional open text" rule).
export const NOTICE_OPTIONS = [
  "Something shifted",
  "A little landed",
  "Hard to say yet",
  "Not much today",
  "I'll sit with this"
];

// The four journeys, one per life area. Keep these titles the same as in api/_lib/journals.mjs.
export const JOURNEYS = [
  {
    slug: "know-yourself", area: "self", title: "Know Yourself",
    outcome: "Understand yourself more clearly.",
    before: ["This journal is a guided experience. There are no right answers — only honest ones. Each day takes 15–20 minutes. Find a quiet space. Write without editing yourself."], quote: "",
    days: [
      { day: 1, theme: "Meet Yourself", question: "Who am I beneath my roles, expectations, and labels?" },
      { day: 2, theme: "Your Inner Voice", question: "Whose voice am I actually listening to?" },
      { day: 3, theme: "Your Patterns", question: "What keeps repeating in my life — and why?" },
      { day: 4, theme: "What Matters", question: "What do I genuinely value — and am I living it?" },
      { day: 5, theme: "Self-Trust", question: "Do I trust myself — and if not, why?" },
      { day: 6, theme: "Who You're Becoming", question: "Who am I in the process of becoming?" },
      { day: 7, theme: "Your Alignment", question: "Am I living in alignment with who I truly am?" }
    ]
  },
  {
    slug: "build-better-relationships", area: "relationships", title: "Build Better Relationships",
    outcome: "Communicate more clearly. Understand your patterns. Create healthier connections.",
    before: ["Relationship journeys are different. They require you to actually connect with another person — not only reflect alone. Each day, at least one action involves a real interaction."], quote: "\"Every relationship reflects the relationship you have with yourself.\" — ASTITVA",
    days: [
      { day: 1, theme: "How You Connect", question: "What patterns do I bring to every relationship?" },
      { day: 2, theme: "Listen Differently", question: "Am I listening to understand — or to reply?" },
      { day: 3, theme: "Say What You Mean", question: "Am I saying what I actually think, feel, and need?" },
      { day: 4, theme: "Healthy Boundaries", question: "Where am I saying yes when I mean no?" },
      { day: 5, theme: "Conflict", question: "How do I respond when relationships become difficult?" },
      { day: 6, theme: "Trust and Repair", question: "How is trust built — and how do I rebuild it when it breaks?" },
      { day: 7, theme: "The Relationship You Want", question: "What do I want my relationships to feel like?" }
    ]
  },
  {
    slug: "find-your-purpose", area: "purpose", title: "Find Your Purpose",
    outcome: "Get clearer about what matters. Make more confident choices. Move forward.",
    before: ["Purpose is not something you find. It is something you choose to live every day. This journey is not about having all the answers — it is about developing the clarity to take one meaningful step."], quote: "\"Purpose is not a destination — it is expressed through your daily choices.\" — ASTITVA",
    days: [
      { day: 1, theme: "What Matters", question: "What gives my life meaning and energy?" },
      { day: 2, theme: "Your Values", question: "What principles do I actually want my life to reflect?" },
      { day: 3, theme: "Your Strengths", question: "What am I genuinely capable of that I've been undervaluing?" },
      { day: 4, theme: "What's Holding You Back", question: "What fear or belief is between me and the life I want?" },
      { day: 5, theme: "Your Direction", question: "Where do I actually want to go?" },
      { day: 6, theme: "Make the Choice", question: "What decision have I been postponing that my life is waiting for?" },
      { day: 7, theme: "Your Next Chapter", question: "What am I committed to building from this day forward?" }
    ]
  },
  {
    slug: "live-better-daily", area: "life", title: "Live Better, Daily",
    outcome: "Create a calmer, healthier, more intentional way of living.",
    before: ["Life is not only built for the future. It is meant to be experienced right now. This journey focuses on how you actually live — your habits, your energy, your environment, and your daily rhythm."], quote: "\"You don't create your life with your big decisions. You create it with your daily habits.\" — ASTITVA",
    days: [
      { day: 1, theme: "Your Current Life", question: "How am I actually living — and is it the life I want?" },
      { day: 2, theme: "Slow Down", question: "What would my life feel like if I stopped rushing through it?" },
      { day: 3, theme: "Your Habits", question: "What am I doing every day that is quietly building or destroying my life?" },
      { day: 4, theme: "Your Energy", question: "What is affecting how I feel every day — and what can I change?" },
      { day: 5, theme: "Your Environment", question: "What is my environment doing to how I think, feel, and live?" },
      { day: 6, theme: "Enjoy Your Life", question: "Am I actually enjoying the life I am working so hard to maintain?" },
      { day: 7, theme: "Your Way of Living", question: "What does a life that feels genuinely right look like for me?" }
    ]
  }
];

// No longer sold; only so anyone who already started one can finish it (api/_lib/retired-journeys.mjs).
export const LEGACY_JOURNEYS = [
  { slug: "quiet-overthinking-mind", area: "self", title: "Quiet an Overthinking Mind", outcome: "I have practical tools to quiet my mind and respond more calmly.",
    days: [{ day: 1, theme: "Notice the Noise" }, { day: 2, theme: "Breathe" }, { day: 3, theme: "Understand the Trigger" }, { day: 4, theme: "Create Quiet" }, { day: 5, theme: "Respond Not React" }, { day: 6, theme: "Trust the Decision" }, { day: 7, theme: "Integrate" }] },
  { slug: "heal-from-within", area: "self", title: "Heal From Within", outcome: "I feel less alone in what I am carrying and have begun to heal with more compassion.",
    days: [{ day: 1, theme: "Where It Hurts" }, { day: 2, theme: "Be Gentle With Yourself" }, { day: 3, theme: "Understanding the Story" }, { day: 4, theme: "Body & Emotion" }, { day: 5, theme: "Release" }, { day: 6, theme: "Rest in Nature" }, { day: 7, theme: "Moving Forward" }] },
  { slug: "build-self-confidence", area: "self", title: "Build Self-Confidence", outcome: "I feel more capable, more courageous, and less held back by self-doubt.",
    days: [{ day: 1, theme: "Where You Are Now" }, { day: 2, theme: "Your Evidence" }, { day: 3, theme: "The Inner Critic" }, { day: 4, theme: "Small Brave Action" }, { day: 5, theme: "Speak Up" }, { day: 6, theme: "Celebrate Yourself" }, { day: 7, theme: "Your Confident Self" }] },
  { slug: "emotional-balance", area: "self", title: "Emotional Balance", outcome: "I understand my emotional patterns and have tools to feel more balanced.",
    days: [{ day: 1, theme: "Name What You Feel" }, { day: 2, theme: "Your Body Knows" }, { day: 3, theme: "Understanding the Pattern" }, { day: 4, theme: "Be Kinder to Yourself" }, { day: 5, theme: "Create Stillness" }, { day: 6, theme: "Restore" }, { day: 7, theme: "Integrate" }] },
  { slug: "fix-your-relationship", area: "relationships", title: "Fix Your Relationship", outcome: "I understand how I show up in this relationship and have taken one meaningful step forward.",
    days: [{ day: 1, theme: "Understand the Relationship" }, { day: 2, theme: "Listen Differently" }, { day: 3, theme: "Say What You Mean" }, { day: 4, theme: "Understand Your Needs" }, { day: 5, theme: "Healthy Boundaries" }, { day: 6, theme: "Conflict & Repair" }, { day: 7, theme: "The Relationship You Want" }] },
  { slug: "communicate-with-confidence", area: "relationships", title: "Communicate with Confidence", outcome: "I communicate more clearly, more honestly, and with less fear.",
    days: [{ day: 1, theme: "How You Communicate Now" }, { day: 2, theme: "Listen First" }, { day: 3, theme: "Say It Clearly" }, { day: 4, theme: "Express Appreciation" }, { day: 5, theme: "Difficult Conversation" }, { day: 6, theme: "Repair or Deepen" }, { day: 7, theme: "Reassess" }] },
  { slug: "set-healthy-boundaries", area: "relationships", title: "Set Healthy Boundaries", outcome: "I understand where I need boundaries and have practised communicating one.",
    days: [{ day: 1, theme: "Where Boundaries Are Missing" }, { day: 2, theme: "Understand People-Pleasing" }, { day: 3, theme: "Name the Boundary" }, { day: 4, theme: "Practice Saying No" }, { day: 5, theme: "Have the Conversation" }, { day: 6, theme: "Notice What Changes" }, { day: 7, theme: "Reassess" }] },
  { slug: "rebuild-trust", area: "relationships", title: "Rebuild Trust", outcome: "I understand what trust needs and have taken meaningful steps to begin rebuilding it.",
    days: [{ day: 1, theme: "Understand What Happened" }, { day: 2, theme: "Listen to Understand" }, { day: 3, theme: "Express How You Feel" }, { day: 4, theme: "Acknowledge & Repair" }, { day: 5, theme: "Consistent Small Actions" }, { day: 6, theme: "Create New Patterns" }, { day: 7, theme: "Reassess" }] },
  { slug: "make-better-decisions", area: "purpose", title: "Make Better Decisions", outcome: "I have a clearer decision-making process and have made at least one meaningful decision.",
    days: [{ day: 1, theme: "How You Decide Now" }, { day: 2, theme: "What You Actually Value" }, { day: 3, theme: "Your Energy Tells You" }, { day: 4, theme: "Remove the Noise" }, { day: 5, theme: "Make the Call" }, { day: 6, theme: "Act on It" }, { day: 7, theme: "Reassess" }] },
  { slug: "build-a-career-youre-proud-of", area: "purpose", title: "Build a Career You're Proud Of", outcome: "I am clearer about what I want from my work and have taken one meaningful step toward it.",
    days: [{ day: 1, theme: "Where You Are" }, { day: 2, theme: "What You're Good At" }, { day: 3, theme: "What Would Feel Right" }, { day: 4, theme: "What's Stopping You" }, { day: 5, theme: "Explore" }, { day: 6, theme: "One Brave Step" }, { day: 7, theme: "Your Direction" }] },
  { slug: "overcome-fear-of-change", area: "purpose", title: "Overcome Fear of Change", outcome: "I understand what I am afraid of and have taken at least one real step toward change.",
    days: [{ day: 1, theme: "Name the Fear" }, { day: 2, theme: "Understand the Cost of Staying" }, { day: 3, theme: "What You Actually Want" }, { day: 4, theme: "The Smallest Possible Step" }, { day: 5, theme: "Take It" }, { day: 6, theme: "Notice What Happens" }, { day: 7, theme: "Reassess" }] },
  { slug: "stress-less-live-more", area: "life", title: "Stress Less. Live More.", outcome: "I understand what stresses me and have practical tools to feel calmer every day.",
    days: [{ day: 1, theme: "Notice Your Stress" }, { day: 2, theme: "Slow Down" }, { day: 3, theme: "Understand Your Triggers" }, { day: 4, theme: "Create Space" }, { day: 5, theme: "Respond Differently" }, { day: 6, theme: "Restore" }, { day: 7, theme: "Your Calmer Life" }] },
  { slug: "build-healthier-habits", area: "life", title: "Build Healthier Habits", outcome: "I have identified the habits that matter most and made one meaningful change.",
    days: [{ day: 1, theme: "Your Current Habits" }, { day: 2, theme: "Understand the Pattern" }, { day: 3, theme: "Choose One to Change" }, { day: 4, theme: "Replace Not Remove" }, { day: 5, theme: "Build a Ritual" }, { day: 6, theme: "Protect Your Environment" }, { day: 7, theme: "Your Rhythm" }] },
  { slug: "redefine-financial-freedom", area: "life", title: "Redefine Financial Freedom", outcome: "I am clearer about my relationship with money and have one practical direction forward.",
    days: [{ day: 1, theme: "Where You Are Now" }, { day: 2, theme: "What Money Means to You" }, { day: 3, theme: "Understand Your Patterns" }, { day: 4, theme: "One Financial Decision" }, { day: 5, theme: "Remove One Drain" }, { day: 6, theme: "Create a Simple Plan" }, { day: 7, theme: "Your Financial Direction" }] },
  { slug: "create-a-life-that-feels-right", area: "life", title: "Create a Life That Feels Right", outcome: "I have a clearer picture of how I want to live and the small changes that will take me there.",
    days: [{ day: 1, theme: "Your Current Life" }, { day: 2, theme: "Slow Down" }, { day: 3, theme: "Your Habits" }, { day: 4, theme: "Your Energy" }, { day: 5, theme: "Your Environment" }, { day: 6, theme: "Enjoy Your Life" }, { day: 7, theme: "Your Way of Living" }] }
];

export function getJourney(slug) {
  return JOURNEYS.find(j => j.slug === slug) || LEGACY_JOURNEYS.find(j => j.slug === slug);
}

// The four journeys plus any retired journey this member has already bought or started.
export function journeysFor(userData) {
  const js = (userData && userData.journeys) || {};
  return [...JOURNEYS, ...LEGACY_JOURNEYS.filter(j => js[j.slug] && (js[j.slug].paid || js[j.slug].started))];
}
export function getJourneysByArea(areaSlug) {
  return JOURNEYS.filter(j => j.area === areaSlug);
}
export function getArea(slug) {
  return LIFE_AREAS.find(a => a.slug === slug);
}

// ===================== Assessments (one per life area, 1-5 scale) =====================
// Per the design document: 8 questions max, simple scale, framed as a "Starting Point"
// not a diagnosis. Reused across every journey within that area, with a journey-specific
// personalised line appended to the output.
export const AREA_ASSESSMENTS = {
  self: {
    questions: [
      { text: "How often do you find yourself stuck in repetitive, circular thinking?", labels: ["Rarely", "Almost constantly"] },
      { text: "How easy is it to hear criticism without it shaking your sense of self?", labels: ["Very easy", "Very difficult"] },
      { text: "How clearly could you describe who you are, beyond your roles?", labels: ["Very clearly", "Not clearly at all"] },
      { text: "How often do you judge yourself harshly for small mistakes?", labels: ["Rarely", "Very often"] },
      { text: "How confident do you feel being yourself without needing approval?", labels: ["Very confident", "Not confident"] },
      { text: "How often do you keep the small promises you make to yourself?", labels: ["Almost always", "Rarely"] },
      { text: "How connected do you feel to what you actually value, day to day?", labels: ["Very connected", "Not connected"] },
      { text: "How mentally exhausted does your own thinking leave you?", labels: ["Not at all", "Significantly"] }
    ],
    output: "Your reflection suggests there's real work to do in how you relate to yourself — and that's exactly what this journey is for. You don't need to fix everything. Let's begin with one day."
  },
  relationships: {
    questions: [
      { text: "How genuinely connected do you feel to the people closest to you?", labels: ["Very connected", "Not connected"] },
      { text: "How easily can you express your feelings without shutting down or getting defensive?", labels: ["Very easily", "Very difficult"] },
      { text: "How often do you listen to understand, rather than to reply?", labels: ["Almost always", "Rarely"] },
      { text: "How comfortable are you setting a limit without guilt or fear of rejection?", labels: ["Very comfortable", "Very uncomfortable"] },
      { text: "How often do you say yes when you actually mean no?", labels: ["Rarely", "Very often"] },
      { text: "How well do relationship conflicts get repaired, rather than left to linger?", labels: ["Very well", "Not well"] },
      { text: "How often do you take responsibility for your part in a conflict?", labels: ["Almost always", "Rarely"] },
      { text: "How many relationships do you have where you feel fully seen and accepted?", labels: ["Several", "None right now"] }
    ],
    output: "Your reflection points to real opportunity in how you connect, communicate and hold boundaries with the people around you. This journey meets you exactly there — one honest conversation at a time."
  },
  purpose: {
    questions: [
      { text: "How clearly do you feel your life has meaning beyond earning a living?", labels: ["Very clearly", "Not clearly"] },
      { text: "How aligned does your work feel with what you actually value?", labels: ["Very aligned", "Not aligned"] },
      { text: "How easily can you define what \"enough\" means to you?", labels: ["Very easily", "Cannot define it"] },
      { text: "How clear is your sense of direction, even without every detail worked out?", labels: ["Very clear", "Not clear"] },
      { text: "How energised do you feel by what you do, most days?", labels: ["Very energised", "Rarely energised"] },
      { text: "How consciously do you make financial decisions, versus out of habit or fear?", labels: ["Very consciously", "Mostly habit/fear"] },
      { text: "How often do you postpone decisions that actually matter to you?", labels: ["Rarely", "Very often"] },
      { text: "How confident are you that your best contribution is still ahead of you?", labels: ["Very confident", "Not confident"] }
    ],
    output: "Your reflection suggests direction and meaning are asking for more of your attention right now. This journey is designed to help you find clarity — and take one real step toward it."
  },
  life: {
    questions: [
      { text: "How often do you experience genuine inner peace, not just the absence of crisis?", labels: ["Often", "Rarely"] },
      { text: "How present do you feel in your daily life, versus distracted by past or future?", labels: ["Very present", "Rarely present"] },
      { text: "How well do your daily habits support your energy and wellbeing?", labels: ["Very well", "Not well"] },
      { text: "How consciously do you rest and recover, rather than just pushing through?", labels: ["Very consciously", "Rarely"] },
      { text: "How much genuine joy do you find in ordinary daily life?", labels: ["A great deal", "Very little"] },
      { text: "How easily do you accept what you cannot control?", labels: ["Very easily", "Very difficult"] },
      { text: "How often do you reflect on your life, rather than just react to it?", labels: ["Often", "Rarely"] },
      { text: "How proud are you, right now, of the life you're building day to day?", labels: ["Very proud", "Not proud"] }
    ],
    output: "Your reflection suggests your daily rhythm — habits, stress, presence — has room to feel lighter and more intentional. This journey works with exactly that, one small change at a time."
  }
};

// ===================== Completion recommendations =====================
// Per the design document's Recommendation Logic table.
export const RECOMMENDATIONS = {
  // The four journeys: suggest the next life area.
  "build-better-relationships": { slug: "find-your-purpose", text: "Carry this into what you want your life to stand for with Find Your Purpose." },
  "live-better-daily": { slug: "know-yourself", text: "Go deeper into who you are with Know Yourself." },
  "know-yourself": { slug: "build-better-relationships", text: "Take what you've discovered about yourself into your relationships with Build Better Relationships." },
  "quiet-overthinking-mind": { slug: "emotional-balance", text: "Explore the emotions beneath the thinking with Emotional Balance." },
  "heal-from-within": { slug: null, area: "self", text: "When you're ready, the 21-Day Alignment Journey brings this work together with the rest of your life." },
  "build-self-confidence": { slug: null, area: "self", text: "Carry this forward into the 21-Day Alignment Journey, when you're ready for the whole-life experience." },
  "emotional-balance": { slug: null, area: "self", text: "The 21-Day Alignment Journey builds on this — whenever you're ready to go further." },
  "fix-your-relationship": { slug: "communicate-with-confidence", text: "Build on this with Communicate with Confidence — or go all-in with the 21-Day Alignment Journey." },
  "communicate-with-confidence": { slug: "set-healthy-boundaries", text: "A natural next step: Set Healthy Boundaries." },
  "set-healthy-boundaries": { slug: "rebuild-trust", text: "If trust needs rebuilding too, that journey is here whenever you're ready." },
  "rebuild-trust": { slug: null, area: "relationships", text: "The 21-Day Alignment Journey can help this ripple into the rest of your life." },
  "find-your-purpose": { slug: "live-better-daily", text: "Bring your direction into everyday life with Live Better, Daily." },
  "make-better-decisions": { slug: null, area: "purpose", text: "The 21-Day Alignment Journey can help you carry this decision-making clarity everywhere." },
  "build-a-career-youre-proud-of": { slug: "overcome-fear-of-change", text: "If fear is part of what's in the way, that journey is next." },
  "overcome-fear-of-change": { slug: null, area: "purpose", text: "The 21-Day Alignment Journey is a natural next step whenever you're ready." },
  "stress-less-live-more": { slug: "build-healthier-habits", text: "Build on this calm with Build Healthier Habits." },
  "build-healthier-habits": { slug: null, area: "life", text: "The 21-Day Alignment Journey can help this become a lasting way of living." },
  "redefine-financial-freedom": { slug: "create-a-life-that-feels-right", text: "Zoom out further with Create a Life That Feels Right." },
  "create-a-life-that-feels-right": { slug: null, area: "life", text: "When you're ready for the whole-life experience, the 21-Day Alignment Journey is here." }
};
