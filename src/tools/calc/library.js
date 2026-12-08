// Coaching question bank organised by GROW stage and theme. Original wording. Used by the Question Library and the One-to-One Builder.
export const STAGES = [
  { v: "goal", l: "Goal: what do they want?" },
  { v: "reality", l: "Reality: where are they now?" },
  { v: "options", l: "Options: what could they do?" },
  { v: "will", l: "Will: what will they do?" },
];
export const THEMES = [
  { v: "performance", l: "Performance and results" },
  { v: "career", l: "Career and growth" },
  { v: "relationships", l: "Working relationships" },
  { v: "workload", l: "Workload and wellbeing" },
  { v: "decisions", l: "Decisions and priorities" },
  { v: "confidence", l: "Confidence and feedback" },
];
export const Q = {
  performance: {
    goal: ["What result would you be proud of by the end of this quarter?", "What would good look like on this piece of work?", "If this went really well, what would be different?", "What do you most want to get right?"],
    reality: ["Where are you against that result today?", "What is working so far, and what is not?", "What have you already tried?", "What is getting in the way, apart from other people?"],
    options: ["What are three different ways you could approach this?", "What would you do if you knew you could not fail?", "Who has handled something like this well, and what did they do?", "What is the smallest step that would move this forward?"],
    will: ["What will you do first, and by when?", "How will you know it is working?", "What could stop you, and how will you handle it?", "What support do you want from me, and when?"],
  },
  career: {
    goal: ["What do you want your work to look like in two years?", "What kind of work gives you the most energy?", "What would make the next step in your career a success?", "What do you want to be known for?"],
    reality: ["How would you describe your strengths today, in your own words?", "What have others said you are good at?", "What stops you from moving towards that goal now?", "What experience or skill are you missing?"],
    options: ["What are the different routes to that goal?", "Whom could you talk to who is already doing that work?", "What project could give you the experience you need?", "What would a bold move look like, and a cautious one?"],
    will: ["What is one step you can take in the next two weeks?", "Who will you speak to, and when?", "How can I help you get that experience?", "When shall we check on how it is going?"],
  },
  relationships: {
    goal: ["What would you like to be different in this working relationship?", "What would a good working relationship with this person look like?", "What outcome would you want from the next conversation?", "What do you want them to understand?"],
    reality: ["What happens between you, in specific terms?", "What do you think they would say is going on?", "What part do you play in how it works now?", "What have you tried so far?"],
    options: ["What could you say, and what could you ask?", "What would change if you started with their perspective?", "Who else could help, and how?", "What would you advise a friend to do in this case?"],
    will: ["What will you say or do in the next conversation?", "When will you have it?", "How will you know it has improved?", "What would you like to try if the first approach does not work?"],
  },
  workload: {
    goal: ["What would a manageable week look like for you?", "What do you want to protect most in your time?", "What would you like to be saying no to?", "What does a good balance mean for you right now?"],
    reality: ["What is taking most of your time and energy at the moment?", "Which of those would you choose again?", "What happens when you are over capacity?", "What have you tried to lighten the load?"],
    options: ["What could you stop, delay or hand over?", "Who could take part of it?", "What would you drop if you had to drop one thing?", "What would you do differently if you had half the time?"],
    will: ["What is the first thing you will change this week?", "Who do you need to speak to about it?", "How will you notice if it is working?", "When shall we review it together?"],
  },
  decisions: {
    goal: ["What decision are you trying to make?", "What would make this a good decision?", "By when does it need to be made?", "What matters most to you in the outcome?"],
    reality: ["What do you know for certain, and what are you assuming?", "What are the main risks of acting and of not acting?", "Who is affected, and what would they say?", "What is making this decision difficult?"],
    options: ["What other options have you not yet considered?", "What would you do if the constraint did not exist?", "How would you decide if you had to choose in five minutes?", "What would you regret not having tried?"],
    will: ["What is your decision, as it stands now?", "What is the first step to put it in motion?", "Whom do you need to tell, and when?", "How will you review whether it was the right call?"],
  },
  confidence: {
    goal: ["What would you like to feel more confident about?", "What would it look like if you did that with confidence?", "What do you want to be able to do that you cannot do now?", "What would be a win for you here?"],
    reality: ["Tell me about a time you did something like this well.", "What do you tell yourself before you do it?", "What feedback have you had that you find hard to accept?", "What is the evidence for and against that view?"],
    options: ["What would you advise someone else in your position?", "What small experiment could you try?", "Who could give you honest feedback and how could you ask?", "What would you do if you trusted your own judgement?"],
    will: ["What will you try this week?", "How will you notice the difference?", "How would you like me to support you in it?", "What will you tell yourself when it feels difficult?"],
  },
};
export const COUNT = Object.values(Q).reduce((s, t) => s + Object.values(t).reduce((a, b) => a + b.length, 0), 0);
