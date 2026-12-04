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

  // Stubs: engine falls back until content is drafted.
  comfort_fossil: { name: "The Comfort Fossil", status: "pending" },
  blame_deflector: { name: "The Blame Deflector", status: "pending" },
  capacity_blind: { name: "The Capacity Blind", status: "pending" },
  upward_pleaser: { name: "The Upward Pleaser", status: "pending" },
  fear_merchant: { name: "The Fear Merchant", status: "pending" },
  transactional_extractor: { name: "The Transactional Extractor", status: "pending" },
};
