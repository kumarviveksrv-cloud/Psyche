// Mirror content matrix. Gap classification per dimension and direction: reviewed and approved by Kumar, 7 Dec 2026.
// "up" = the user shows more of the high pole at work than at home; "down" = less.
export const GAP_RULES = {
  voice:     { up: "positive", down: "negative" },
  pace:      { up: "context",  down: "context" },
  warmth:    { up: "positive", down: "context" },
  structure: { up: "positive", down: "context" },
  challenge: { up: "context",  down: "negative" },
  risk:      { up: "context",  down: "context" },
  ownership: { up: "positive", down: "negative" },
  composure: { up: "positive", down: "negative" },
};

export const PHRASES = {
  voice:     { high: "speak up early and make my view clear", low: "listen first and speak when it adds something" },
  pace:      { high: "decide quickly and adjust as I go", low: "weigh options carefully before I commit" },
  warmth:    { high: "connect with people early and openly", low: "build trust steadily before I open up" },
  structure: { high: "plan ahead and keep things organised", low: "stay flexible and adapt as things change" },
  challenge: { high: "say plainly when I disagree", low: "keep the peace and soften hard messages" },
  risk:      { high: "back bold, untested ideas", low: "prefer proven options and manage risk carefully" },
  ownership: { high: "step forward and take the lead", low: "support others and let them lead" },
  composure: { high: "stay even and calm under stress", low: "show my feelings openly when pressure rises" },
};

export const FRAGMENTS = {
  voice: {
    consistent: "You speak with about the same openness at work as you do outside it, which makes you easy to read.",
    up: { insight: "You are louder and clearer at work than at home. That suggests work gives you a stage you may not seek in your personal life.", experiment: "Notice whether you listen as well at work as you do at home, and ask one question before you give your view in your next meeting." },
    down: { insight: "You hold back more at work than you do at home. Your ideas may be reaching colleagues less often than you think.", experiment: "In your next meeting, speak first on one item where you already have a view." },
  },
  pace: {
    consistent: "Your decision pace is the same at work and at home, so people can predict how you will handle a choice.",
    up: { insight: "You decide faster at work than you do in your personal life. That helps when speed matters and hurts when others needed time to weigh in.", experiment: "On your next decision, say aloud which part is reversible and which is not, before deciding." },
    down: { insight: "You deliberate longer at work than you do at home. Caution has a cost when colleagues are waiting.", experiment: "Set a decision deadline on one open item this week and stick to it." },
  },
  warmth: {
    consistent: "You show the same level of warmth in both worlds, which builds trust because you are not performing a role.",
    up: { insight: "You are more open at work than with new people outside it. Colleagues likely experience you as approachable.", experiment: "Check that the same openness reaches people who report to you and those who do not." },
    down: { insight: "You are more guarded at work than you are elsewhere. That can be a sensible boundary, and it can also make you harder to know.", experiment: "Share one small personal detail with a colleague this week and see what it changes." },
  },
  structure: {
    consistent: "Your way of organising yourself is the same at work and at home.",
    up: { insight: "You plan more at work than at home. Structure helps your team, and it may leave less room for spontaneity than you would like.", experiment: "Leave one hour per week at work deliberately unplanned." },
    down: { insight: "You are looser at work than at home. If colleagues depend on your plans, they may be guessing more than you realise.", experiment: "Share your top three priorities with your team every Monday for four weeks." },
  },
  challenge: {
    consistent: "You disagree in much the same way at work as you do at home.",
    up: { insight: "You are blunter at work than with people close to you. Directness serves clarity, and it can cost goodwill when the stakes are small.", experiment: "Before your next disagreement, open with the shared goal in one sentence." },
    down: { insight: "You soften disagreement more at work than at home. Your real view may be getting lost on the way to colleagues.", experiment: "Say one honest disagreement out loud this week, kindly and early." },
  },
  risk: {
    consistent: "Your appetite for risk is the same at work and in your personal choices.",
    up: { insight: "You take bigger bets at work than in your personal life. Others may be carrying risk you chose for them.", experiment: "For your next bold move, name what the team would need to be true for it to work." },
    down: { insight: "You are more cautious at work than outside it. Your colleagues may be missing the bolder instinct you show elsewhere.", experiment: "Propose one small experiment at work that you would be comfortable trying in your own life." },
  },
  ownership: {
    consistent: "You step up, or step back, to the same degree at work and outside it.",
    up: { insight: "You lead more at work than you do in your personal life. Work gives you a role you may not take elsewhere.", experiment: "Ask a team member to lead the next item, and see how you respond." },
    down: { insight: "You lead less at work than you do outside it. Colleagues may not see the initiative you show elsewhere.", experiment: "Volunteer to own one visible deliverable in the next two weeks." },
  },
  composure: {
    consistent: "Your composure under stress is the same at work as at home.",
    up: { insight: "You are calmer under stress at work than at home. That is a real strength, and it may cost you something at home.", experiment: "Notice whether you save your stress for home, and name it to someone you trust." },
    down: { insight: "You are less steady at work than at home. Work pressure seems to reach you faster than home pressure.", experiment: "Choose one trigger at work and write down what you will do in the first 30 seconds next time." },
  },
};
