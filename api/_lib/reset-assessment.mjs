// ===================== Digital Life Reset Assessment: the five pillars =====================
// Sent only to members who have the 21 days (reset.content in member.mjs).
// From ASTITVA_Digital_Life_Reset_Assessment.xlsx. basis[i] is the research behind statements[i];
// days are where to begin in the 21 days.
export const RESET_PILLARS = [
  {
    slug: "attention",
    title: "Attention",
    subtitle: "Where your focus goes",
    question: "Does my attention go where I want it to?",
    areas: ["Focus","Priorities","Depth","Time"],
    research: "Based on research on attention, task-switching and mind-wandering (Killingsworth & Gilbert, Gloria Mark, Sophie Leroy). Attention is limited, and where it goes shapes how a day feels.",
    outcome: "I give my attention to what matters.",
    statements: ["I can say where my attention goes in a normal day, and I am comfortable with it.","I can work or study for a stretch without switching to something else.","I give my full attention to whoever or whatever I am doing.","I notice when my attention has been pulled away, and I can bring it back.","I protect some time each day for the things that matter most to me.","My phone being nearby does not make it harder to concentrate.","I can read or listen for a long time without needing to check something.","I choose when to give people and platforms my attention, rather than being called.","I use my best energy of the day for what matters, not for my phone.","I feel the time I spend on screens is time I would choose again."],
    basis: ["Attention allocation — Killingsworth & Gilbert (2010) A wandering mind is an unhappy mind, Science","Task switching — Mark, Gudith & Klocke (2008) The cost of interrupted work, CHI","Attention residue — Leroy (2009) Why is it so hard to do my work?","Mind-wandering awareness — Schooler et al. (2011) Meta-awareness, Trends in Cognitive Sciences","Self-determination — Deci & Ryan (2000) The what and why of goal pursuits","Brain drain — Ward et al. (2017) Journal of the Association for Consumer Research","Sustained attention — Mark (2023) Attention Span; Carr (2010) The Shallows","Interruptions and stress — Mark, Gudith & Klocke (2008); Kushlev & Dunn (2015) Checking email less","Chronobiology of attention — Schmidt et al. (2007) Time-of-day effects on cognition","Intentional use — Hiniker et al. (2016) Not at the expense of..., Ubicomp"],
    days: [1,2,3,4,5]
  },
  {
    slug: "habits",
    title: "Habits",
    subtitle: "The pull behind the phone",
    question: "Do I choose my habits, or do they choose me?",
    areas: ["Triggers","Urges","Design","Awareness"],
    research: "Based on research on habit formation (Wendy Wood, Phillippa Lally), persuasive design (BJ Fogg, Adam Alter) and fear of missing out (Przybylski). Habits are built from cues, and cues can be changed.",
    outcome: "I notice the pull, and I choose.",
    statements: ["I know what usually makes me reach for my phone.","I can notice an urge to check without immediately acting on it.","I can wait in a queue or on a journey without needing a screen.","I do not reach for my phone to escape uncomfortable feelings.","I understand that apps are designed to hold my attention, and I take that into account.","I can put my phone away when I want to, and it feels fine.","I have changed my settings or environment so that good habits are easier.","I know how much time I actually spend on my phone.","I can enjoy social media without feeling pulled to keep scrolling.","When an old habit returns, I treat it with patience and start again."],
    basis: ["Habit cues — Wood & Neal (2007) A new look at habits, Psychological Review","Urge surfing — Bowen & Marlatt (2009) Surfing the urge","Boredom and avoidance — Wilson et al. (2014) Just think, Science","Emotion regulation — Gross (1998); Elhai et al. (2017) Problematic smartphone use","Persuasive design — Fogg (2003) Persuasive Technology; Alter (2017) Irresistible","Fear of missing out — Przybylski et al. (2013) Computers in Human Behavior","Environment design — Wood & Neal (2016); Fogg (2020) Tiny Habits","Self-monitoring — Harkin et al. (2016) Does monitoring goal progress promote goal attainment? Psychological Bulletin","Variable rewards — Skinner (1957); Sherman et al. (2016) The power of the like in adolescence","Habit lapses — Lally et al. (2010) How are habits formed, European Journal of Social Psychology"],
    days: [2,3,6,8,18]
  },
  {
    slug: "presence",
    title: "Presence",
    subtitle: "Real life and real people",
    question: "Am I here for my own life?",
    areas: ["People","Body","Making","Stillness"],
    research: "Based on research on social connection (Holt-Lunstad), the effect of phones on conversation (Przybylski & Weinstein, Roberts & David) and time in nature (Bratman). Presence is what a screen cannot give.",
    outcome: "I am here for my life.",
    statements: ["I have given someone my complete attention recently, with my phone away.","The people closest to me would say I am present when we are together.","I have at least one relationship where I can talk about what really matters.","I regularly spend time with people face to face.","I make time to move my body, outdoors when I can.","I make or create something with my own hands from time to time.","I can enjoy a moment without recording or sharing it.","I can sit with nothing to do and be reasonably at ease.","I write or say thank you, thoughtfully, to people who matter to me.","I have offline activities that I look forward to."],
    basis: ["Phone presence — Przybylski & Weinstein (2013) Journal of Social and Personal Relationships","Phubbing — Roberts & David (2016) My life has become a major distraction from my cellphone","Social connection — Holt-Lunstad et al. (2010) Social relationships and mortality risk, PLoS Medicine","Face-to-face contact — Kushlev et al. (2019) Does internet use reduce time with others?","Nature and wellbeing — Bratman et al. (2015) PNAS; Bowler et al. (2010)","Everyday creativity — Conner, DeYoung & Silvia (2018) Everyday creative activity and wellbeing","Photo-taking and memory — Henkel (2014) Point-and-shoot memories, Psychological Science","Solitude and quiet — Nguyen, Ryan & Deci (2018) Solitude as an approach to affective self-regulation","Gratitude — Kumar & Epley (2018) Undervaluing gratitude, Psychological Science","Savouring — Bryant & Veroff (2007) Savoring: A New Model of Positive Experience"],
    days: [6,7,8,9,10,11,12,13,14]
  },
  {
    slug: "thinking",
    title: "Thinking",
    subtitle: "Judgement and independent thought",
    question: "Do I think for myself?",
    areas: ["Sources","Comparison","Judgement","AI"],
    research: "Based on research on lateral reading and misinformation (Wineburg, Pennycook), social comparison (Festinger, Vogel) and cognitive offloading (Sparrow, Risko & Gilbert). Information is everywhere. Understanding takes effort.",
    outcome: "I use tools to think better, not to stop thinking.",
    statements: ["I check who is saying something, and what they gain, before I believe it.","I check an important claim with a second independent source.","I can tell fact, opinion and claim without evidence apart.","I pause before sharing something that makes me feel strongly.","I know that my feed is shaped by what I and others click on.","I do not compare my everyday life with other people's highlights.","I can disagree with a view and still listen to it.","I try things myself first, then use tools to improve them.","When I use AI, I check anything important before I rely on it.","I feel my own judgement has grown, not shrunk, with the tools I use."],
    basis: ["Source evaluation — Wineburg & McGrew (2019) Lateral reading, Teachers College Record","Lateral reading — Wineburg & McGrew (2019); Stanford History Education Group (2016)","Analytic thinking — Pennycook & Rand (2019) Lazy, not biased, Cognition","Emotion and sharing — Brady et al. (2017) Emotion shapes the diffusion of moralized content, PNAS","Filter bubbles — Pariser (2011); Bakshy, Messing & Adamic (2015) Science","Social comparison — Festinger (1954); Vogel et al. (2014) Psychology of Popular Media Culture","Intellectual humility — Leary et al. (2017) Cognitive and interpersonal features of intellectual humility","Generation effect — Slamecka & Graf (1978); Sparrow, Liu & Wegner (2011) Google effects on memory, Science","AI and learning — Bastani et al. (2024) Generative AI can harm learning, SSRN working paper","Cognitive offloading — Risko & Gilbert (2016) Cognitive offloading, Trends in Cognitive Sciences; Gerlich (2025) Societies"],
    days: [4,15,16,17]
  },
  {
    slug: "boundaries",
    title: "Boundaries",
    subtitle: "The rules that protect your life",
    question: "Do I decide when technology gets my time?",
    areas: ["Rules","Environment","Sleep","Purpose"],
    research: "Based on research on implementation intentions (Gollwitzer), bedtime phone use and sleep (Exelmans & Van den Bulck) and limited social media use (Hunt et al.). Environment beats willpower.",
    outcome: "Technology serves my priorities.",
    statements: ["I have rules for when my phone is away, such as meals and the first hour of the day.","I charge my phone away from my bed, or I switch it off at night.","I turn off notifications that I do not need.","I have a way of using social media that suits me, such as set times.","My work or study has times when I am not expected to respond.","I keep essential tools available and do not feel I must go without technology.","I arrange my phone, such as folders and home screen, so the useful things come first.","I have decided what role AI should play in my life and my work.","I can keep a boundary even when other people do not.","I feel technology serves my priorities, not the other way round."],
    basis: ["Implementation intentions — Gollwitzer & Sheeran (2006) Meta-analysis, Advances in Experimental Social Psychology","Sleep and screens — Exelmans & Van den Bulck (2016) Bedtime mobile phone use and sleep, Social Science & Medicine","Notification overload — Pielot et al. (2014) Didn't you see my message? Ubicomp; Kushlev et al. (2016) CHI","Limited use — Hunt et al. (2018) No more FOMO, Journal of Social and Clinical Psychology","Right to disconnect — Derks et al. (2014) Switching on and off, Journal of Occupational Health Psychology","Digital wellbeing — Vanden Abeele (2021) Digital wellbeing as a dual-process phenomenon, Mobile Media & Communication","Choice architecture — Thaler & Sunstein (2008) Nudge","Technology and agency — Bandura (2001) Social cognitive theory, Annual Review of Psychology","Boundary setting — Kreiner, Hollensbe & Sheep (2009) Balancing borders and bridges, Academy of Management Journal","Digital autonomy — Peters, Calvo & Ryan (2018) Designing for motivation, engagement and wellbeing in digital experience, Frontiers in Psychology"],
    days: [18,19,20,21]
  }
];

// Same bands as the workbook, on a 0-100 score.
export const BANDS = [
  { min: 80, label: "Thriving", overall: "This is a strong foundation. Deepen it and share what you have learned.", pillar: "This foundation is strong. Build on it daily." },
  { min: 60, label: "Growing", overall: "You have real strengths and momentum. Give your attention to the lowest pillar.", pillar: "Good awareness. Deepen it with practice." },
  { min: 40, label: "Developing", overall: "You are awakening to what is possible. The journey has begun, and that is everything.", pillar: "This area is waking up and deserves attention." },
  { min: 0, label: "Beginning", overall: "You are exactly where you need to be. Every journey starts here.", pillar: "A low score is a seed, not a failure. Start here." }
];

export const ACTIVITIES = ["Social media", "Video and streaming", "Messaging and calls", "News and browsing", "Games", "Shopping", "Work or study on a screen", "Other"];

export const PLAN = ["I want more time for…", "I want less of…", "I will use technology to…", "I will protect my attention by…", "I want to reconnect with…", "I want to experience…", "I want to create…", "When old habits return, I will…", "One change I will continue for 30 days is…"];
