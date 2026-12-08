import { facts, headline, table, list, callout, money, num, CURRENCIES } from "./format.js";

export const THEMES20 = [
  ["Clarifying goals and priorities", "What matters most and what can wait", "Write a one-page priority list and share it with a stakeholder."],
  ["Leading a team", "Moving from doing to leading", "Hold one team conversation on how work is shared."],
  ["Giving and receiving feedback", "Specific, timely, kind feedback", "Give one piece of feedback and ask for one in return."],
  ["Difficult conversations", "Preparing and holding conversations people avoid", "Hold the conversation you have been putting off."],
  ["Managing upwards", "Working with senior people and getting support", "Prepare and hold a short update with your own manager."],
  ["Influencing without authority", "Gaining support across teams", "Map the people whose support you need and speak with one."],
  ["Delegation", "Handing over work and trusting others", "Delegate one task fully, with clear outcomes."],
  ["Time and energy", "Using your time well", "Block time for the most important work for one week."],
  ["Managing stress and resilience", "Staying effective under pressure", "Try one recovery habit for two weeks."],
  ["Decision-making", "Deciding with incomplete information", "Record one decision with the reasoning and review it later."],
  ["Strategic thinking", "Seeing beyond the immediate", "Spend an hour on the next 12 months and share your view."],
  ["Building your team's trust", "Creating the conditions for openness", "Ask the team what would make it easier to speak up."],
  ["Handling conflict", "Working through disagreement", "Meet someone you disagree with to understand their view."],
  ["Presence and communication", "Being clear and heard", "Ask for feedback on how clearly you came across in a meeting."],
  ["Career transitions", "Moving into a new role or level", "Agree the first 90-day priorities with your manager."],
  ["Developing others", "Coaching and growing people", "Use coaching questions in two one-to-ones."],
  ["Change leadership", "Leading people through change", "Talk with three people about how the change affects them."],
  ["Inclusion", "Including different voices", "Notice whose ideas are taken up in your meetings and adjust."],
  ["Work and life balance", "Setting boundaries that hold", "Set one boundary and tell people about it."],
  ["Purpose and values", "Aligning work with what matters", "Write down your top three values and check your week against them."],
].map(([name, focus, practice], i) => ({ v: String(i), l: name, focus, practice }));

export default {
  key: "coaching-program", store: "coaching_program", name: "Coaching Programme Designer", plan: "professional",
  tagline: "Plan a coaching programme: sessions, themes, practice between sessions and measurement points.",
  intro: "Choose how many people, how many sessions and which themes. You get a session-by-session plan with practice between sessions, and a three-source measurement plan at the start, six weeks and twelve weeks.",
  form: { sections: [
    { title: "Programme", fields: [
      { key: "name", label: "Programme name", type: "text", required: true, len: 80 },
      { key: "people", label: "People being coached", type: "number", int: true, min: 1, max: 5000, required: true },
      { key: "sessions", label: "Sessions per person", type: "number", int: true, min: 3, max: 12, required: true },
      { key: "gap", label: "Weeks between sessions", type: "number", int: true, min: 1, max: 6, default: 3 },
      { key: "minutes", label: "Minutes per session", type: "number", int: true, min: 30, max: 120, default: 60 },
    ] },
    { title: "Cost (optional)", fields: [
      { key: "currency", label: "Currency", type: "select", options: CURRENCIES, default: "INR" },
      { key: "rate", label: "Coach cost per hour", type: "number", min: 0, max: 1e7, default: 0 },
    ] },
    { title: "Themes", hint: "Choose up to 6. The first session is for contracting and the last for review, so themes fill the sessions in between.", list: { key: "themes", title: "Theme", min: 1, max: 6, addLabel: "Add a theme", fields: [
      { key: "theme", label: "Coaching theme", type: "select", options: THEMES20.map(({ v, l }) => ({ v, l })), required: true },
    ] } },
  ] },
  compute(inp) {
    const T = inp.themes.map((x) => THEMES20[Number(x.theme)]), mid = Math.max(0, inp.sessions - 2);
    const rows = [];
    for (let s = 1; s <= inp.sessions; s++) {
      const week = 1 + (s - 1) * inp.gap;
      if (s === 1) rows.push([num(s, 0), `Week ${week}`, "Contracting and goals", "Agree the goals, how you will work together and what success looks like. Take the starting measures.", "Notice one situation each week where the goal matters."]);
      else if (s === inp.sessions) rows.push([num(s, 0), `Week ${week}`, "Review and sustain", "Review progress against goals, take the final measures and plan how to keep going.", "Write a one-page plan for the next three months."]);
      else { const t = T[Math.floor(((s - 2) / Math.max(1, mid)) * T.length)]; rows.push([num(s, 0), `Week ${week}`, t.l, t.focus, t.practice]); }
    }
    const lastWeek = 1 + (inp.sessions - 1) * inp.gap, hours = (inp.people * inp.sessions * inp.minutes) / 60;
    const blocks = [
      headline("Coaching time", `${num(hours, 0).s} hours`, `${num(inp.people, 0).s} people, ${inp.sessions} sessions of ${inp.minutes} minutes over about ${lastWeek} weeks.${inp.rate > 0 ? ` Coach cost about ${money(inp.currency, hours * inp.rate).s}.` : ""}`),
      table("Session plan", ["Session", "When", "Focus", "What happens", "Practice between sessions"], rows),
      table("Measuring results from three sources", ["When", "Person being coached", "Their manager", "The coach"], [
        ["Start", "Rates progress on each goal from 1 to 10.", "Rates the same goals from 1 to 10.", "Records what is observed in the first session."],
        ["Week 6", "Re-rates and notes what changed.", "Re-rates and gives one example.", "Records progress and obstacles."],
        ["Week 12", "Re-rates and describes lasting changes.", "Re-rates and gives one example.", "Records progress and the plan to sustain it."],
      ], "Agree these measures at the start and share them with the person being coached. The coach's notes stay with the coach."),
      list("Before you launch", ["Brief managers on their role: agree goals with the person and give feedback on progress.", "Confirm how coaching conversations stay confidential, and what will be reported.", "Match coaches to people and agree what is out of scope, such as therapy."]),
    ];
    return { blocks, summary: `${inp.people} people, ${inp.sessions} sessions` };
  },
};
