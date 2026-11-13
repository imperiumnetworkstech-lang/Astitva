// ===================== ASTITVA Journeys — data-driven content =====================
// The 7-day course is four journeys, one per life area, built from the ASTITVA
// 7-Day Journals (js/journals-data.js). The original seventeen journeys below are
// kept as LEGACY_JOURNEYS only so anyone who already started one can finish it;
// they are not offered for purchase any more.
import { JOURNALS } from "./journals-data.js";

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

export const JOURNEYS = JOURNALS;

// Retired catalogue — still playable for members who already started one.
const RETIRED = [
  // ===================== SELF =====================
  {
    slug: "know-yourself", area: "self", title: "Know Yourself",
    outcome: "I understand myself better and have greater clarity about what matters to me.",
    days: [
      { day: 1, theme: "Meet Yourself", idea: "You have many roles — parent, professional, friend. Beneath them all is someone you may not have fully met yet.", reflect: ["Who am I when no one is watching?", "What feels most true about me right now?"], practice: "Sacred Silence — 10 minutes of quiet with no phone, no input", action: "Write: The most true thing about me right now is…" },
      { day: 2, theme: "Your Inner Voice", idea: "Not every voice in your head is yours. Some belong to other people you've spent a lifetime listening to.", reflect: ["Whose voice do I hear when I doubt myself?", "Which \"shoulds\" am I carrying that aren't genuinely mine?"], practice: "Contemplative Walking — walk with one question", action: "Identify 3 \"shoulds\" you carry — and where each one came from." },
      { day: 3, theme: "Your Patterns", idea: "What we repeatedly do reveals what we quietly believe about ourselves.", reflect: ["What keeps repeating in my life?", "What would I do differently if I trusted myself more?"], practice: "Body Scan — slow awareness through the body", action: "Track one recurring pattern today. Write where it came from." },
      { day: 4, theme: "What Matters", idea: "Values aren't what we say we believe — they're revealed by what we actually protect.", reflect: ["When do I feel most alive?", "Where is the gap between my values and my life?"], practice: "Values Exercise — identify what genuinely guides you", action: "Choose your top 3 values. Write them down." },
      { day: 5, theme: "Self-Trust", idea: "Trust isn't confidence. It's built slowly, by keeping small honest promises to yourself.", reflect: ["Where have I broken promises to myself?", "What would trusting myself more actually create?"], practice: "Morning Intention — one clear intention before the day begins", action: "Keep one small promise to yourself today." },
      { day: 6, theme: "Who You're Becoming", idea: "Every choice either builds the person you are becoming — or the person you used to be.", reflect: ["How does my future self think differently than I do?", "What did I do today that my future self would be proud of?"], practice: "Visualisation — see your future self clearly", action: "Write 5 sentences describing your future self, in the present tense." },
      { day: 7, theme: "Your Alignment", idea: "Alignment is when what you believe, value, say and do all point in the same direction.", reflect: ["What is the most important thing I learned this week?", "What one change would create the most alignment?"], practice: "Gratitude + The Three Questions (Who am I? Who is mine? What do I need to do?)", action: "Write your \"This is how I want to live\" statement." }
    ]
  },
  {
    slug: "quiet-overthinking-mind", area: "self", title: "Quiet an Overthinking Mind",
    outcome: "I have practical tools to quiet my mind and respond more calmly.",
    days: [
      { day: 1, theme: "Notice the Noise", idea: "Overthinking isn't a character flaw — it's a trained pattern. The first step is simply noticing it.", reflect: ["What thoughts repeat most often in my mind?", "When do they tend to show up?"], practice: "Journalling + Sacred Silence", action: "Write: What thoughts repeat most often?" },
      { day: 2, theme: "Breathe", idea: "The body calms the mind faster than the mind can calm itself. Breath is the fastest lever you have.", reflect: ["How does my body feel right now?", "What changes after a few slow breaths?"], practice: "Box Breathing · Guided Meditation", action: "5 minutes of breathwork, morning and evening." },
      { day: 3, theme: "Understand the Trigger", idea: "Overthinking rarely appears at random — it usually has a trigger, even if it's not obvious yet.", reflect: ["What situations set off my overthinking most?", "What do I feel right before it starts?"], practice: "Pattern journal · Body Scan", action: "Identify what triggers your overthinking." },
      { day: 4, theme: "Create Quiet", idea: "A mind that never gets quiet never gets the chance to hear itself clearly.", reflect: ["What does my mind do when there's no input at all?", "What did I notice in the silence?"], practice: "Sacred Silence · Nature Connection", action: "1 hour without phone or screens — go outside." },
      { day: 5, theme: "Respond Not React", idea: "Between a thought and a reaction, there's a small gap. That gap is where your power lives.", reflect: ["When did I catch myself before reacting today?", "What happened when I paused first?"], practice: "Breathwork · Journalling", action: "Catch one overthinking moment. Breathe first." },
      { day: 6, theme: "Trust the Decision", idea: "Sometimes clarity doesn't come from thinking harder — it comes from walking, and letting the mind settle.", reflect: ["What question have I been circling without resolving?", "What answer came when I stopped forcing it?"], practice: "Contemplative Walking · Journalling", action: "Walk with one question. Return with one answer." },
      { day: 7, theme: "Integrate", idea: "A week of noticing adds up to real tools — if you name them clearly enough to keep using them.", reflect: ["What genuinely helped me feel calmer this week?", "Which one tool will I keep using?"], practice: "Gratitude + The Three Questions", action: "Write 3 things that genuinely help you feel calmer." }
    ]
  },
  {
    slug: "heal-from-within", area: "self", title: "Heal From Within",
    outcome: "I feel less alone in what I am carrying and have begun to heal with more compassion.",
    days: [
      { day: 1, theme: "Where It Hurts", idea: "Healing starts with naming what's actually there — without judging it first.", reflect: ["What am I carrying that I haven't said out loud?", "What would it mean to name it without judgement?"], practice: "Journalling + Sacred Silence", action: "Name what you are carrying — without judgement." },
      { day: 2, theme: "Be Gentle With Yourself", idea: "You would never speak to someone you love the way you sometimes speak to yourself.", reflect: ["What would I say to a friend carrying this?", "Why is it harder to say it to myself?"], practice: "Self-Compassion Practice · Journalling", action: "Write a letter to yourself with kindness." },
      { day: 3, theme: "Understanding the Story", idea: "The pain is real. But the story we've told ourselves about it can sometimes make it heavier than it needs to be.", reflect: ["What story have I told myself about this?", "Is there another way to understand what happened?"], practice: "Reflective Reading · Release Writing", action: "What story have you told yourself about this?" },
      { day: 4, theme: "Body & Emotion", idea: "Emotion that isn't processed doesn't disappear — it settles somewhere in the body.", reflect: ["Where do I hold this in my body?", "What happens when I bring gentle attention there?"], practice: "Body Scan · Breathwork", action: "Notice where you hold this in your body." },
      { day: 5, theme: "Release", idea: "Some things need to be written before they can be released — even if they're never sent.", reflect: ["What have I never said to whoever or whatever hurt me?", "What would it feel like to finally write it?"], practice: "Release Writing — an unsent letter", action: "Write an unsent letter to whoever or whatever hurt you." },
      { day: 6, theme: "Rest in Nature", idea: "Healing isn't only inner work — the nervous system heals through rest, too.", reflect: ["What does genuine rest feel like for me?", "What did I notice being outside, unplugged?"], practice: "Nature Connection · Contemplative Walking", action: "Spend time outside without your phone." },
      { day: 7, theme: "Moving Forward", idea: "You don't have to resolve everything to move forward. You only need to be willing to set one thing down.", reflect: ["What am I ready to let go of?", "What has shifted, even slightly, this week?"], practice: "Gratitude + The Three Questions", action: "Write: What am I ready to let go of?" }
    ]
  },
  {
    slug: "build-self-confidence", area: "self", title: "Build Self-Confidence",
    outcome: "I feel more capable, more courageous, and less held back by self-doubt.",
    days: [
      { day: 1, theme: "Where You Are Now", idea: "Confidence isn't the absence of doubt — it's acting well despite it. First, notice where doubt holds you back.", reflect: ["Where do I hold myself back most often?", "What story do I tell myself in those moments?"], practice: "Journalling + Sacred Silence", action: "Write: Where do I hold myself back?" },
      { day: 2, theme: "Your Evidence", idea: "You already have more proof of your own courage than your inner critic gives you credit for.", reflect: ["What have I already done that took real courage?", "What does that evidence say about me?"], practice: "Journalling · Gratitude (self-focused)", action: "List 10 things you have already done that took courage." },
      { day: 3, theme: "The Inner Critic", idea: "The inner critic often sounds urgent and true. It's rarely either.", reflect: ["What's my most common self-critical thought?", "What would I say back to it, with kindness?"], practice: "Self-Compassion Practice · Journalling", action: "Notice your most common self-critical thought. Respond with kindness." },
      { day: 4, theme: "Small Brave Action", idea: "Confidence is built in motion, not in thought. One small brave act does more than a week of reassurance.", reflect: ["What have I been avoiding out of discomfort, not danger?", "What happened when I did it anyway?"], practice: "Morning Intention · Contemplative Walking", action: "Do one small thing you would normally avoid." },
      { day: 5, theme: "Speak Up", idea: "Every time you stay quiet to avoid friction, you also lose a little of your own voice.", reflect: ["Where have I been staying quiet to keep the peace?", "What did it feel like to speak clearly instead?"], practice: "Assertive Communication · Journalling", action: "Express one opinion or need clearly with one real person." },
      { day: 6, theme: "Celebrate Yourself", idea: "Confidence compounds when you actually notice what you did well, instead of skipping straight to what's next.", reflect: ["What did I do well this week that I almost overlooked?", "What does that tell me about my capability?"], practice: "Gratitude · Evening Reflection", action: "Write 3 things you did well this week." },
      { day: 7, theme: "Your Confident Self", idea: "You already know what you look like at your best. The work is closing the gap between that and today.", reflect: ["Who am I when I'm at my best?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Journalling", action: "Describe who you are when you are at your best." }
    ]
  },
  {
    slug: "emotional-balance", area: "self", title: "Emotional Balance",
    outcome: "I understand my emotional patterns and have tools to feel more balanced.",
    days: [
      { day: 1, theme: "Name What You Feel", idea: "You can't work with an emotion you haven't named. Naming it is the first act of steadying it.", reflect: ["What emotions am I carrying right now?", "Which one is loudest today?"], practice: "Journalling + Sacred Silence", action: "What emotions am I carrying right now?" },
      { day: 2, theme: "Your Body Knows", idea: "Emotion isn't only a thought — it's a physical sensation, often felt before it's understood.", reflect: ["Where in my body do I feel my emotions?", "What does that sensation actually feel like?"], practice: "Body Scan · Box Breathing", action: "Where in your body do you feel your emotions?" },
      { day: 3, theme: "Understanding the Pattern", idea: "Strong reactions usually have a familiar shape. Once you see the pattern, it loses some of its grip.", reflect: ["What tends to trigger my strongest reactions?", "Have I felt this exact pattern before?"], practice: "Pattern journal · Loving Kindness (self)", action: "What triggers strong emotional reactions in you?" },
      { day: 4, theme: "Be Kinder to Yourself", idea: "Emotional balance isn't about feeling less — it's about meeting what you feel with more kindness.", reflect: ["How would I write to a close friend feeling this?", "What changes when I offer myself that same kindness?"], practice: "Self-Compassion Practice · Journalling", action: "Write to yourself as you would write to a close friend." },
      { day: 5, theme: "Create Stillness", idea: "Stillness doesn't erase emotion. It gives it enough room to move through you instead of getting stuck.", reflect: ["What did I notice during a few quiet minutes today?", "What settled, even slightly?"], practice: "Guided Meditation · Breathwork", action: "10 minutes of guided meditation." },
      { day: 6, theme: "Restore", idea: "Balance isn't maintained by willpower alone — it's maintained by genuine restoration.", reflect: ["What genuinely restores me?", "When did I last make time for it?"], practice: "Nature Connection · Evening Reflection", action: "Do something that genuinely restores you." },
      { day: 7, theme: "Integrate", idea: "By now you have real evidence of what helps you feel steady. Write it down before the week fades.", reflect: ["What helps me feel emotionally steady?", "What is the most important thing I learned this week?"], practice: "Gratitude + The Three Questions", action: "Write: What helps me feel emotionally steady?" }
    ]
  },

  // ===================== RELATIONSHIPS =====================
  {
    slug: "fix-your-relationship", area: "relationships", title: "Fix Your Relationship",
    outcome: "I understand how I show up in this relationship and have taken one meaningful step forward.",
    days: [
      { day: 1, theme: "Understand the Relationship", idea: "Most relationship pain has a pattern underneath it. See the pattern before trying to fix the moment.", reflect: ["What pattern keeps repeating in this relationship?", "What's my part in keeping it going?"], practice: "Journalling + Sacred Silence", action: "Identify one pattern repeating in this relationship." },
      { day: 2, theme: "Listen Differently", idea: "Most of us listen to reply. Real connection starts when you listen only to understand.", reflect: ["What did I actually hear when I stopped preparing my response?", "What surprised me?"], practice: "Deep Listening", action: "Have one conversation without interrupting or advising." },
      { day: 3, theme: "Say What You Mean", idea: "Vague honesty helps no one. Clear, kind honesty is what actually moves things forward.", reflect: ["What have I been saying indirectly that I could say plainly?", "What held me back from saying it clearly before?"], practice: "Assertive Communication · Journalling", action: "Practise one honest statement with this person." },
      { day: 4, theme: "Understand Your Needs", idea: "You can't ask for what you need if you haven't named it, even to yourself.", reflect: ["What do I actually need from this relationship?", "What do I think they need?"], practice: "Journalling · Loving Kindness", action: "Write: What do I need? What do they need?" },
      { day: 5, theme: "Healthy Boundaries", idea: "A boundary isn't a wall. It's a way of protecting a relationship you actually want to keep.", reflect: ["What boundary have I been avoiding naming?", "What am I afraid will happen if I name it?"], practice: "Boundary Reflection · Breathwork", action: "Identify one boundary you need to communicate." },
      { day: 6, theme: "Conflict & Repair", idea: "Repair rarely requires a perfect apology — it requires one honest, accountable step.", reflect: ["What's one small repair I could offer today?", "What's stopped me from offering it before now?"], practice: "Repair Conversation", action: "Take one small repair action today." },
      { day: 7, theme: "The Relationship You Want", idea: "Standards aren't demands — they're a clear description of the relationship you're actually building toward.", reflect: ["What are my standards for this relationship?", "What is the most important thing I learned this week?"], practice: "Gratitude + The Three Questions", action: "Write your relationship standards." }
    ]
  },
  {
    slug: "communicate-with-confidence", area: "relationships", title: "Communicate with Confidence",
    outcome: "I communicate more clearly, more honestly, and with less fear.",
    days: [
      { day: 1, theme: "How You Communicate Now", idea: "Before changing how you communicate, it helps to honestly see the pattern you use now.", reflect: ["Where do I go quiet instead of speaking up?", "Where do I overreact instead of staying calm?"], practice: "Journalling + Sacred Silence", action: "Where do I go quiet? Where do I overreact?" },
      { day: 2, theme: "Listen First", idea: "Confidence in conversation often starts with full presence, not a clever response.", reflect: ["What did I notice when I gave someone my full attention?", "What usually gets in the way of that?"], practice: "Deep Listening", action: "One full conversation focused entirely on the other person." },
      { day: 3, theme: "Say It Clearly", idea: "Apologising before you've even spoken teaches people to expect less from your words.", reflect: ["Where do I preface things with an apology I don't need?", "What did it feel like to skip it?"], practice: "Assertive Communication · Release Writing", action: "Practise one direct statement without apologising first." },
      { day: 4, theme: "Express Appreciation", idea: "Specific appreciation, said out loud, builds more trust than most people realise.", reflect: ["Who deserves to hear something specific I appreciate about them?", "What stopped me from saying it before?"], practice: "Appreciation Practice · Loving Kindness (others)", action: "Tell one person specifically what you value about them — out loud." },
      { day: 5, theme: "Difficult Conversation", idea: "The conversation you're avoiding is usually smaller in reality than it is in your head.", reflect: ["What conversation have I been putting off?", "What's the actual cost of continuing to avoid it?"], practice: "Breathwork (beforehand) · Assertive Communication", action: "Have one conversation you have been avoiding." },
      { day: 6, theme: "Repair or Deepen", idea: "Connection needs maintenance, not just crisis management.", reflect: ["Who have I been meaning to reconnect with?", "What's one small resentment I could name and release?"], practice: "Repair Conversation · Connection Call", action: "Reach out to someone you have been meaning to connect with." },
      { day: 7, theme: "Reassess", idea: "The kind of communicator you become is built one honest conversation at a time.", reflect: ["What kind of communicator do I want to be?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Journalling", action: "What kind of communicator do I want to be?" }
    ]
  },
  {
    slug: "set-healthy-boundaries", area: "relationships", title: "Set Healthy Boundaries",
    outcome: "I understand where I need boundaries and have practised communicating one.",
    days: [
      { day: 1, theme: "Where Boundaries Are Missing", idea: "Every automatic 'yes' is worth a second look — especially the ones that quietly cost you something.", reflect: ["Where do I say yes when I mean no?", "What does it usually cost me afterward?"], practice: "Journalling + Sacred Silence", action: "Where do I say yes when I mean no?" },
      { day: 2, theme: "Understand People-Pleasing", idea: "People-pleasing usually isn't about kindness — it's about managing a fear underneath it.", reflect: ["What am I afraid will happen if I say no?", "Where did I learn that fear?"], practice: "Reflective Reading · Journalling", action: "What am I afraid will happen if I say no?" },
      { day: 3, theme: "Name the Boundary", idea: "You can't hold a boundary you haven't clearly named — even to yourself.", reflect: ["What boundary do I most need right now?", "What would change if I held it?"], practice: "Boundary Reflection · Contemplative Walking", action: "Walk with the question: What boundary do I most need right now?" },
      { day: 4, theme: "Practice Saying No", idea: "A boundary doesn't need a paragraph of justification. A short, kind no is enough.", reflect: ["What did it feel like to say no without over-explaining?", "What did I notice in the other person's response?"], practice: "Boundary Practice (small)", action: "Say no to one small thing today — without over-explaining." },
      { day: 5, theme: "Have the Conversation", idea: "The boundary conversation you're dreading is usually easier once you actually have it.", reflect: ["What's the boundary I most need to communicate?", "What made it easier or harder than expected?"], practice: "Breathwork (beforehand) · Assertive Communication", action: "Communicate one boundary clearly and kindly with one real person." },
      { day: 6, theme: "Notice What Changes", idea: "Boundaries change relationships — often for the better, even when it's uncomfortable at first.", reflect: ["What felt different when I held a boundary?", "What surprised me about the outcome?"], practice: "Journalling · Evening Reflection", action: "What felt different when you held a boundary?" },
      { day: 7, theme: "Reassess", idea: "The boundaries that matter most are the ones that make your relationships healthier, not smaller.", reflect: ["What boundaries make my relationships healthier?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Relationship Gratitude", action: "Write: What boundaries make my relationships healthier?" }
    ]
  },
  {
    slug: "rebuild-trust", area: "relationships", title: "Rebuild Trust",
    outcome: "I understand what trust needs and have taken meaningful steps to begin rebuilding it.",
    days: [
      { day: 1, theme: "Understand What Happened", idea: "Rebuilding trust starts with an honest look at what actually broke it — including your part.", reflect: ["What broke the trust here?", "What is my part in this?"], practice: "Journalling + Sacred Silence", action: "What broke the trust? What is my part in this?" },
      { day: 2, theme: "Listen to Understand", idea: "You don't have to agree with someone's experience to genuinely try to understand it.", reflect: ["What might their experience of this actually be?", "What have I not fully let myself hear yet?"], practice: "Deep Listening · Loving Kindness", action: "Try genuinely to understand the other person's experience." },
      { day: 3, theme: "Express How You Feel", idea: "Writing what you actually feel — before deciding what to say out loud — often makes the real conversation clearer.", reflect: ["What do I actually feel about this, underneath the surface?", "What's true that I haven't said yet?"], practice: "Assertive Communication · Release Writing (unsent first)", action: "Write an unsent letter. Then decide what to actually say." },
      { day: 4, theme: "Acknowledge & Repair", idea: "Trust rebuilds through accountability, not through time alone.", reflect: ["What's one clear accountability step I can take?", "What has stopped me from taking it already?"], practice: "Journalling · Repair Conversation Prep", action: "Take one clear accountability step." },
      { day: 5, theme: "Consistent Small Actions", idea: "Trust isn't rebuilt by one grand gesture — it's rebuilt by small actions, repeated.", reflect: ["What's one small action that shows I'm genuinely trying?", "What would consistency look like here?"], practice: "Act of Kindness · Journalling", action: "Do one thing today that shows you are genuinely trying." },
      { day: 6, theme: "Create New Patterns", idea: "New trust needs new patterns — not a return to how things were before.", reflect: ["What new pattern could replace the old one?", "What did full presence feel like today?"], practice: "Connection Call · Journalling", action: "One phone-free conversation with full presence." },
      { day: 7, theme: "Reassess", idea: "Sometimes rebuilding trust reveals a relationship worth investing in fully. Sometimes it reveals something else. Both are useful to know.", reflect: ["Is this relationship worth continuing to invest in?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Relationship Gratitude", action: "Is this relationship worth continuing to invest in?" }
    ]
  },

  // ===================== PURPOSE =====================
  {
    slug: "find-your-purpose", area: "purpose", title: "Find Your Purpose",
    outcome: "I have greater clarity about what matters and a direction I can actually act on.",
    days: [
      { day: 1, theme: "What Matters", idea: "Purpose isn't discovered abstractly — it shows up in the moments you already felt most alive.", reflect: ["When have I felt most alive?", "What was actually happening in that moment?"], practice: "Journalling · Sacred Silence · Values Exercise", action: "List moments when you felt most alive." },
      { day: 2, theme: "Your Values", idea: "Values chosen consciously carry a different weight than values simply inherited.", reflect: ["What are my 5 core values?", "Which ones did I actually choose, versus inherit?"], practice: "Values Exercise · Contemplative Walking", action: "Choose your 5 core values. Walk with them." },
      { day: 3, theme: "Your Strengths", idea: "You're often the last person to see clearly what you're genuinely good at.", reflect: ["What are 5 genuine strengths I bring?", "Who has noticed these in me before?"], practice: "Energy Audit · Journalling", action: "Identify 5 genuine strengths." },
      { day: 4, theme: "What's Holding You Back", idea: "Most stuck decisions have a quiet fear underneath them. Naming it is often enough to loosen its grip.", reflect: ["What fear is influencing a decision I'm avoiding?", "What would I do if that fear weren't there?"], practice: "Journalling · Body Scan", action: "Name one fear influencing a current decision." },
      { day: 5, theme: "Your Direction", idea: "A year is close enough to imagine clearly and far enough to actually change something.", reflect: ["What does my ideal direction look like one year from now?", "What's the first sign I'm moving toward it?"], practice: "Contemplative Walking · Journalling", action: "Describe your ideal direction one year from now." },
      { day: 6, theme: "Make the Choice", idea: "Clarity without a decision is just an idea. Decisions are what actually move a life forward.", reflect: ["What decision have I been postponing?", "What's actually stopping me from making it?"], practice: "Courageous Action · Decision Journal", action: "Make one decision you have been postponing." },
      { day: 7, theme: "Your Next Chapter", idea: "Purpose becomes real through priorities, not through one big revelation.", reflect: ["What are my top 3 priorities for the next 30 days?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Goal Setting", action: "Choose 3 priorities for the next 30 days." }
    ]
  },
  {
    slug: "make-better-decisions", area: "purpose", title: "Make Better Decisions",
    outcome: "I have a clearer decision-making process and have made at least one meaningful decision.",
    days: [
      { day: 1, theme: "How You Decide Now", idea: "Before changing how you decide, notice honestly what you've been avoiding deciding.", reflect: ["What decisions am I avoiding right now?", "What's kept me from deciding so far?"], practice: "Journalling + Sacred Silence", action: "What decisions am I avoiding right now?" },
      { day: 2, theme: "What You Actually Value", idea: "Good decisions get easier once they're filtered through what you actually value, not what seems safest.", reflect: ["What does this decision look like filtered through my values?", "What would my values choose here?"], practice: "Values Exercise · Journalling", action: "Filter one decision through your values." },
      { day: 3, theme: "Your Energy Tells You", idea: "The body often knows before the mind admits it. Notice what your energy says.", reflect: ["What does my body say when I sit with this decision?", "Where do I feel resistance or ease?"], practice: "Energy Audit · Contemplative Walking", action: "Walk with the decision. Notice what your body says." },
      { day: 4, theme: "Remove the Noise", idea: "Too much outside input can drown out the one voice that actually needs to decide — yours.", reflect: ["What became clearer with less outside input today?", "Whose opinion have I been over-weighting?"], practice: "Sacred Silence · Journalling", action: "One day with minimal input. No podcasts, no advice." },
      { day: 5, theme: "Make the Call", idea: "At some point, more information stops helping. The decision has to actually be made.", reflect: ["What decision am I ready to make today?", "What does making it, not just thinking about it, feel like?"], practice: "Decision Journal · Courageous Action", action: "Make one clear decision today — and write it down." },
      { day: 6, theme: "Act on It", idea: "A decision without action is still just a thought.", reflect: ["What's one concrete step toward this decision?", "What happens when I actually take it?"], practice: "Courageous Action · Journalling", action: "Take one concrete step toward the decision." },
      { day: 7, theme: "Reassess", idea: "Every decision teaches you something about what you were actually afraid of.", reflect: ["What helped me decide? What was I actually afraid of?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Journalling", action: "What helped me decide? What was I actually afraid of?" }
    ]
  },
  {
    slug: "build-a-career-youre-proud-of", area: "purpose", title: "Build a Career You're Proud Of",
    outcome: "I am clearer about what I want from my work and have taken one meaningful step toward it.",
    days: [
      { day: 1, theme: "Where You Are", idea: "Work either gives energy or drains it — often both, in ways worth naming clearly.", reflect: ["What parts of my work give energy?", "What parts drain it?"], practice: "Journalling · Energy Audit · Sacred Silence", action: "What parts of your work give energy? What drains it?" },
      { day: 2, theme: "What You're Good At", idea: "Other people often see strengths in you before you're willing to claim them yourself.", reflect: ["What strengths have others noticed in me?", "Do I actually believe them?"], practice: "Journalling · Strengths Reflection", action: "Identify 5 strengths others have noticed in you." },
      { day: 3, theme: "What Would Feel Right", idea: "It's easier to move toward a working life you can actually picture in detail.", reflect: ["What does my ideal working life look like in detail?", "What's missing from my current work?"], practice: "Ideal Day Exercise · Contemplative Walking", action: "Describe your ideal working life in detail." },
      { day: 4, theme: "What's Stopping You", idea: "Career fears are rarely admitted out loud — which is exactly why they keep their power.", reflect: ["What fear about my career haven't I admitted?", "What would change if I said it out loud?"], practice: "Journalling · Decision Journal", action: "Name one fear about your career you haven't admitted." },
      { day: 5, theme: "Explore", idea: "You don't need the whole plan — just the next small, real step.", reflect: ["What's one thing I could do this week to move closer?", "What's stopped me from doing it already?"], practice: "Journalling · Courageous Action (small research step)", action: "What one thing could you do this week to move closer?" },
      { day: 6, theme: "One Brave Step", idea: "A visible step, even a small one, changes how a goal feels — from distant to real.", reflect: ["What visible step did I take today?", "What did it feel like to actually take it?"], practice: "Courageous Action · Journalling", action: "Take one visible step toward the career you want." },
      { day: 7, theme: "Your Direction", idea: "Direction becomes real through named priorities, not vague intentions.", reflect: ["What are my next 3 career priorities?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Goal Setting", action: "Define your next 3 career priorities." }
    ]
  },
  {
    slug: "overcome-fear-of-change", area: "purpose", title: "Overcome Fear of Change",
    outcome: "I understand what I am afraid of and have taken at least one real step toward change.",
    days: [
      { day: 1, theme: "Name the Fear", idea: "Fear loses some of its power the moment it's named clearly, instead of just felt vaguely.", reflect: ["What change am I avoiding?", "What am I actually afraid will happen?"], practice: "Journalling + Sacred Silence", action: "What change am I avoiding and why?" },
      { day: 2, theme: "Understand the Cost of Staying", idea: "Staying the same feels safe, but it's rarely actually free.", reflect: ["What is staying the same actually costing me?", "Am I trading growth for comfort?"], practice: "Energy Audit · Journalling", action: "What is staying the same actually costing me?" },
      { day: 3, theme: "What You Actually Want", idea: "It's easier to move toward change you can picture in vivid, specific detail.", reflect: ["What does my life look like in detail if I make this change?", "What draws me most toward it?"], practice: "Contemplative Walking · Journalling", action: "Describe your life in detail if you made this change." },
      { day: 4, theme: "The Smallest Possible Step", idea: "Change doesn't require a leap. It requires one step small enough that it's actually possible.", reflect: ["What's the smallest step that would move this forward?", "What makes it feel possible?"], practice: "Decision Journal · Body Scan", action: "Identify the smallest step that would move things forward." },
      { day: 5, theme: "Take It", idea: "The step you've been circling gets easier the moment you actually take it.", reflect: ["What did it feel like to take that step?", "What did I learn by actually doing it?"], practice: "Courageous Action · Breathwork (beforehand)", action: "Take that one small step today." },
      { day: 6, theme: "Notice What Happens", idea: "Reality is almost always less frightening than the version we rehearse in our heads.", reflect: ["What actually happened when I took the step?", "How did it compare to what I feared?"], practice: "Journalling · Release Writing", action: "What actually happened when you took the step?" },
      { day: 7, theme: "Reassess", idea: "One step reveals the next one. Change is rarely a single leap — it's a sequence.", reflect: ["What is the next step?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Goal Setting", action: "What is the next step? Choose one priority." }
    ]
  },

  // ===================== THE LIFE YOU LIVE =====================
  {
    slug: "stress-less-live-more", area: "life", title: "Stress Less. Live More.",
    outcome: "I understand what stresses me and have practical tools to feel calmer every day.",
    days: [
      { day: 1, theme: "Notice Your Stress", idea: "Before managing stress, it helps to see clearly what's actually giving you energy and what's draining it.", reflect: ["What is giving me energy?", "What is draining it?"], practice: "Journalling + Sacred Silence", action: "Write: What is giving me energy? What is draining it?" },
      { day: 2, theme: "Slow Down", idea: "One intentional pause, held daily, can change the texture of an entire day.", reflect: ["What did one intentional pause feel like today?", "When could I build in another?"], practice: "Box Breathing · Guided Meditation", action: "Build one intentional pause into your day." },
      { day: 3, theme: "Understand Your Triggers", idea: "Stress usually has a short list of repeat offenders. Naming them makes them easier to see coming.", reflect: ["What are my 3 main stress triggers?", "What do they have in common?"], practice: "Pattern Journal · Body Scan", action: "Identify your 3 main stress triggers." },
      { day: 4, theme: "Create Space", idea: "An hour of real space — offline, outside if possible — resets more than it seems like it should.", reflect: ["What did an hour offline feel like?", "What did I notice once the noise stopped?"], practice: "Sacred Silence · Nature Connection", action: "1 hour offline — outside if possible." },
      { day: 5, theme: "Respond Differently", idea: "The moment before a stress reaction is exactly where a breath can change everything that follows.", reflect: ["What stressful moment did I catch today?", "What changed when I breathed first?"], practice: "Breathwork · Journalling", action: "Catch one stressful moment. Breathe first. Then respond." },
      { day: 6, theme: "Restore", idea: "Restoration isn't a reward for finishing everything — it's part of doing anything well.", reflect: ["What did I do purely for restoration today?", "How did it change the rest of my day?"], practice: "Nature Connection · Evening Reflection", action: "Do one thing purely for restoration." },
      { day: 7, theme: "Your Calmer Life", idea: "Calm doesn't happen by accident — it's designed into a week, one choice at a time.", reflect: ["What does my ideal week with calm built in look like?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Evening Reflection", action: "Design your ideal week with calm built into it." }
    ]
  },
  {
    slug: "build-healthier-habits", area: "life", title: "Build Healthier Habits",
    outcome: "I have identified the habits that matter most and made one meaningful change.",
    days: [
      { day: 1, theme: "Your Current Habits", idea: "Most days run on autopilot. This week starts by honestly seeing what's actually shaping them.", reflect: ["What habits are honestly shaping my days right now?", "Which ones surprised me to name?"], practice: "Journalling + Sacred Silence", action: "Honestly list the habits shaping your days right now." },
      { day: 2, theme: "Understand the Pattern", idea: "Unhelpful habits almost always have a trigger hiding just before them.", reflect: ["What triggers my least helpful habits?", "What need is that habit actually meeting?"], practice: "Pattern Journal · Body Scan", action: "What triggers your least helpful habits?" },
      { day: 3, theme: "Choose One to Change", idea: "One habit, genuinely changed, beats five habits half-attempted.", reflect: ["Which one habit matters most to change right now?", "Why this one, and not another?"], practice: "Decision Journal · Contemplative Walking", action: "Pick one habit to improve this week — just one." },
      { day: 4, theme: "Replace Not Remove", idea: "Habits are easier to replace than to simply remove — the routine still needs to go somewhere.", reflect: ["What better alternative could replace this habit?", "What did swapping it feel like today?"], practice: "Morning Intention · Journalling", action: "Swap one habit for a better alternative today." },
      { day: 5, theme: "Build a Ritual", idea: "A ritual you can actually keep beats an ambitious one you'll abandon by Friday.", reflect: ["What morning or evening ritual could I actually keep?", "What makes it realistic?"], practice: "Morning Outdoor Time · Evening Wind-Down", action: "Create one morning or evening ritual you can keep." },
      { day: 6, theme: "Protect Your Environment", idea: "Willpower is unreliable. Environment does a lot of the work for you, if you let it.", reflect: ["What in my environment works against this habit?", "What would removing it change?"], practice: "Environment Reset · Journalling", action: "Remove one thing from your environment that works against you." },
      { day: 7, theme: "Your Rhythm", idea: "A weekly rhythm built around your best habits is more sustainable than daily willpower alone.", reflect: ["What does a simple weekly rhythm look like for me?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Goal Setting", action: "Design a simple weekly rhythm built around your best habits." }
    ]
  },
  {
    slug: "redefine-financial-freedom", area: "life", title: "Redefine Financial Freedom",
    outcome: "I am clearer about my relationship with money and have one practical direction forward.",
    days: [
      { day: 1, theme: "Where You Are Now", idea: "An honest look at money — without shame — is the only real starting point.", reflect: ["How does money actually make me feel?", "What's true about my income and spending right now?"], practice: "Journalling · Money Check-In · Sacred Silence", action: "Honest look at income, spending, and how money makes you feel." },
      { day: 2, theme: "What Money Means to You", idea: "Money is rarely just money — it usually stands in for freedom, security, status, or fear.", reflect: ["Is money freedom, security, status — or fear — for me?", "Where did that association come from?"], practice: "Values Exercise · Contemplative Walking", action: "Is money freedom, security, status — or fear?" },
      { day: 3, theme: "Understand Your Patterns", idea: "Spending patterns reveal values more honestly than intentions do.", reflect: ["Where does my money go that doesn't align with my values?", "What would align it better?"], practice: "Pattern Journal · Release Writing", action: "Where does money go that doesn't align with your values?" },
      { day: 4, theme: "One Financial Decision", idea: "One clear financial decision, made today, does more than a vague plan to \"sort it out eventually.\"", reflect: ["What financial decision have I been avoiding?", "What's stopped me from making it?"], practice: "Decision Journal · Journalling", action: "Make one clear financial decision you have been avoiding." },
      { day: 5, theme: "Remove One Drain", idea: "Small, unnecessary financial drains add up quietly — and are usually easy to remove once named.", reflect: ["What's one unnecessary financial drain I could remove?", "What would that free up?"], practice: "Energy Audit (financial) · Journalling", action: "Identify and remove one unnecessary financial drain." },
      { day: 6, theme: "Create a Simple Plan", idea: "Financial freedom means something different to everyone — define it in your own words, not someone else's.", reflect: ["What does financial freedom mean to me, specifically?", "How is that different from what I assumed it meant?"], practice: "Goal Setting · Journalling", action: "Define what financial freedom means for you — in your own words." },
      { day: 7, theme: "Your Financial Direction", idea: "Ninety days is close enough to plan for and far enough to actually change something.", reflect: ["What are my 3 financial priorities for the next 90 days?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Journalling", action: "Write 3 financial priorities for the next 90 days." }
    ]
  },
  {
    slug: "create-a-life-that-feels-right", area: "life", title: "Create a Life That Feels Right",
    outcome: "I have a clearer picture of how I want to live and the small changes that will take me there.",
    days: [
      { day: 1, theme: "Your Current Life", idea: "Before redesigning anything, see clearly what's already giving and draining your energy.", reflect: ["What is giving my energy right now?", "What is draining it?"], practice: "Journalling · Energy Audit · Sacred Silence", action: "What is giving and draining your energy right now?" },
      { day: 2, theme: "Slow Down", idea: "One intentional pause, held daily, quietly changes how a whole day feels.", reflect: ["What did today's intentional pause feel like?", "What made it hard or easy to hold?"], practice: "Breathwork · Slow Meal", action: "Build one intentional pause into your day." },
      { day: 3, theme: "Your Habits", idea: "Small, unnoticed behaviours are quietly shaping your days more than any big decision does.", reflect: ["What small behaviours are shaping my days?", "Which ones do I actually want to keep?"], practice: "Pattern Journal · Contemplative Walking", action: "Identify the small behaviours quietly shaping your days." },
      { day: 4, theme: "Your Energy", idea: "One unnecessary drain, removed, often creates more relief than one big addition would.", reflect: ["What's one unnecessary drain I could reduce this week?", "What would that make room for?"], practice: "Body Scan · Nature Connection", action: "Remove or reduce one unnecessary drain this week." },
      { day: 5, theme: "Your Environment", idea: "Environment shapes behaviour more than motivation does. Improve the space, and the behaviour often follows.", reflect: ["What part of my environment could I improve today?", "What would that change?"], practice: "Environment Reset · Morning Outdoor Time", action: "Improve one part of your physical environment today." },
      { day: 6, theme: "Enjoy Your Life", idea: "Joy isn't frivolous — it's information about what a life that feels right actually contains.", reflect: ["What genuinely brings me joy?", "When did I last make time for it, without guilt?"], practice: "Joy Practice · Sacred Silence", action: "Do one thing purely because it brings you genuine joy." },
      { day: 7, theme: "Your Way of Living", idea: "A life that feels right is built through a rhythm you can actually keep, not a single dramatic reset.", reflect: ["What does my ideal weekly rhythm look like?", "What is the most important thing I learned this week?"], practice: "The Three Questions · Evening Reflection", action: "Create your ideal weekly rhythm — and commit to it." }
    ]
  }
];

export const LEGACY_JOURNEYS = RETIRED.filter(r => !JOURNEYS.some(j => j.slug === r.slug));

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
