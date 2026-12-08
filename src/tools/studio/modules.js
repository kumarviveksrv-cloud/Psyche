// Self-coaching studio: eight modules of reflective prompts. The last prompt in each module is a commitment that feeds the Personal Leadership Blueprint.
const P = (key, q) => ({ key, q });
export const MODULES = [
  { key: "m1", title: "Where I am now", intro: "Start with an honest picture of your current role, energy and results.",
    prompts: [P("a", "What are you doing well in your work right now? Give two or three examples."), P("b", "What is frustrating or heavy at the moment?"), P("c", "What feedback have you had recently that stayed with you?"), P("commit", "In one sentence: what is the most important thing to change or protect in the next three months?")] },
  { key: "m2", title: "My strengths", intro: "Strengths used well are the quickest way to grow.",
    prompts: [P("a", "When do you do your best work? What are you doing, and with whom?"), P("b", "What do colleagues come to you for?"), P("c", "Which strength do you underuse, and why?"), P("commit", "Which strength will you use more of, and how, in the next month?")] },
  { key: "m3", title: "My values", intro: "Values explain why some work gives energy and other work drains it.",
    prompts: [P("a", "Think of a time you felt proud at work. What mattered to you then?"), P("b", "Think of a time you felt uneasy. What was being crossed?"), P("c", "List your top three values in your own words."), P("commit", "Where does your current week fit your values, and where does it not? What one change would help?")] },
  { key: "m4", title: "My blind spots", intro: "Everyone has habits others see more clearly than they do.",
    prompts: [P("a", "What do you do under pressure that you do not like in yourself?"), P("b", "What might your team say you do too much of, or too little of?"), P("c", "Whom could you ask for honest feedback, and what would you ask?"), P("commit", "Which blind spot will you work on first, and who will you ask for feedback?")] },
  { key: "m5", title: "My relationships", intro: "Leadership happens through other people.",
    prompts: [P("a", "Who are the five people whose support matters most to your work?"), P("b", "Which of those relationships needs attention? What is missing?"), P("c", "Who gives you honest challenge, and who gives you encouragement?"), P("commit", "Which conversation will you have in the next two weeks to strengthen a key relationship?")] },
  { key: "m6", title: "My energy", intro: "Energy is the resource underneath everything else.",
    prompts: [P("a", "What gives you energy at work, and what takes it?"), P("b", "How do you recover after a hard week?"), P("c", "What is one boundary you need and do not yet have?"), P("commit", "Which habit will you start or stop to protect your energy?")] },
  { key: "m7", title: "My direction", intro: "Direction does not need to be a ten-year plan. It needs to be good enough to choose by.",
    prompts: [P("a", "What do you want your work to look like in two years?"), P("b", "What would make you say no to an attractive offer?"), P("c", "What skills or experiences does that direction need that you do not have?"), P("commit", "What is one step towards that direction that you can take this quarter?")] },
  { key: "m8", title: "My commitments", intro: "Turn the reflection into a few specific promises.",
    prompts: [P("a", "Looking back over the modules, what is the main thing you have learned about yourself?"), P("b", "What will make this hard to follow through on?"), P("c", "Who will hold you accountable, and how often will you check in?"), P("commit", "Write your three commitments for the next 90 days.")] },
];
export const BY_KEY = Object.fromEntries(MODULES.map((m) => [m.key, m]));
