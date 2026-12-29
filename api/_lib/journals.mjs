// ===================== The four 7-Day Journeys =====================
// Generated from the ASTITVA 7-Day Journals (Self, Relationships, Purpose, Living) —
// one journey per life area. Wording is the journals' own.
//
// Every day follows the same flow in the module player:
//   Watch (video) -> Reflect -> Practise (+ What did I notice?) -> Activities
//   -> Today's Action -> Affirm -> Evening Reflection   (+ Weekly Review on Day 7)
//
// VIDEOS: add links in admin.html -> Videos (saved in Firestore, see js/videos.js).
// The `video: ""` here is only a fallback for a day with no saved link; if both are
// empty the day starts with its idea instead of a video.
//
// `tool` overrides the on-screen practice tool: timer, journal, three (The Three
// Questions), rating (1-10 sliders) or life (a real-world practice, no timer).

// Only sent to people who paid (journey.content in member.mjs). Never put this text in js/, which anyone can read.
export const JOURNALS = [
  {
    "slug": "know-yourself",
    "area": "self",
    "title": "Know Yourself",
    "outcome": "Understand yourself more clearly.",
    "before": [
      "This journal is a guided experience. There are no right answers — only honest ones. Each day takes 15–20 minutes. Find a quiet space. Write without editing yourself.",
      "The only rule: Write what is actually true. Honest reflection creates real change. Comfortable reflection creates the illusion of it.",
      "At the end of Day 7 you will have a clearer picture of who you are, what matters to you, and one commitment to carry forward."
    ],
    "quote": "",
    "review": {
      "intro": "Instead of reviewing tasks, review patterns.",
      "items": [
        {
          "title": "The Most Important Realisation",
          "q": "What did this week show me about myself that I hadn't seen clearly before?"
        },
        {
          "title": "What Has Shifted",
          "q": "Which old belief or pattern has lost some of its power?"
        },
        {
          "title": "What I Am Keeping",
          "q": "What new way of thinking am I choosing to carry forward?"
        },
        {
          "title": "My Commitment",
          "q": "Complete: \"From this day forward, I choose to...\""
        }
      ]
    },
    "days": [
      {
        "day": 1,
        "theme": "Meet Yourself",
        "question": "Who am I beneath my roles, expectations, and labels?",
        "idea": "Most of us have never truly met ourselves. Today is that introduction.",
        "reflect": [
          "Which identity did I show up as most today? (leader, victim, student, people-pleaser, creator, parent, employee)",
          "Was this my authentic self?",
          "Who do I choose to be instead?",
          "What feels most true about me right now?"
        ],
        "practice": "Sacred Silence — 10 minutes of quiet with no phone, no input. Simply sit with yourself.",
        "action": "Write five sentences beginning with: \"The most true thing about me right now is...\"",
        "evening": "Who did I discover today that I hadn't acknowledged before?",
        "video": ""
      },
      {
        "day": 2,
        "theme": "Your Inner Voice",
        "question": "Whose voice am I actually listening to?",
        "idea": "We carry other people's words inside us as if they were our own. Today we begin to separate them.",
        "reflect": [
          "List every \"should\" you are holding right now:",
          "Where did each one come from?",
          "Which \"shoulds\" are genuinely mine?",
          "When I am most myself, what am I doing?"
        ],
        "practice": "Contemplative Walking — walk for 20 minutes with one question: \"Whose voice is this?\"",
        "action": "Identify 3 \"shoulds\" you carry that belong to someone else. Write whose voice they are.",
        "evening": "What did I hear today that was genuinely mine — and not borrowed?",
        "video": ""
      },
      {
        "day": 3,
        "theme": "Your Patterns",
        "question": "What keeps repeating in my life — and why?",
        "idea": "Patterns reveal identity. What we repeatedly think, feel, and do shows us what we believe about ourselves.",
        "reflect": [
          "What situation or feeling kept recurring today?",
          "How did I respond — and has that response appeared before?",
          "What does this pattern tell me about what I believe about myself?",
          "What would I do differently if I fully trusted myself?"
        ],
        "practice": "Body Scan — sit quietly and move your attention slowly through your body. Notice where you hold tension.",
        "action": "Write down one recurring pattern. Trace it back to its origin. Name it. Then write what you choose instead.",
        "evening": "What pattern did I notice today that I've been unconsciously repeating?",
        "video": "",
        "tool": {
          "kind": "timer",
          "minutes": 10
        }
      },
      {
        "day": 4,
        "theme": "What Matters",
        "question": "What do I genuinely value — and am I living it?",
        "idea": "Values are not what we say we care about. They are revealed by where we spend our time, energy, and attention.",
        "reflect": [
          "When I feel most alive and purposeful, what is present?",
          "When I feel most drained or empty, what is absent?",
          "What would I stand for even if no one was watching?",
          "List your top 3 values:"
        ],
        "practice": "Values Exercise — write 10 things that genuinely matter to you. Then circle the three that matter most.",
        "action": "For each of your 3 values, write one way you honoured it today — and one way you didn't.",
        "evening": "What truth about what matters to me became clearer today?",
        "video": ""
      },
      {
        "day": 5,
        "theme": "Self-Trust",
        "question": "Do I trust myself — and if not, why?",
        "idea": "Self-trust is not confidence. It is built through keeping small, honest promises to yourself.",
        "reflect": [
          "In which areas of my life do I act with confidence?",
          "Where have I broken promises to myself?",
          "What am I afraid to trust myself with?",
          "What would keeping one small promise to myself create over 30 days?"
        ],
        "practice": "Morning Intention — before the day begins, write one clear, honest intention for today.",
        "action": "Make one small, specific promise to yourself today. Keep it. Write what it felt like to honour it.",
        "evening": "What did today teach me about my relationship with my own word?",
        "video": ""
      },
      {
        "day": 6,
        "theme": "Who You're Becoming",
        "question": "Who am I in the process of becoming?",
        "idea": "Identity is not fixed. Every choice either reinforces the old version of you or builds the new one.",
        "reflect": [
          "Describe the person you are becoming in as much detail as possible:",
          "How does this person think differently from who you are today?",
          "What did I do today that my future self would be proud of?",
          "What one belief would I need to change to become this person?"
        ],
        "practice": "Visualisation — close your eyes and see your future self clearly. Notice how they stand, speak, and move through the world.",
        "action": "Write 5 sentences describing your future self in the present tense, as if you are already that person.",
        "evening": "What single quality am I most committed to developing?",
        "video": ""
      },
      {
        "day": 7,
        "theme": "Your Alignment",
        "question": "Am I living in alignment with who I truly am?",
        "idea": "Alignment is when what you believe, what you value, what you say, and what you do all point in the same direction.",
        "reflect": [
          "What is the most important thing I learned about myself this week?",
          "Which old belief has lost some of its power?",
          "Where was I most aligned this week?",
          "What one change would create the most alignment in my life right now?"
        ],
        "practice": "Gratitude + The Three Questions — Who am I? Who is mine? What do I need to do?",
        "action": "Write your personal \"This is how I want to live\" statement. Read it every morning this week.",
        "evening": "Who am I choosing to be from this day forward?",
        "video": "",
        "tool": {
          "kind": "three"
        }
      }
    ]
  },
  {
    "slug": "build-better-relationships",
    "area": "relationships",
    "title": "Build Better Relationships",
    "outcome": "Communicate more clearly. Understand your patterns. Create healthier connections.",
    "before": [
      "Relationship journeys are different. They require you to actually connect with another person — not only reflect alone. Each day, at least one action involves a real interaction."
    ],
    "quote": "\"Every relationship reflects the relationship you have with yourself.\" — ASTITVA",
    "review": {
      "intro": "",
      "items": [
        {
          "title": "My Relationship Pattern",
          "q": "What pattern showed up most clearly this week?"
        },
        {
          "title": "What Changed",
          "q": "What am I communicating or doing differently?"
        },
        {
          "title": "My Commitment",
          "q": "Complete: \"In my relationships, I now choose to...\""
        }
      ]
    },
    "days": [
      {
        "day": 1,
        "theme": "How You Connect",
        "question": "What patterns do I bring to every relationship?",
        "idea": "Before we can build better relationships, we need to understand how we currently show up.",
        "reflect": [
          "In relationships, I tend to...",
          "When I feel hurt, I usually...",
          "When conflict appears, I...",
          "The pattern I bring to every relationship is..."
        ],
        "practice": "Relationship Journal — write honestly about your three most significant relationships. What do they have in common?",
        "action": "Identify your one most consistent relationship pattern. Name it honestly. Write where it came from.",
        "evening": "What did I discover about how I typically show up in relationships?",
        "video": ""
      },
      {
        "day": 2,
        "theme": "Listen Differently",
        "question": "Am I listening to understand — or to reply?",
        "idea": "Most people listen while preparing their next point. Deep listening is a completely different experience.",
        "reflect": [
          "Describe one conversation today. Was I genuinely present or already forming my reply?",
          "What did I actually hear beyond the words?",
          "What went unsaid that I could sense?",
          "What question have I never asked that I genuinely want to know the answer to?"
        ],
        "practice": "Deep Listening — have one conversation today where you speak less than 30% of the time.",
        "action": "Have one conversation today where you speak less than 30% of the time. Listen with your full attention.",
        "evening": "What did I hear today when I truly listened?",
        "video": "",
        "tool": {
          "kind": "life"
        }
      },
      {
        "day": 3,
        "theme": "Say What You Mean",
        "question": "Am I saying what I actually think, feel, and need?",
        "idea": "Most relationship pain comes not from what people say — but from what they never say.",
        "reflect": [
          "What did I want to say today but didn't?",
          "Why didn't I say it?",
          "What do I imagine would happen if I did?",
          "Write what you would say if you weren't afraid of the response:"
        ],
        "practice": "Assertive Communication — practise saying one honest thing clearly and kindly today.",
        "action": "Say one true thing to one person today that you've been holding back.",
        "evening": "What happened when I said what I actually meant?",
        "video": "",
        "tool": {
          "kind": "life"
        }
      },
      {
        "day": 4,
        "theme": "Healthy Boundaries",
        "question": "Where am I saying yes when I mean no?",
        "idea": "Boundaries are not walls. They are the honest expression of what you need to show up fully in a relationship.",
        "reflect": [
          "Where am I regularly overextending myself?",
          "Where do I say yes while feeling resentment?",
          "When I try to set a boundary, I feel: (guilt / fear of rejection / responsible for others)",
          "What is one clear boundary I need to communicate?"
        ],
        "practice": "Boundary Reflection — write the boundary you most need. Write how you will say it. Write what you expect to feel.",
        "action": "Say no to one request today without over-explaining or apologising.",
        "evening": "What changed when I honoured my own boundary?",
        "video": ""
      },
      {
        "day": 5,
        "theme": "Conflict",
        "question": "How do I respond when relationships become difficult?",
        "idea": "Conflict is not the enemy of connection. Unexamined reactions are.",
        "reflect": [
          "Describe how you typically behave in conflict:",
          "What emotion appears first?",
          "In conflict, the story I always tell myself is...",
          "What would the other person's honest version of the same story be?"
        ],
        "practice": "Pause Practice — in the next difficult moment, pause for one full breath before speaking.",
        "action": "In the next difficult moment today, pause for one full breath before speaking. Write what happened.",
        "evening": "What did I learn about myself in conflict today?",
        "video": "",
        "tool": {
          "kind": "life"
        }
      },
      {
        "day": 6,
        "theme": "Trust and Repair",
        "question": "How is trust built — and how do I rebuild it when it breaks?",
        "idea": "Trust is built in small moments. It is rebuilt in brave ones.",
        "reflect": [
          "In which relationship do you feel most trusted — and what built that trust?",
          "Describe a relationship where trust has been damaged. What broke it?",
          "What is your honest part in that?",
          "What would rebuilding it require?"
        ],
        "practice": "Repair Action — take one small, specific action to strengthen trust in one important relationship.",
        "action": "Take one small, concrete action today to strengthen trust in one important relationship.",
        "evening": "What did I do today that either built or eroded trust?",
        "video": "",
        "tool": {
          "kind": "life"
        }
      },
      {
        "day": 7,
        "theme": "The Relationship You Want",
        "question": "What do I want my relationships to feel like?",
        "idea": "You cannot build what you haven't first imagined and declared.",
        "reflect": [
          "Describe what your relationships look and feel like when they are at their best:",
          "What is consistently present in your closest relationships?",
          "What is consistently absent that you most need?",
          "Complete: \"I am someone who shows up in relationships by...\""
        ],
        "practice": "Relationship Gratitude — write what you genuinely appreciate about your most important relationships.",
        "action": "Write your relationship standards. Read them. Let them guide how you show up from today.",
        "evening": "Who am I choosing to be in my relationships from this day forward?",
        "video": ""
      }
    ]
  },
  {
    "slug": "find-your-purpose",
    "area": "purpose",
    "title": "Find Your Purpose",
    "outcome": "Get clearer about what matters. Make more confident choices. Move forward.",
    "before": [
      "Purpose is not something you find. It is something you choose to live every day. This journey is not about having all the answers — it is about developing the clarity to take one meaningful step."
    ],
    "quote": "\"Purpose is not a destination — it is expressed through your daily choices.\" — ASTITVA",
    "review": {
      "intro": "",
      "items": [
        {
          "title": "My Purpose Direction",
          "q": "What direction became clearest this week?"
        },
        {
          "title": "My Biggest Fear Released",
          "q": "What fear lost some of its power?"
        },
        {
          "title": "My 30-Day Commitment",
          "q": "Write your 3 priorities for the next 30 days:"
        }
      ]
    },
    "days": [
      {
        "day": 1,
        "theme": "What Matters",
        "question": "What gives my life meaning and energy?",
        "idea": "Purpose is not found in grand declarations. It is found in the moments when you feel most alive.",
        "reflect": [
          "List the moments in your life when you have felt most alive, most engaged, most yourself:",
          "What was present in each of those moments?",
          "What activity makes you lose track of time?",
          "What would you do even if no one paid you?"
        ],
        "practice": "Contemplative Walking — walk for 20 minutes with the question: \"When do I feel most alive?\"",
        "action": "List 10 moments when you felt most alive. Find the pattern. Write one sentence about what it points toward.",
        "evening": "What became clearer today about what genuinely matters to me?",
        "video": ""
      },
      {
        "day": 2,
        "theme": "Your Values",
        "question": "What principles do I actually want my life to reflect?",
        "idea": "Values are not what we say we believe. They are revealed by what we protect, sacrifice for, and cannot compromise.",
        "reflect": [
          "What have you consistently protected, even at personal cost?",
          "What have you consistently sacrificed for?",
          "What would you stand for even if no one agreed with you?",
          "List your top 5 values:"
        ],
        "practice": "Values Exercise — write 10 things that genuinely matter to you. Then circle the three that matter most.",
        "action": "Choose your 5 core values. For each one, write one way your life currently reflects it — and one way it doesn't.",
        "evening": "Which of my values am I currently living — and which am I quietly compromising?",
        "video": ""
      },
      {
        "day": 3,
        "theme": "Your Strengths",
        "question": "What am I genuinely capable of that I've been undervaluing?",
        "idea": "Purpose is often found at the intersection of what you do naturally well and what the world genuinely needs.",
        "reflect": [
          "What do people consistently come to you for?",
          "What do you do that others find difficult but you find natural?",
          "What have you been thanked for most often in your life?",
          "What would you be doing if you fully trusted your strengths?"
        ],
        "practice": "Strengths Reflection — ask one person who knows you well: \"What do you see in me that I might be missing?\"",
        "action": "Identify 5 genuine strengths. For each one, write one way they could serve something beyond yourself.",
        "evening": "What strength did I recognise today that I had been taking for granted?",
        "video": "",
        "tool": {
          "kind": "life"
        }
      },
      {
        "day": 4,
        "theme": "What's Holding You Back",
        "question": "What fear or belief is between me and the life I want?",
        "idea": "Purpose doesn't disappear. It waits — behind the fear we haven't yet named.",
        "reflect": [
          "What do you most want to do — and what is stopping you?",
          "Complete: \"I would pursue this if only...\"",
          "What is the real fear beneath that?",
          "What does staying stuck cost you?"
        ],
        "practice": "Decision Journal — write the fear. Then write what life would look like without it.",
        "action": "Name one fear that has been influencing a major life decision. Write what life would look like without it.",
        "evening": "What became clear when I honestly named what has been holding me back?",
        "video": ""
      },
      {
        "day": 5,
        "theme": "Your Direction",
        "question": "Where do I actually want to go?",
        "idea": "Many people know what they don't want. Far fewer have allowed themselves to clearly imagine what they do.",
        "reflect": [
          "Describe your ideal life one year from now in as much detail as possible:",
          "What are you doing?",
          "Who are you with?",
          "How do you feel at the end of a typical day?",
          "What is the most significant difference between this vision and your current life?"
        ],
        "practice": "Visualisation — close your eyes and see your ideal life one year from today. Notice every detail.",
        "action": "Write your ideal life one year from today in the present tense, as if you are already living it.",
        "evening": "What did it feel like to allow myself to imagine what I actually want?",
        "video": ""
      },
      {
        "day": 6,
        "theme": "Make the Choice",
        "question": "What decision have I been postponing that my life is waiting for?",
        "idea": "Clarity without decision is just comfortable thinking. At some point, purpose requires a choice.",
        "reflect": [
          "What decision have you been overthinking or avoiding?",
          "Write every option clearly:",
          "Which options are driven by fear? Cross them out. What remains?",
          "What would you decide if you knew you couldn't fail?"
        ],
        "practice": "Decision Commitment — write the decision. Write the first action it requires. Take that action within 24 hours.",
        "action": "Make one decision you've been postponing. Write it down. Take the first step within 24 hours.",
        "evening": "What did it feel like to decide instead of deliberate?",
        "video": ""
      },
      {
        "day": 7,
        "theme": "Your Next Chapter",
        "question": "What am I committed to building from this day forward?",
        "idea": "Purpose is not a single destination. It is a direction — lived through daily choices.",
        "reflect": [
          "What is the most important thing this week revealed about your purpose?",
          "What do you now know that you were unclear about before?",
          "Choose 3 priorities for the next 30 days that reflect your purpose:",
          "Complete: \"I am here to...\""
        ],
        "practice": "The Three Questions — Who am I? Who is mine? What do I need to do?",
        "action": "Write your purpose statement and your 3 priorities for the next 30 days.",
        "evening": "What direction am I committing to from today?",
        "video": "",
        "tool": {
          "kind": "three"
        }
      }
    ]
  },
  {
    "slug": "live-better-daily",
    "area": "life",
    "title": "Live Better, Daily",
    "outcome": "Create a calmer, healthier, more intentional way of living.",
    "before": [
      "Life is not only built for the future. It is meant to be experienced right now. This journey focuses on how you actually live — your habits, your energy, your environment, and your daily rhythm."
    ],
    "quote": "\"You don't create your life with your big decisions. You create it with your daily habits.\" — ASTITVA",
    "review": {
      "intro": "",
      "items": [
        {
          "title": "The Habit I'm Changing",
          "q": "Which habit made the biggest difference this week?"
        },
        {
          "title": "My Energy Discovery",
          "q": "What most affects how I feel each day?"
        },
        {
          "title": "My Ideal Rhythm",
          "q": "Describe your ideal daily and weekly rhythm:"
        }
      ]
    },
    "days": [
      {
        "day": 1,
        "theme": "Your Current Life",
        "question": "How am I actually living — and is it the life I want?",
        "idea": "Honest assessment is the beginning of change. Today we look at your life as it actually is.",
        "reflect": [
          "List everything that gave you energy this week:",
          "List everything that drained your energy this week:",
          "What is taking the most from you right now?",
          "What is giving you the most?"
        ],
        "practice": "Lifestyle Assessment — rate your current satisfaction (1–10) in: health, rest, habits, environment, joy, relationships, purpose.",
        "action": "Write an honest assessment of your life as it is today — not as you hope it will be.",
        "evening": "What truth about my current life am I most ready to act on?",
        "video": "",
        "tool": {
          "kind": "rating",
          "items": [
            "Health",
            "Rest",
            "Habits",
            "Environment",
            "Joy",
            "Relationships",
            "Purpose"
          ]
        }
      },
      {
        "day": 2,
        "theme": "Slow Down",
        "question": "What would my life feel like if I stopped rushing through it?",
        "idea": "Most people live at a speed that makes life blur past. Today we practise something different.",
        "reflect": [
          "Where in my life am I always in a hurry?",
          "What am I rushing toward — and what am I rushing away from?",
          "What do I miss when I move this fast?",
          "Describe one moment today when you were fully present:"
        ],
        "practice": "Contemplative Walk — walk for 20 minutes without your phone. Notice five things you would normally miss.",
        "action": "Build one intentional pause into your day. Stop everything. Notice where you are and how you feel.",
        "evening": "What did slowing down reveal?",
        "video": ""
      },
      {
        "day": 3,
        "theme": "Your Habits",
        "question": "What am I doing every day that is quietly building or destroying my life?",
        "idea": "You don't create your life with your big decisions. You create it with your daily habits.",
        "reflect": [
          "What are your first 5 actions every morning?",
          "What do you do when you feel stressed?",
          "What do you reach for when you're bored?",
          "Which habits are moving you toward the life you want — and which are moving you away?"
        ],
        "practice": "Habit Audit — list your 10 most consistent daily habits. Mark each: helping ✓ or hurting ✗",
        "action": "Choose one habit to change this week. Write exactly what you will replace it with.",
        "evening": "What did I notice today about the relationship between my habits and my quality of life?",
        "video": ""
      },
      {
        "day": 4,
        "theme": "Your Energy",
        "question": "What is affecting how I feel every day — and what can I change?",
        "idea": "Energy is not just physical. It is the combined result of how you sleep, move, eat, think, and connect.",
        "reflect": [
          "How did my body feel when I woke up today?",
          "What drained my mental and emotional energy most today?",
          "What restored it?",
          "What one change to my physical routine would create the most improvement?"
        ],
        "practice": "Body Scan — sit quietly for 10 minutes and notice every part of your body. Write what you find.",
        "action": "Remove or reduce one unnecessary energy drain from your life today.",
        "evening": "What relationship between my choices and my energy did I notice?",
        "video": ""
      },
      {
        "day": 5,
        "theme": "Your Environment",
        "question": "What is my environment doing to how I think, feel, and live?",
        "idea": "Your environment is always talking to you. The question is — what is it saying?",
        "reflect": [
          "Describe your home or main living space honestly:",
          "How does it make you feel when you walk in?",
          "What does your phone home screen say about your priorities?",
          "What in your environment is consistently working against you?"
        ],
        "practice": "Environment Reset — improve one part of your physical space today. One drawer, one corner, one surface.",
        "action": "Improve one part of your physical or digital environment today.",
        "evening": "What did I notice about the relationship between my environment and my state of mind?",
        "video": "",
        "tool": {
          "kind": "life"
        }
      },
      {
        "day": 6,
        "theme": "Enjoy Your Life",
        "question": "Am I actually enjoying the life I am working so hard to maintain?",
        "idea": "Life is not only built for the future. It is meant to be experienced right now.",
        "reflect": [
          "What activities make you lose track of time?",
          "What have you been meaning to do for months that you keep postponing?",
          "When did you last laugh deeply?",
          "What are you withholding from yourself that you freely give to others?"
        ],
        "practice": "Joy Practice — do one thing today purely because it brings you joy. No productivity attached.",
        "action": "Do one thing today purely for the enjoyment of it — with no outcome or productivity attached.",
        "evening": "What did it feel like to enjoy something without justifying it?",
        "video": "",
        "tool": {
          "kind": "life"
        }
      },
      {
        "day": 7,
        "theme": "Your Way of Living",
        "question": "What does a life that feels genuinely right look like for me?",
        "idea": "The goal is not a perfect life. It is a life that is consciously, honestly, meaningfully yours.",
        "reflect": [
          "What has this week shown you about how you want to live?",
          "Describe your ideal week — not ideal productivity, but ideal wellbeing:",
          "What would be present every single day?",
          "Complete: \"I choose to live with...\""
        ],
        "practice": "The Three Questions — Who am I? Who is mine? What do I need to do?",
        "action": "Design your ideal daily rhythm. Commit to three elements of it starting tomorrow.",
        "evening": "What kind of life am I choosing to build from today?",
        "video": "",
        "tool": {
          "kind": "three"
        }
      }
    ]
  }
];
