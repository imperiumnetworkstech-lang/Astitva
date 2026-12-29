// ===================== 7-Day Journey activities =====================
// Source: SELF / RELATIONSHIP / PURPOSE / LIVING – Activities (Murti Kerkar).
// One activity per life area per day. Every journey in an area uses that area's
// Day N activity on its Day N. It appears as the "Activity" step of the module,
// one small screen ("block") at a time — see js/activity.js for how each block
// type is shown. The activity's 24-hour challenge becomes the module's Act step.
//
// Block types: intro, write, prompts, sentences, columns, table, choose, menu,
// quiz, ask, quote, circles, breathe, letgo (never saved), silence, affirm,
// checklist, thoughts, situations, flip, energy, chest, reminders, share.

const SHARE = {
  type: "share", key: "share",
  title: "Share your experience",
  text: "You've reached the end of seven days. Before your closing reflection, put this week into your own words."
};

// Only sent to people who paid (journey.content in member.mjs). Never put this text in js/, which anyone can read.
export const ACTIVITIES = {
  // ======================================================================
  self: {
    1: {
      title: "Who have you been?", icon: "bi-person-bounding-box", minutes: 10,
      tagline: "Understand your self-concept — the picture you carry of who you are.",
      blocks: [
        { type: "intro", lines: ["Take a quiet 10 minutes.", "Your self-concept is the picture you carry of who you are.", "Today, don't try to change it. Just discover it."] },
        { type: "prompts", key: "been", title: "Who have I been until today?", text: "Look at your life honestly. Write whatever comes to you.", items: [
          { label: "What have I been thinking about myself?", hint: "The thoughts you have repeatedly carried about yourself." },
          { label: "What have I believed about myself?", hint: "The beliefs that have shaped you." },
          { label: "What have I been saying to myself?", hint: "When something goes wrong, when you succeed, when you look in the mirror — what does your inner voice say?" }
        ] },
        { type: "sentences", key: "believe", title: "This is who I believe I am.", text: "Complete these quickly — the first thing that comes.", items: [
          "I am the kind of person who…", "I am good at…", "I struggle with…", "I feel confident when…", "I feel insecure when…",
          "I usually react by…", "People see me as…", "I see myself as…", "I believe I deserve…", "I believe I don't deserve…"
        ] },
        { type: "choose", key: "learned", multi: true, title: "Now step back.", text: "Read what you wrote. Where did I learn to see myself this way?",
          options: ["My family", "My experiences", "My relationships", "My successes", "My failures", "Other people's opinions"], note: "Write whatever comes to you…" },
        { type: "quote", title: "One powerful question", quote: "Is this who I truly am, or is this simply the picture of myself I have been carrying?", after: "Don't change the answer. Just become aware of it." }
      ]
    },
    2: {
      title: "Your powers", icon: "bi-lightning-charge-fill", minutes: 5,
      tagline: "You have more power over your day than you think.",
      blocks: [
        { type: "choose", key: "action", title: "One real-life action", text: "Choose ONE thing you will do today.", options: [
          "Speak kindly to yourself", "Take a walk instead of scrolling", "Call someone you love", "Say no to something you don't want",
          "Spend 10 minutes in silence", "Start something you've been postponing", "Apologise", "Express gratitude",
          "Choose not to react to something that normally triggers you"
        ] }
      ],
      challenge: { text: "Do the one real-life action you chose — today, not tomorrow.", fromKey: "action" }
    },
    3: {
      title: "Identity shift", icon: "bi-arrow-left-right", minutes: 15,
      tagline: "Who am I today — and who do I want to become?",
      blocks: [
        { type: "columns", key: "shift", title: "Your current reality → your desired reality", left: "My current reality", right: "My desired reality", rows: [
          ["Who I am today", "Who I want to become"], ["What I think about myself", "What I want to believe about myself"],
          ["How I feel", "How I want to feel"], ["How I behave", "How I want to behave"], ["My current habits", "My new habits"],
          ["What I allow", "What I choose"], ["What I fear", "What I am ready to face"], ["How I live", "How I want to live"]
        ] },
        { type: "prompts", key: "both", title: "Now, look at both sides.", items: [
          { label: "What is the biggest difference between the person I am today and the person I want to become?" },
          { label: "What is one thing I need to stop doing?" },
          { label: "What is one thing I need to start doing?" }
        ] },
        { type: "write", key: "oneChange", title: "Choose just ONE change", label: "The one change I'll practise today", placeholder: "One small step…" },
        { type: "affirm", title: "A promise to yourself", lines: ["I may not be the person I want to become today,", "but I can start becoming that person with the choices I make."] }
      ],
      challenge: { text: "Practise your ONE change today. Don't wait for tomorrow. Don't wait to feel ready. Take one small step.", fromKey: "oneChange" }
    },
    4: {
      title: "Let go", icon: "bi-feather", minutes: 20,
      tagline: "Make room for peace and a new beginning.",
      blocks: [
        { type: "prompts", key: "within", title: "Step 1 · Look within", text: "Sit somewhere quiet and answer honestly. Don't judge yourself.", items: [
          { label: "Is there someone I am still angry with?" }, { label: "Is there something I still regret?" },
          { label: "Have I been holding on to something that hurt me?" }, { label: "Am I blaming myself for something that happened?" },
          { label: "What memory still makes me feel uncomfortable?" }
        ] },
        { type: "breathe", title: "Breathe and watch it pass", count: 4, mantra: "I see it. I acknowledge it. I can let it go.",
          text: "Allow thoughts, memories and feelings to come and go. When something difficult appears, say the words below and imagine placing a full stop after the thought. Don't fight it. Don't follow it." },
        { type: "letgo", title: "Step 2 · Permission to let go", prompts: ["What is hurting me?", "What am I still carrying?", "What am I ready to let go of?"],
          words: ["I acknowledge what happened.", "I choose not to carry it forward."],
          note: "Letting go does not mean what happened was okay. You don't have to forgive, forget or let anyone back into your life. You can let go while keeping healthy boundaries." },
        { type: "silence", title: "10 minutes of silence", minutes: 10, text: "No phone. No music. No distractions. Thoughts may come. Memories may come. Let them come. Let them go. You don't need to solve anything — just notice." },
        { type: "affirm", title: "A promise to yourself", lines: ["I will stop punishing myself for the past.", "I will learn from what happened.", "I will give myself time to heal.", "I will make room for peace and a new beginning."] }
      ],
      challenge: { text: "When an old memory or painful thought comes back today, pause, take a slow breath and remind yourself: “That was part of my past. I am here, and I can choose what I do next.”" }
    },
    5: {
      title: "Healing", icon: "bi-heart-pulse-fill", minutes: 10,
      tagline: "Forgive, be grateful and love yourself.",
      blocks: [
        { type: "affirm", title: "Step 1 · Ask for forgiveness", text: "Close your eyes. Think of anyone you may have hurt through your thoughts, words or actions. Say gently:",
          lines: ["To everyone I may have hurt, knowingly or unknowingly,", "through my thoughts, words or actions,", "I sincerely ask for forgiveness."] },
        { type: "affirm", title: "Step 2 · Forgive others", text: "Think of anyone who may have hurt you. If you feel ready, say:",
          lines: ["To everyone who has hurt me, knowingly or unknowingly,", "through their thoughts, words or actions,", "I choose to forgive and let go."],
          note: "You don't have to forget what happened or accept hurtful behaviour. Give yourself time.", optional: true },
        { type: "affirm", title: "Step 3 · Feel gratitude", text: "The Earth beneath your feet. The water you drink. The air you breathe. The warmth of the sun. Say:",
          lines: ["Thank you, Universe.", "Thank you, Mother Nature, for supporting and sustaining life.", "Thank you for everything I have", "and everything I often forget to appreciate."] },
        { type: "affirm", title: "Step 4 · Love yourself", text: "Place your hand over your heart. Take a gentle breath and say:",
          lines: ["I accept myself just the way I am.", "I forgive myself for my mistakes.", "I am grateful for the person I am becoming.", "I respect myself. I care for myself.", "I love myself, just the way I am."] }
      ],
      challenge: { text: "Do one kind thing for yourself and one kind thing for someone else. Before you sleep, ask: “Did I give a little more forgiveness, gratitude and love today?”" }
    },
    6: {
      title: "You are unique, precious and powerful", icon: "bi-gem", minutes: 5,
      tagline: "Self-love, in front of a mirror.",
      blocks: [
        { type: "affirm", title: "Step 1 · Look at yourself", text: "Stand in front of a mirror. Look into your own eyes and smile. Say these words slowly:",
          lines: ["I am unique.", "I am precious.", "I am worthy of love.", "I have my own strengths and gifts.", "I am learning and growing every day.", "I am proud to be me."] },
        { type: "checklist", key: "next24", title: "Step 2 · Your next 24 hours", text: "Tick what you'll commit to:", items: [
          "Stop putting yourself down", "Speak kindly to yourself", "Do something that makes you happy", "Celebrate one small thing you do well", "Don't compare your life with someone else's"
        ] },
        { type: "affirm", title: "Your promise to yourself", lines: ["I am unique. I am precious. I am powerful.", "I will respect myself, believe in myself and take care of myself.", "I will stop comparing myself with others.", "I will recognise my worth.", "I am lucky to have this life, and I am grateful to be ME."] }
      ],
      challenge: { text: "For the next 24 hours: stop putting yourself down, speak kindly to yourself, do something that makes you happy, and celebrate one small thing you do well." }
    },
    7: { title: "Share your experience", icon: "bi-stars", minutes: 5, tagline: "Look back on your seven days.", blocks: [SHARE] }
  },

  // ======================================================================
  relationships: {
    1: {
      title: "Who is yours?", icon: "bi-bullseye", minutes: 10,
      tagline: "A little experiment that may surprise you.",
      blocks: [
        { type: "intro", lines: ["Who has been with you through every moment of your life?", "Let's try a little experiment."] },
        { type: "circles", key: "circles", centre: "MY LIFE", reveal: "I AM STILL HERE!",
          rings: ["Family", "Friends", "Partner", "Work", "Money", "Possessions"],
          text: "Write the people and things that are important to you in each circle. Then, one by one, imagine they are not there — and tap to cross them out.",
          after: "You have been with yourself through every happy day, every difficult day and every new beginning." },
        { type: "write", key: "knowBetter", title: "How well do I really know myself?", label: "One thing I would like to know or understand better about myself", placeholder: "Write it down…" }
      ],
      challenge: { title: "Your 24-hour smile challenge 😊", text: "Make three people smile today!", items: ["Give someone a nice compliment", "Send a sweet message to someone", "Share a joke or do something kind"] }
    },
    2: {
      title: "The 20-minute connection", icon: "bi-people-fill", minutes: 20,
      tagline: "Make time for someone who matters — including YOU.",
      blocks: [
        { type: "choose", key: "who", title: "Choose your connection", options: [
          "Me time — take yourself out for tea or a walk, enjoy your own company",
          "Family time — share old memories, funny stories or a quick game",
          "Friend time — call a friend, meet for coffee, have a good laugh",
          "Partner time — talk, laugh, ask fun questions or plan something you both enjoy"
        ] },
        { type: "ask", title: "Conversation starters", text: "Keep your phone away. Give this time your attention.", groups: [
          { name: "If you're with someone", items: ["What is your funniest memory of us?", "If we could go anywhere tomorrow, where would we go?", "What is one silly thing you'd love to try?", "What is something you really appreciate about us?"] },
          { name: "If you're spending time alone", items: ["What do I genuinely enjoy?", "What is something fun I haven't done in a while?", "What would make today feel special?"] }
        ] },
        { type: "silence", title: "The 20-minute rule", minutes: 20, text: "Start the timer when your connection begins. Phone away — this time is for them (or you)." }
      ],
      challenge: { text: "Make time for one connection today — yourself, family, a friend or your partner. Don't wait for someone else to make the first move. Plan it, make it happen and enjoy it!", fromKey: "who" }
    },
    3: {
      title: "The secret happiness mission", icon: "bi-gift-fill", minutes: 10,
      tagline: "Can you make someone's day without them seeing it coming?",
      blocks: [
        { type: "write", key: "person", title: "Pick your person", label: "Who will you surprise?", placeholder: "Mum, dad, partner, child, friend, colleague…", text: "Someone in your life — even someone who has quietly helped you. What would make this person smile today?" },
        { type: "menu", key: "surprise", title: "The surprise menu — choose your magic", groups: [
          { name: "The little joy surprise", items: ["Get them their favourite snack or drink", "Play their favourite song", "Bring home something they love", "Plan a little treat they won't expect"] },
          { name: "The heart-warming surprise", items: ["Write a small note telling them why they matter", "Thank them for something you still remember", "Tell them one thing you admire about them", "Message: “I'm lucky to have you in my life.”"] },
          { name: "The fun surprise", items: ["Send a funny picture or joke", "Recreate a funny memory you share", "Challenge them to a silly game", "Plan a little outing together"] },
          { name: "The helping-hand surprise", items: ["Do something they've been putting off", "Take one task off their hands", "Help without being asked", "Give them a little time to relax"] }
        ] },
        { type: "intro", title: "The twist — keep it a surprise 🤫", lines: ["If possible, don't tell them what you're planning.", "Just do it. Watch their reaction. Enjoy their smile.", "And don't expect anything in return."] }
      ],
      challenge: { text: "Make one person genuinely smile today through a thoughtful surprise. It doesn't have to cost money or be perfect — it just has to come from the heart.", fromKey: "surprise" }
    },
    4: {
      title: "See the world through their eyes", icon: "bi-eye-fill", minutes: 15,
      tagline: "What if there is more to someone's story than you know?",
      blocks: [
        { type: "write", key: "who", title: "The other side of the story", label: "Someone I sometimes disagree with", placeholder: "Partner, parent, child, friend, colleague…" },
        { type: "prompts", key: "places", title: "1 · Change places", text: "Imagine you are that person for a moment. Don't assume you know — just be curious.", items: [
          { label: "What might they be feeling?" }, { label: "What could they be worried about?" }, { label: "What might they wish I understood?" }
        ] },
        { type: "ask", title: "2 · A different kind of conversation", text: "Talk to them today, if it feels right. Instead of explaining your side first, ask:", groups: [
          { items: ["“How did you feel about what happened?”", "“Is there something I may not have understood?”", "“What would you like me to know?”"] }
        ], after: "Then listen. Let them finish. You don't have to agree with everything to understand how they feel." },
        { type: "write", key: "discovered", title: "3 · One thing you didn't see before", label: "Something I understand about them now that I didn't notice before", placeholder: "You can come back and add this after your conversation…", optional: true }
      ],
      challenge: { text: "Make one person feel heard today. Give them your full attention, don't prepare your reply while they're talking, and if you disagree, take a breath before responding." }
    },
    5: {
      title: "The thank-you & love challenge", icon: "bi-envelope-heart-fill", minutes: 15,
      tagline: "Two little words can make someone's day — and one person deserves to hear them from YOU.",
      blocks: [
        { type: "sentences", key: "three", title: "Round 1 · Who makes your life better? 💛", text: "Three people who bring something special into your life:", items: ["Person 1", "Person 2", "Person 3"] },
        { type: "choose", key: "thanks", title: "Tell one of them", text: "Pick the words — then send a voice note, call, or say it face to face. A real thank-you feels different!", options: [
          "“Thank you for always thinking of me.”", "“I may not say it often, but I'm lucky to have you.”", "“You make my life a little better.”", "“Thank you for being YOU!”"
        ] },
        { type: "prompts", key: "friend", title: "Round 2 · Your turn in the mirror 🪞", text: "Imagine your best friend is standing there. They've made mistakes, had difficult days, sometimes doubted themselves. What would you say to encourage them? Then read it again — as if you're saying it to yourself.", items: [
          { label: "Kind thing #1" }, { label: "Kind thing #2" }, { label: "Kind thing #3" }
        ] },
        { type: "sentences", key: "me", title: "Three little sentences", items: ["One thing I like about myself is…", "One thing I have done well is…", "From today, I will be kinder to myself by…"] },
        { type: "affirm", title: "Round 3 · The little promise ❤️", text: "Read this aloud:", lines: [
          "I will appreciate the people who make my life special.", "I will not take love, care and friendship for granted.", "I will say thank you more often.",
          "I will stop being so hard on myself.", "I will accept my mistakes and keep learning.", "I will treat myself with the same kindness I give to the people I love."
        ] }
      ],
      challenge: { text: "Make one person smile with a heartfelt thank-you — and do one nice thing for yourself. No waiting for someone to appreciate you first.", items: ["A heartfelt thank-you to someone", "One nice thing for myself"] }
    },
    6: {
      title: "The people, the laughter & the real you", icon: "bi-emoji-laughing-fill", minutes: 15,
      tagline: "How well do you know yourself when you're with the people you love?",
      blocks: [
        { type: "quiz", key: "around", title: "Round 1 · Who are you around others?", text: "No marks, no judgement — just getting to know yourself.", items: [
          { q: "With people I love, I am usually…", options: ["Funny", "Caring", "Quiet", "Talkative", "Helpful"] },
          { q: "When someone disagrees with me, I usually…", options: ["Listen", "Explain myself", "Get upset", "Walk away"] },
          { q: "When I want to say no, I usually…", options: ["Say it", "Feel guilty", "Avoid it", "Say yes anyway"] },
          { q: "When I feel hurt, I usually…", options: ["Talk about it", "Stay quiet", "Get angry", "Pretend I'm fine"] }
        ] },
        { type: "choose", key: "memory", title: "Round 2 · Let's make a memory 📸", text: "Choose someone you enjoy being around and pick one fun idea:", options: [
          "Childhood rewind — share your funniest childhood stories", "Silly photo challenge — the funniest picture you can take together",
          "Music time — play your favourite songs and sing along", "The food adventure — make or try something delicious together",
          "Game time — board game, cards, dumb charades", "Surprise outing — somewhere nearby you've never explored"
        ] },
        { type: "ask", title: "The fun twist", text: "Ask each other:", groups: [{ items: ["What is one thing you love about spending time with me?", "What is one funny memory you will never forget?", "What should we do together next time?"] }], after: "Take a picture if you like — a little reminder of the day." },
        { type: "write", key: "becoming", title: "Round 3 · One little promise", label: "From today, I want to be someone who…", placeholder: "…speaks honestly, listens more, laughs freely, makes more time for the people I love" }
      ],
      challenge: { text: "Don't let today pass like every other day. Make one happy memory with someone you care about — and be yourself while doing it.", fromKey: "memory" }
    },
    7: {
      title: "Love in action", icon: "bi-heart-fill", minutes: 20,
      tagline: "Don't just talk about love. Make someone feel it!",
      blocks: [
        { type: "ask", title: "Round 1 · The three mirrors 🪞", text: "Each mirror shows a different part of you.", groups: [
          { name: "Mirror 1 — your thoughts", items: ["Do I appreciate people or quickly find their faults?", "Can I feel happy when someone else succeeds?", "Do I think kindly about myself too?"] },
          { name: "Mirror 2 — your words", items: ["Do my words make people smile or hurt them?", "Do I encourage people or pull them down?", "Do I say the things I really want my loved ones to hear?"] },
          { name: "Mirror 3 — your actions", items: ["Do I make time for people who matter?", "Do I keep my promises?", "Do I help without expecting something back?"] }
        ] },
        { type: "write", key: "better", title: "If my thoughts, words and actions were a mirror…", label: "One thing I would love to do better", text: "Would you like what you see? Don't judge yourself." },
        { type: "choose", key: "three", multi: true, max: 3, title: "Round 2 · Become someone's reason to smile", text: "For the next 24 hours, choose any three — with a genuine heart, expecting nothing back:", options: [
          "Give someone a compliment they'll remember", "Call someone: “I was thinking about you!”", "Thank someone who has helped you",
          "Help someone without being asked", "Make someone laugh", "Give someone your time and really listen",
          "Say sorry if you owe someone an apology", "Do something kind without telling anyone", "Surprise someone with their favourite treat"
        ] },
        { type: "sentences", key: "karma", title: "Round 3 · Your karma, your choice 💛", text: "Every day we choose what thoughts we feed, what words we speak and what actions we take.", items: [
          "One thought I want to change:", "One thing I want to say more often:", "One kind action I want to make a habit:"
        ] },
        { type: "affirm", title: "Your final promise ❤️", text: "Read this aloud:", lines: [
          "I will not take the people in my life for granted.", "I will make time for the people I love.", "I will speak with kindness and listen with care.",
          "I will respect others without forgetting to respect myself.", "I will take responsibility for my mistakes and learn from them.",
          "I will do good without keeping score.", "I will not wait for others to make life beautiful. I will do my part.",
          "I choose to bring a little more love, kindness and happiness into this world."
        ] },
        SHARE
      ],
      challenge: { title: "Your final 24-hour challenge 🎉", text: "Make today count! At the end of the day ask: What did I do? Who did I make smile? How did it feel?", items: ["Three kind things for others", "One lovely thing for myself", "Make one person smile", "Create one happy memory"], fromKey: "three" }
    }
  },

  // ======================================================================
  purpose: {
    1: {
      title: "Whose life are you living?", icon: "bi-signpost-split-fill", minutes: 15,
      tagline: "My life — my choices.",
      blocks: [
        { type: "columns", key: "expect", title: "Others' expectations vs. what I really want", text: "Don't rush. Be honest. This page is just for you.", left: "What others expect from me", right: "What I really want", rowLabels: true, rows: [
          ["My career"], ["My lifestyle"], ["My relationships"], ["How I spend my time"], ["What success means to me"], ["How I live my life"]
        ] },
        { type: "prompts", key: "ask", title: "Now, ask yourself", items: [
          { label: "How many of my choices are truly mine?" }, { label: "Am I doing things because I want to, or to please others?" },
          { label: "Have I given up any dreams because I was afraid of what people would say?" }, { label: "If nobody judged me, what would I choose differently?" }
        ] }
      ],
      challenge: { text: "Notice one moment today when you do something just to please someone else. Pause and ask: “Am I doing this because I truly want to, or because I feel I have to?” You don't have to change anything yet — just become aware." }
    },
    2: {
      title: "My happiness list", icon: "bi-emoji-smile-fill", minutes: 10,
      tagline: "Discover what makes you happy.",
      blocks: [
        { type: "prompts", key: "list", title: "Answer honestly", items: [
          { label: "Five things I love doing", hint: "What activities make me happy?" },
          { label: "Three things that make me lose track of time", hint: "What do I enjoy so much I forget the clock?" },
          { label: "Three experiences I would love to have" },
          { label: "Places I dream of visiting" },
          { label: "Things I have always wanted to try", hint: "What have I been putting off?" }
        ] },
        { type: "write", key: "life", title: "Now pause", label: "If nobody judged me and money was not an immediate concern, what would I love to do with my life?" },
        { type: "write", key: "oneThing", title: "Choose ONE thing from your list", label: "Today I'll make time for…", placeholder: "Music, dancing, cooking, nature, a friend, something new…" }
      ],
      challenge: { text: "Make time today for the ONE thing you chose — simply because it makes you happy.", fromKey: "oneThing" }
    },
    3: {
      title: "My personal strength map", icon: "bi-trophy-fill", minutes: 10,
      tagline: "What is special about you that you haven't fully discovered yet?",
      blocks: [
        { type: "prompts", key: "map", title: "Don't think too much", text: "Write whatever comes to mind.", items: [
          { label: "What do people appreciate about me?" }, { label: "What am I naturally good at?" }, { label: "What do I enjoy doing?" },
          { label: "What do I love learning?" }, { label: "What would I like to become better at?" },
          { label: "Is there something I've always wanted to try but never given myself a chance?" }
        ] },
        { type: "sentences", key: "develop", title: "Choose ONE strength", text: "One you feel proud of, or would love to develop further.", items: ["One strength I want to develop is…", "I will develop it by…"] }
      ],
      challenge: { text: "Use one of your strengths in a new way today. Good at helping? Help someone. Creative? Create something. A communicator? Connect with someone. Love learning? Learn something new." }
    },
    4: {
      title: "Design your own success", icon: "bi-compass-fill", minutes: 15,
      tagline: "Are you creating the life you want, or chasing the life others admire?",
      blocks: [
        { type: "intro", lines: ["Imagine yourself five years from today.", "You are living a life that makes you happy and proud.", "What does that life look like?"] },
        { type: "table", key: "success", title: "What does success mean to me?", text: "Don't write what others expect. Write what YOU truly want.", rows: [
          "My health", "My family and relationships", "My career or business", "My money and prosperity",
          "My happiness and peace", "My personal growth", "My experiences and adventures", "My contribution to others"
        ] },
        { type: "prompts", key: "ask", title: "Now, ask yourself", items: [
          { label: "Am I working towards the life I really want?" }, { label: "What is missing from my life today?" },
          { label: "Am I giving too much importance to money, status or other people's opinions?" },
          { label: "What would make me feel truly happy and proud five years from now?" }
        ], after: "Your definition of success does not have to look like anyone else's." }
      ],
      challenge: { text: "Choose ONE thing from your answers and take one small step towards it today — a walk, quality time with family, a new skill, a savings plan. Don't just dream about your successful life. Start building it." }
    },
    5: {
      title: "Face your fears", icon: "bi-shield-fill-check", minutes: 10,
      tagline: "Start with the courage you have.",
      blocks: [
        { type: "sentences", key: "fear", title: "Complete these honestly", items: [
          "Something I really want to do is…", "I have not done it because…", "I am afraid that…",
          "The worst realistic thing that could happen is…", "To prepare for it, I can…", "One small step I can take today is…"
        ] },
        { type: "ask", title: "Now ask yourself", groups: [{ items: ["Am I afraid of failing, or of what people will say?", "Am I allowing someone else's opinion to decide my future?", "What would I do if I trusted myself a little more?"] }] }
      ],
      challenge: { text: "Choose one thing you've been postponing because of fear. Take one small, sensible step towards it today. Don't wait until all the fear disappears." }
    },
    6: {
      title: "My life — my direction", icon: "bi-map-fill", minutes: 20,
      tagline: "You have one life. What would you love to make of it?",
      blocks: [
        { type: "prompts", key: "year", title: "One year from today", text: "You look back and feel happy because you've made some wonderful changes.", items: [
          { label: "What do I want to achieve?" }, { label: "What would I love to experience?" }, { label: "What do I want to learn?" },
          { label: "What kind of relationships do I want to build?" }, { label: "How would I like to help others?" },
          { label: "What would make me happy and proud?" }, { label: "What do I need to change to create this life?" }
        ] },
        { type: "table", key: "goals", title: "Choose your three goals", text: "For each, write the goal and three small steps. Keep it simple — start with what matters most.", long: true, rows: [
          "My personal life", "My career or finances", "My happiness and experiences"
        ] },
        { type: "reminders", title: "Five reminders for the life you want to live", items: [
          ["Do what is right.", "Make choices you can respect. Do good without expecting something in return."],
          ["Respect the law of action and consequence.", "Your words, thoughts and actions matter. Choose them wisely."],
          ["Don't let fear control you.", "You can't control everything that happens, but you can choose how you respond."],
          ["Be good to yourself and others.", "Give love, respect and kindness — and give yourself the same."],
          ["Enjoy the journey.", "Don't spend your whole life waiting for tomorrow. Enjoy the little things today."]
        ] }
      ],
      challenge: { text: "Look at your three goals. Choose one small step and complete it today. It doesn't have to be big — what matters is that you begin." }
    },
    7: { title: "Share your experience", icon: "bi-stars", minutes: 5, tagline: "Look back on your seven days.", blocks: [SHARE] }
  },

  // ======================================================================
  life: {
    1: {
      title: "You are the creator of your life", icon: "bi-camera-reels-fill", minutes: 15,
      tagline: "If your life were a film, would you be happy with the story?",
      blocks: [
        { type: "intro", title: "Take the director's seat 🎬", lines: ["Are you creating your life, or just allowing life to happen?", "Am I living the life I truly want — or repeating the same scenes every day?", "Today, you become the director of your own story."] },
        { type: "prompts", key: "scenes", title: "Change the scene", items: [
          { label: "Scene 1 · Your daily routine", hint: "Are you happy with how you spend your days? What would you do differently?" },
          { label: "Scene 2 · The people in your life", hint: "Are you giving time to those who matter — and to yourself?" },
          { label: "Scene 3 · Your thoughts", hint: "Are you encouraging yourself or holding yourself back?" },
          { label: "Scene 4 · Your habits", hint: "Helping you grow, or keeping you in the same place? Which would you change first?" },
          { label: "Scene 5 · Your dreams", hint: "Are you moving towards what you truly want? What have you been postponing, and why?" }
        ] },
        { type: "sentences", key: "next", title: "Now, direct your next scene", items: [
          "One thing I want to change is…", "One thing I want to leave behind is…", "One thing I want to bring into my life is…",
          "One thing I want to make time for is…", "One step I am ready to take is…"
        ] }
      ],
      challenge: { text: "Don't just imagine a new scene — create one. Do the thing you've been putting off, change one habit, have that conversation, or make time for yourself. It doesn't have to be big. It just has to be real." }
    },
    2: {
      title: "Become a thought detective 🔍", icon: "bi-search", minutes: 15,
      tagline: "Are your thoughts telling you the truth, or just telling you a story?",
      blocks: [
        { type: "intro", lines: ["Every day, your mind tells you stories:", "“I am not good enough.” “Nobody understands me.” “I will fail.”", "How many are actually true — and how many are fears, assumptions or stories you've repeated?", "Today, don't believe everything your mind tells you. Investigate it!"] },
        { type: "thoughts", key: "cases", count: 3, title: "Catch, investigate, change the story",
          example: { old: "I am not good enough.", found: "Have I really tried everything? Do I have proof I cannot do it?", fresh: "I have things to learn, but that doesn't mean I am not good enough." } },
        { type: "intro", title: "Your big realisation", lines: ["Your mind can create stories about what happened, what might happen and what people think of you.", "But not every story is true.", "You don't have to fight every thought. You don't have to believe every thought either."] }
      ],
      challenge: { text: "For the next 24 hours, catch your thoughts. Every time a negative one appears, ask: “Is this a fact, a fear or just an assumption?”" }
    },
    3: {
      title: "Your beliefs shape your life", icon: "bi-lightbulb-fill", minutes: 10,
      tagline: "What if some of the things you believe about yourself are not true?",
      blocks: [
        { type: "sentences", key: "beliefs", title: "Discover your beliefs", text: "Complete these honestly:", items: [
          "I believe I cannot…", "I believe I am not good at…", "I believe people always…", "I believe money…", "I believe success…"
        ] },
        { type: "prompts", key: "one", title: "Choose one belief that may be holding you back", items: [
          { label: "The belief" }, { label: "Where did it come from?" }, { label: "Is it always true?" }, { label: "What makes me believe it?" },
          { label: "What could I believe instead that would help me move forward?", hint: "e.g. “I may not know how to do it yet, but I can learn.”" }
        ] }
      ],
      challenge: { text: "Today, notice when an old belief stops you from trying something. Pause and ask: “What if this belief is not true? What else is possible?”" }
    },
    4: {
      title: "The belief breaker challenge", icon: "bi-hammer", minutes: 20,
      tagline: "What are your feelings trying to tell you?",
      blocks: [
        { type: "situations", key: "moments", count: 3, title: "Understand your feelings", text: "Think of three moments when you felt a strong emotion.", fields: ["What happened?", "How did I feel?", "How did I respond?"] },
        { type: "ask", title: "Now ask yourself", groups: [{ items: ["What made me feel this way?", "What was I expecting?", "Did I react without thinking, or choose how to respond?", "What could I do differently next time?"] }], after: "No right or wrong answers. You're here to understand yourself, not judge yourself." },
        { type: "sentences", key: "uncover", title: "Challenge 1 · Uncover your beliefs", text: "First thing that comes to mind — don't overthink!", items: [
          "Something I think I will never be able to do is…", "Something I feel I am not good enough at is…", "When it comes to money, I believe…",
          "When it comes to success, I believe…", "When it comes to people, I believe…", "One thing I secretly doubt about myself is…"
        ] },
        { type: "flip", key: "flip", title: "Challenge 2 · Turn your belief upside down!", examples: [
          ["I am not capable.", "I can learn and become capable."], ["I am not lucky.", "I can create opportunities through my choices and actions."],
          ["Money is difficult to earn.", "I can learn new ways to earn, manage and grow money."], ["I will never succeed.", "I can take small steps towards success."],
          ["People cannot be trusted.", "I can learn to recognise who deserves my trust."]
        ] },
        { type: "write", key: "prove", title: "Challenge 3 · Prove it to yourself!", label: "One action that challenges my old belief", text: "A new belief becomes real when you act on it." }
      ],
      challenge: { text: "Whenever an old belief tells you that you can't do something, ask: “Is this really true, or just what I've always believed?” Then take one small action to discover what's possible.", fromKey: "prove" }
    },
    5: {
      title: "Your energy. Your karma. Your life.", icon: "bi-brightness-high-fill", minutes: 15,
      tagline: "What kind of energy are you carrying within you every day?",
      blocks: [
        { type: "energy", key: "energy", title: "Check your inner energy", text: "Close your eyes, breathe slowly, look within. Tap what has been taking up space in your mind lately.",
          more: ["Peace", "Happiness", "Love", "Gratitude", "Confidence", "Kindness", "Trust"],
          less: ["Anger", "Fear", "Jealousy", "Resentment", "Self-doubt", "Negative thinking", "Worry"] },
        { type: "sentences", key: "within", title: "What am I creating within me?", items: [
          "The thoughts I repeat most often are…", "The feelings I carry most often are…", "One thing I need to stop holding on to is…",
          "One thing I need to forgive myself for is…", "One thing I am truly grateful for is…", "The energy I want to carry every day is…"
        ], after: "If I keep thinking and feeling this way, what kind of person am I becoming?" },
        { type: "choose", key: "qualities", multi: true, max: 5, title: "Create your energy promise", text: "Choose five qualities to bring into your daily life:", options: [
          "Peace", "Love", "Gratitude", "Confidence", "Happiness", "Kindness", "Courage", "Trust", "Forgiveness", "Positivity"
        ], promise: "From today, I choose to fill my mind and heart with more" }
      ],
      challenge: { title: "Protect your inner peace", text: "Whenever you feel disturbed today, pause, breathe and bring your attention back to yourself.", items: [
        "Notice what I allow into my mind", "Don't feed anger, jealousy or resentment", "A few moments of silence, prayer or meditation",
        "Think of three things I'm grateful for", "Do something that brings genuine happiness"
      ] }
    },
    6: {
      title: "The life I would love to live", icon: "bi-house-heart-fill", minutes: 15,
      tagline: "What if the next chapter could be even better than the last?",
      blocks: [
        { type: "ask", title: "Wake up one year from today", text: "You feel happy with the way your life is going. Picture your day:", groups: [{ items: [
          "How do you feel when you wake up?", "What do you enjoy doing?", "Who do you spend time with?",
          "What are you doing that makes you proud?", "What new experience have you enjoyed?", "What have you finally made time for?"
        ] }] },
        { type: "sentences", key: "life", title: "Design your happier life", text: "There's no perfect answer. This is your life — dream a little!", items: [
          "A life where I feel more…", "A life where I enjoy more…", "A life where I spend more time…",
          "A life where I am proud of…", "A life where I have let go of…", "A life where I have made time for…"
        ] },
        { type: "sentences", key: "real", title: "Now, make it real!", text: "Three little things you can start doing:", items: [
          "One thing for my health and happiness:", "One thing for my personal growth:", "One thing for the people or things I love:"
        ] },
        { type: "affirm", title: "My promise to myself ❤️", lines: [
          "I will take care of myself.", "I will think positively and believe in my abilities.", "I will speak with kindness and act with love.",
          "I will learn from life and keep growing.", "I will make time for happiness, family, friends and the things I enjoy.",
          "I will appreciate what I have instead of always chasing what I don't.", "I will not forget to live while making a living.",
          "I have one life. I choose to live it with love, happiness, gratitude and purpose."
        ] }
      ],
      challenge: { text: "Do one thing today that your future self will thank you for — a new habit, a walk, a sunrise, a favourite meal, a call to someone you love. Don't overthink it." }
    },
    7: {
      title: "My treasure chest of gratitude", icon: "bi-box2-heart-fill", minutes: 20,
      tagline: "Look how much you have to be thankful for ❤️",
      blocks: [
        { type: "checklist", key: "hunt", title: "Your little gratitude hunt", text: "Walk around your home, garden or outside. Find each one — take a picture, or simply pause and enjoy it.", items: [
          "Something that makes you smile", "Something that makes your life easier", "Something beautiful in nature",
          "Something that reminds you of someone you love", "Something you use every day but rarely appreciate"
        ] },
        { type: "write", key: "without", title: "Choose the one that means the most", label: "How would my life be different without it?" },
        { type: "chest", key: "chest", title: "Fill your treasure chest", text: "Instead of gold and diamonds, fill it with the things that make your life precious.", items: [
          ["A person I am grateful for", "Someone who has made my life better"], ["A moment I will always remember", "A memory that makes me smile"],
          ["Something about myself I'm grateful for", "Something I love or appreciate about me"], ["A simple joy in my everyday life", "Something small that makes me happy"],
          ["Something nature gives me", "Something that makes me feel alive"], ["Something I often take for granted", "Something I'd miss if it were gone"],
          ["Something I'm grateful for today", "One thing that makes today special"]
        ] },
        SHARE
      ],
      challenge: { title: "Your little gratitude mission", text: "Before you sleep, name three things that made you smile today.", items: [
        "Thank someone who made a difference in my life", "Enjoy something I usually take for granted", "Notice one beautiful thing I'd normally overlook"
      ] }
    }
  }
};
