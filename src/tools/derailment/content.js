// Pre-written content matrix. No runtime AI. Each archetype: name, bands (low/moderate/high), causes, risks, 30-60-90 plan, script.
// status: "reviewed" once Kumar approves the voice. Others are stubs until drafted.
export const CONTENT = {
  spineless_protector: {
    name: "The Spineless Protector",
    status: "draft_for_review",
    bands: {
      low: {
        headline: "Your team can count on you to speak up for them.",
        pattern: "Your answers show you push back when your team is treated unfairly, even when it is uncomfortable. Keep doing it, and make sure your team can see you doing it, because protection they never witness does not build trust.",
      },
      moderate: {
        headline: "You protect your team in some rooms and go quiet in others.",
        pattern: "You defend your people when the risk is low, but when a senior voice pushes, you tend to soften or drop the issue. Your team may not see the difference between a fight you chose not to have and a fight you lost, so to them both look like silence.",
      },
      high: {
        headline: "Your team likely believes nobody speaks for them upstairs.",
        pattern: "Your answers point to a steady habit of absorbing pressure from above and passing it down, instead of pushing back on it. The effect is gradual: people stop bringing you problems, because they expect you will not carry them anywhere.",
      },
    },
    causes: [
      "A strong wish to be seen as cooperative by senior leaders.",
      "Fear that one disagreement will cost you the relationship or your next promotion.",
      "Never having practised a respectful no, so every refusal feels like confrontation.",
    ],
    risks: [
      "Your best people leave first, because they have the most options.",
      "Unrealistic commitments pile up, and your team pays for them in overtime.",
      "Your own credibility with senior leaders drops, since a manager who never pushes back is not consulted.",
    ],
    plan: {
      d30: ["Pick one recurring request from above that your team cannot sustain, and write down the real cost in hours.", "Ask two team members privately: where would you like me to speak up for you?"],
      d60: ["Take that cost to your boss as a trade-off, not a complaint: we can do A or B by this date, not both.", "Name one decision this month where you protected the team, out loud, in your next team meeting."],
      d90: ["Agree a standing rule with your boss on how new deadlines are negotiated.", "Re-run this diagnostic and compare the high-risk answers."],
    },
    script: "I want to get this right for the business. With the team we have, we can deliver X by the 15th or Y by the 30th, not both. Which matters more to you?",
  },

  credit_vampire: {
    name: "The Credit Vampire",
    status: "draft_for_review",
    bands: {
      low: {
        headline: "You make your team visible and it shows.",
        pattern: "Your answers suggest you name contributors, share the stage and tell leadership who did the work. That habit builds loyalty and a bench of people ready to step up.",
      },
      moderate: {
        headline: "Credit slips your way more often than you may realise.",
        pattern: "You usually name people, but under pressure or in front of senior leaders the language drifts from we to I. Small as each instance is, your team notices the pattern before you do.",
      },
      high: {
        headline: "Your team likely feels their work disappears into your name.",
        pattern: "Your answers show a regular habit of presenting team output as your own or leaving contributors unnamed. People tend to respond by doing the minimum, or by leaving for a manager who will put their name on the work.",
      },
    },
    causes: [
      "Pressure to look indispensable in a competitive review cycle.",
      "A belief that leading the work and doing the work are the same thing.",
      "Feeling threatened when a direct report gains visibility.",
    ],
    risks: [
      "Strong performers stop sharing ideas with you.",
      "Senior leaders eventually hear the real story from your team.",
      "You become the single point of failure for every success, which limits how far you can be promoted.",
    ],
    plan: {
      d30: ["For every update upward this month, name at least one person and what exactly they did.", "Ask each direct report which of their contributions has not been recognised."],
      d60: ["Hand one visible presentation to a team member and coach them through it.", "Send a short note to your boss crediting someone by name, with a specific result."],
      d90: ["Ask your team in a pulse survey: do you feel your work is recognised? Compare with day 0.", "Retake this diagnostic."],
    },
    script: "Before I present this, I want leadership to hear it from the person who built it. Priya led this work, so I would like her to walk you through the results.",
  },

  comfort_fossil: {
    name: "The Comfort Fossil",
    status: "draft_for_review",
    bands: {
      low: { headline: "You test new ideas before you dismiss them.", pattern: "Your answers show you are open to change and willing to try things that may not work the first time. Keep making your reasoning visible, so your team learns to experiment too." },
      moderate: { headline: "You welcome change in principle and slow it down in practice.", pattern: "You support new ideas when the risk is small, but when a change could disturb numbers or routines you ask for more proof than you ever asked of the current way. Your team reads that as a signal about what is really safe to propose." },
      high: { headline: "Your team has probably stopped bringing you new ideas.", pattern: "Your answers point to a steady preference for the proven way, even when evidence is building against it. Over time people stop proposing improvements, and the best of them take their ideas somewhere else." },
    },
    causes: [
      "Success under the old way, which makes it feel like the right way.",
      "Responsibility for numbers that a failed experiment could dent.",
      "Too little time or support to learn new approaches properly.",
    ],
    risks: [
      "Your team's skills age while the market moves.",
      "Your best innovators leave or go quiet.",
      "A change forced on you later arrives faster, and with less preparation, than one you led.",
    ],
    plan: {
      d30: ["List three things your team does only because it has always been done that way.", "Ask each direct report for one process they would change if they could."],
      d60: ["Run one small, time-boxed experiment with a clear measure and an agreed end date.", "Say out loud that a failed experiment will not count against anyone's numbers."],
      d90: ["Review the results with the team and decide what to adopt, drop or repeat.", "Retake this diagnostic and compare."],
    },
    script: "I am not sure this will work, and that is exactly why I want to try it small. Two weeks, one team, and we agree up front what result would make us keep it.",
  },

  blame_deflector: {
    name: "The Blame Deflector",
    status: "draft_for_review",
    bands: {
      low: { headline: "You look at your own part first, and your team sees it.", pattern: "Your answers show you examine your own decisions after a setback before pointing elsewhere. That habit makes it safe for others to admit mistakes early, when they are cheapest to fix." },
      moderate: { headline: "You own the big failures and explain away the small ones.", pattern: "When the stakes are high you take responsibility, but in smaller misses you tend to reach for the timeline, the handover or someone else's dependency. Your team notices which failures get owned and which get explained." },
      high: { headline: "Your team probably hides problems from you until they cannot be hidden.", pattern: "Your answers show a strong habit of locating fault outside yourself and of keeping records mainly as protection. People learn that bringing you a problem puts them in the line of fire, so they stop bringing them." },
    },
    causes: [
      "A culture earlier in your career where mistakes were punished quickly.",
      "Fear that one visible failure will undo years of reputation.",
      "A belief that accountability means finding who is at fault.",
    ],
    risks: [
      "Problems reach you late, when they are expensive to fix.",
      "Your team protects itself with paperwork instead of solving things.",
      "Trust is lowest among the people who know you best.",
    ],
    plan: {
      d30: ["After your next setback, begin with one sentence about your own part before anything else.", "Stop keeping private records meant only to protect yourself. Share notes with the team instead."],
      d60: ["Run one review that asks what let this happen, and bans the question of who.", "Thank, in public, the first person who brings you a problem early."],
      d90: ["Ask your team how safe it is to bring you bad news, from one to ten, and compare with day 0.", "Retake this diagnostic."],
    },
    script: "That was my call, and here is what I would do differently. Let's work out what allowed it to happen, not who is to blame.",
  },

  capacity_blind: {
    name: "The Capacity Blind",
    status: "draft_for_review",
    bands: {
      low: { headline: "You check what your team carries before you add to it.", pattern: "Your answers show you look at workload before committing, and you give your team room to say what is realistic. That habit protects both quality and your credibility upward." },
      moderate: { headline: "You mean well, and your commitments still outrun your team.", pattern: "You usually think about workload, but under pressure you accept work first and check capacity afterwards. The team absorbs the gap through late hours that you may never see." },
      high: { headline: "Your team is probably running hotter than you realise.", pattern: "Your answers show a regular habit of committing to work without knowing what the team already holds, and of learning about overload only when it surfaces as a complaint or a resignation. By then the cost is high." },
    },
    causes: [
      "Losing a feel for how long tasks take once you stop doing them yourself.",
      "Wanting to say yes to every request from above.",
      "No shared view of who is working on what.",
    ],
    risks: [
      "Burnout and resignations, often among your strongest people.",
      "Quality drops quietly before output does.",
      "Your promises lose value as deadlines slip.",
    ],
    plan: {
      d30: ["Build a one-page view of what each person is working on and how long it really takes.", "Before saying yes to any new request, ask for 24 hours to check capacity."],
      d60: ["Ask your team to estimate new work and use their numbers when you commit.", "Name one thing the team will stop doing every time something new is added."],
      d90: ["Compare overtime hours with day 0 and share the trend with your boss.", "Retake this diagnostic."],
    },
    script: "I can say yes to this if we agree what moves out of the way. Here is what the team is carrying now. Which of these would you like us to drop or delay?",
  },

  upward_pleaser: {
    name: "The Upward Pleaser",
    status: "draft_for_review",
    bands: {
      low: { headline: "You tell your boss the truth, including the awkward parts.", pattern: "Your answers show you give honest views upward and raise bad news early. Your team gets a manager whose yes can be trusted, because it was never automatic." },
      moderate: { headline: "You adjust your message to your audience more than you realise.", pattern: "You usually give honest views, but in tense moments you read your boss's reaction and shift your position. Your team sees that shift and starts to guess which version of you will turn up." },
      high: { headline: "Your team probably sees you as a messenger who agrees with whoever is senior.", pattern: "Your answers point to a strong habit of agreeing first and checking feasibility later, and of investing effort in how things look upward. Your team ends up carrying commitments that nobody tested." },
    },
    causes: [
      "Anxiety about how a no will be received.",
      "Past experience of being penalised for disagreeing.",
      "A belief that being agreeable is the same as being reliable.",
    ],
    risks: [
      "Commitments nobody can meet, which later damage your credibility.",
      "Your team loses confidence that you will represent their view.",
      "Senior leaders learn that your yes means very little.",
    ],
    plan: {
      d30: ["Before your next meeting, write down your real view on each major item and keep it.", "Practise one sentence that disagrees without defending: I see it differently, and here is why."],
      d60: ["Say a considered no, or not yet, to your boss on one request this month.", "Tell your boss one piece of bad news before they ask."],
      d90: ["Ask a trusted peer whether your stated view changes after your boss reacts.", "Retake this diagnostic."],
    },
    script: "I want to be sure I can deliver this properly. Before I commit, I need to check with the team. I will come back to you by Thursday with a yes or an alternative.",
  },

  fear_merchant: {
    name: "The Fear Merchant",
    status: "draft_for_review",
    bands: {
      low: { headline: "People bring you problems early because it is safe to.", pattern: "Your answers show a calm response to frustration and a team that tells you bad news without hesitation. That is one of the strongest signs of healthy authority." },
      moderate: { headline: "Your frustration shows more than you may intend.", pattern: "Most of the time you are steady, but under pressure your tone can sharpen into sarcasm or a raised voice. Even occasional episodes teach a team to read your mood before they raise anything difficult." },
      high: { headline: "Your team probably manages your mood before they manage their work.", pattern: "Your answers show regular use of volume, sarcasm or public call-outs, and a belief that some fear keeps people sharp. Teams under that pressure go quiet, hide errors and start looking for the exit." },
    },
    causes: [
      "A belief that pressure produces results, often learned from a boss you respected.",
      "Stress that has no outlet other than the team.",
      "Mistaking compliance for commitment.",
    ],
    risks: [
      "Errors are hidden until they are large.",
      "Strong people leave first.",
      "Legal and reputational exposure if behaviour is formally reported.",
    ],
    plan: {
      d30: ["Notice the moment before you raise your voice and write down what triggered it, three times this month.", "Give feedback privately for the next 30 days, without exception."],
      d60: ["Ask one trusted person to tell you, after meetings, how your tone landed.", "Apologise once, plainly and specifically, to someone you were sharp with."],
      d90: ["Run a short anonymous check: how safe is it to bring me bad news?", "Retake this diagnostic."],
    },
    script: "I reacted badly in that meeting and it was not fair to you. I want you to feel able to tell me when something is going wrong, so let's go through it again properly.",
  },

  transactional_extractor: {
    name: "The Transactional Extractor",
    status: "draft_for_review",
    bands: {
      low: { headline: "You know your people as well as their output.", pattern: "Your answers show you spend real time on growth and goals, not only status. People who feel known by their manager tend to give more and stay longer." },
      moderate: { headline: "You are strong on delivery and thinner on the person behind it.", pattern: "You run clear, efficient one-to-ones, though growth conversations tend to slip when delivery is under pressure. People get the sense that they are valued for what they produce." },
      high: { headline: "Your team probably sees you as a manager of outputs, not people.", pattern: "Your answers show one-to-ones reduced to status updates, little knowledge of what people want next, and development treated as a cost against delivery. Capable people leave for managers who take an interest in their future." },
    },
    causes: [
      "Targets that reward output and ignore development.",
      "A belief that career conversations are HR's job.",
      "Discomfort with more personal topics.",
    ],
    risks: [
      "High performers leave for a manager who invests in them.",
      "Engagement falls without any visible warning.",
      "You carry a team with no bench behind you.",
    ],
    plan: {
      d30: ["Ask each direct report: what do you want from your next role, and what would make this one better?", "Write the answers down and keep them where you will see them."],
      d60: ["Replace half of one one-to-one a month with a growth conversation.", "Match one stretch task to each person's stated goal."],
      d90: ["Ask your team how supported they feel in their growth, from one to ten, and compare with day 0.", "Retake this diagnostic."],
    },
    script: "I realise most of our one-to-ones are about status. I would like to spend part of our next one on where you want to go, and what I can do to help.",
  },
};
