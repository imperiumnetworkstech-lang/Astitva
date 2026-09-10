// ===================== The ASTITVA Life Assessment — Five Pillars =====================
// Source: ASTITVA_Life_Assessment v1 (Murti Kerkar). 1-10 scale, 10 statements per pillar.
// This is a mirror, not a score to pass or fail — framed that way throughout the UI.

export const PILLARS = [
  {
    slug: "identity", number: "01", title: "Identity", icon: "bi-person-circle", subtitle: "Self-Mastery — Who am I?",
    areas: "Identity · Self-Worth · Beliefs · Authenticity",
    outcome: "I know who I am.",
    lifeArea: "self",
    statements: [
      "I can describe who I am beyond my job title, roles, or what others think of me.",
      "I live according to my own values rather than trying to meet other people's expectations.",
      "I accept myself — including my flaws — without harsh self-judgment.",
      "When someone criticises me, I can hear it without it destroying my sense of self.",
      "I know what I truly value in life — and my daily choices reflect those values.",
      "I feel confident being myself in most situations without needing approval from others.",
      "I understand why I respond the way I do in difficult situations.",
      "I believe I am enough — without needing to prove my worth through achievement.",
      "I can identify limiting beliefs I have about myself and consciously challenge them.",
      "I live honestly — I say what I mean and act in line with who I truly am."
    ]
  },
  {
    slug: "mind", number: "02", title: "The Mind", icon: "bi-lightbulb-fill", subtitle: "Mind Mastery — Why do I think and feel the way I do?",
    areas: "Thoughts · Emotions · Habits · Awareness",
    outcome: "I understand my mind instead of being controlled by it.",
    lifeArea: "self",
    statements: [
      "I am aware of my thoughts as they happen — I notice them without being ruled by them.",
      "When I feel a strong emotion, I can pause before reacting.",
      "I understand where most of my fears and anxieties actually come from.",
      "I can let go of negative thoughts rather than replaying them repeatedly.",
      "I have daily habits that support my mental energy and emotional wellbeing.",
      "I respond to setbacks with curiosity rather than self-blame or shame.",
      "I am present in conversations — I listen fully rather than planning my response.",
      "I understand the difference between reacting and consciously responding.",
      "I manage my mental energy — I know when I need rest, focus, or recovery.",
      "I am generally aware of patterns of thinking that do not serve me well."
    ]
  },
  {
    slug: "relationships", number: "03", title: "Relationships", icon: "bi-heart-fill", subtitle: "Relationship Mastery — How do I build meaningful relationships?",
    areas: "Love · Communication · Forgiveness · Boundaries",
    outcome: "I create relationships that help people grow.",
    lifeArea: "relationships",
    statements: [
      "I feel genuinely connected to at least a few people in my life.",
      "I can express how I feel to people I care about without shutting down or becoming defensive.",
      "I listen to understand — not just to reply or defend myself.",
      "I have forgiven people who hurt me — not for them, but for my own freedom.",
      "I am able to set healthy limits without excessive guilt or fear of rejection.",
      "I love people without losing myself or becoming dependent on their approval.",
      "I take responsibility for my part in relationship difficulties — without blaming only others.",
      "I know the difference between love and dependency — and which drives my closest relationships.",
      "I have at least one relationship where I feel fully seen and accepted.",
      "I recover from conflict in relationships without it permanently damaging the connection."
    ]
  },
  {
    slug: "purpose", number: "04", title: "Purpose", icon: "bi-compass-fill", subtitle: "Purpose Mastery — Why am I here?",
    areas: "Work · Money · Meaning · Contribution",
    outcome: "I live for something bigger than myself.",
    lifeArea: "purpose",
    statements: [
      "I feel that my life has meaning — that what I do matters beyond just earning money.",
      "I know what I would do with my life even if money were not a concern.",
      "My work feels aligned with my values — not just something I do to survive.",
      "I have a healthy and conscious relationship with money — not driven by fear or scarcity.",
      "I can define what 'enough' means to me — in money, work, and achievement.",
      "I contribute to something beyond my own needs — to others, my community, or a cause.",
      "I have a clear direction for my life — even if all the details are not yet known.",
      "I feel energised by what I do most of the time — not just on rare occasions.",
      "I make financial decisions consciously — aligned with what I value, not just from habit or fear.",
      "I believe my best contribution to the world is still ahead of me."
    ]
  },
  {
    slug: "living", number: "05", title: "Living", icon: "bi-sun-fill", subtitle: "Life Mastery — How do I live well?",
    areas: "Peace · Presence · Gratitude · Growth · Legacy",
    outcome: "I live consciously, peacefully, and meaningfully.",
    lifeArea: "life",
    statements: [
      "I experience genuine inner peace — not just the absence of crisis, but a real sense of calm.",
      "I am present in my daily life — not constantly distracted by the past or future.",
      "I feel genuine gratitude regularly — not just when things go well.",
      "I grow through difficulties — I can look back and see how challenges have made me stronger.",
      "I take genuine care of my physical body — sleep, movement, and nourishment.",
      "I find moments of genuine joy and pleasure in ordinary daily life.",
      "I accept what I cannot control — and focus my energy only on what I can change.",
      "I regularly reflect on my life — not just react to it.",
      "I am building a life I will be proud of when I look back at the end of my years.",
      "I feel that I am growing as a person — that I am becoming more fully myself over time."
    ]
  }
];

export function scoreBand(pct) {
  if (pct >= 80) return { label: "A genuine strength", tone: "strong" };
  if (pct >= 60) return { label: "Steady ground", tone: "steady" };
  if (pct >= 40) return { label: "Asking for attention", tone: "attention" };
  return { label: "Your greatest room to grow", tone: "grow" };
}
