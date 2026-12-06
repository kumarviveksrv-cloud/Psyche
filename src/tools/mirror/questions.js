// Tool 0: Mirror. Eight behavioural dimensions. Each is a spectrum with two defensible poles, so neither end is "the good answer".
// Asked three ways: at home (session 1), at work (session 2), and by colleagues (Dynamic Johari, session 3).
// Answer scale 1..5, where 1 = the low pole, 5 = the high pole, 3 = in between.
export const DIMENSIONS = [
  { id: "voice", name: "Voice", low: "wait and listen until I have something to add", high: "say what I think straight away",
    stems: { home: "In conversations with family and friends, I tend to...", work: "In meetings at work, I tend to...", other: "In meetings, this person tends to..." } },
  { id: "pace", name: "Decision pace", low: "take time to weigh options before choosing", high: "decide quickly and adjust as I go",
    stems: { home: "When I have to make a decision at home, I tend to...", work: "When I have to make a decision at work, I tend to...", other: "When a decision is needed, this person tends to..." } },
  { id: "warmth", name: "Warmth", low: "keep my distance until trust is built", high: "open up and connect early",
    stems: { home: "With people I have just met outside work, I tend to...", work: "With new colleagues, I tend to...", other: "With new colleagues, this person tends to..." } },
  { id: "structure", name: "Structure", low: "stay flexible and improvise", high: "plan ahead and keep things organised",
    stems: { home: "When organising my own time and tasks at home, I tend to...", work: "When organising my work, I tend to...", other: "When organising work, this person tends to..." } },
  { id: "challenge", name: "Directness", low: "keep the peace and soften disagreement", high: "say plainly when I disagree",
    stems: { home: "When I disagree with someone close to me, I tend to...", work: "When I disagree with a colleague, I tend to...", other: "When this person disagrees with a colleague, they tend to..." } },
  { id: "risk", name: "Risk appetite", low: "prefer proven options", high: "try bold, untested options",
    stems: { home: "When there is a choice in my personal life, I tend to...", work: "When there is a choice at work, I tend to...", other: "When there is a choice at work, this person tends to..." } },
  { id: "ownership", name: "Initiative", low: "support others and let them lead", high: "step forward and take the lead",
    stems: { home: "In group plans with friends or family, I tend to...", work: "In team projects, I tend to...", other: "In team projects, this person tends to..." } },
  { id: "composure", name: "Composure", low: "show my feelings openly when stressed", high: "stay even and calm when stressed",
    stems: { home: "When I am under stress at home, I tend to...", work: "When I am under stress at work, I tend to...", other: "When this person is under stress at work, they tend to..." } },
];

export const SESSIONS = {
  1: { context: "home", dimensions: DIMENSIONS.map((d) => d.id) },
  2: { context: "work", dimensions: DIMENSIONS.map((d) => d.id) },
  3: { context: "other", note: "Sent by email to 3 to 5 colleagues, no login." },
};

export const MIN_RESPONDERS = 3;
