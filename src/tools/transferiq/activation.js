// Manager Activation Library: 10 programme types x 5 moments = 50 fixed prompts, approved by the founder on 10 Dec 2026.
// Nothing here is generated at runtime. Each prompt is a question a manager asks the participant at that moment.

export const MOMENTS = [
  { v: "before", l: "Before the programme" },
  { v: "after", l: "Right after" },
  { v: "w2", l: "Two weeks later" },
  { v: "m1", l: "One month later" },
  { v: "m3", l: "Three months later" },
];

export const TYPES = [
  { v: "ftm", l: "First-time manager programme", p: [
    "Which two situations with your team do you most want to handle better? Write them down before the programme.",
    "Pick one thing from the programme and tell me when you will first use it with your team this week.",
    "Tell me about a one-to-one you ran since the programme. What did you do differently, and what happened?",
    "Ask two people on your team what has changed in how you manage, and bring me what they say.",
    "What is one habit from the programme you now do without thinking? What is one you dropped, and why?"] },
  { v: "mdp", l: "Management development programme", p: [
    "What result does your team need from you in the next six months that you cannot get with your current habits?",
    "Choose one behaviour to change, and tell me how I will notice it.",
    "Where did old habits pull you back this fortnight? What would make that less likely next week?",
    "Which decision did you handle differently, and how did the outcome compare with what you expected?",
    "Show me one result in your team that you can connect to the change. What is the evidence?"] },
  { v: "ldp", l: "Leadership development programme", p: [
    "What do you want to be able to lead in a year that you could not lead today?",
    "Which idea changed how you see your role? Who else in the business needs to hear it?",
    "Which conversation with a senior colleague or your team did the programme change?",
    "What are you doing less of now, so you can lead more? What has that cost you?",
    "What would the people who work for you say is different about how you lead? What would they still want changed?"] },
  { v: "sales", l: "Sales programme", p: [
    "Which stage of your sales process loses you the most deals? We will use the programme to work on that.",
    "Pick one technique and the next three customer conversations where you will try it.",
    "Play me back one call where you used it. What did the customer do differently?",
    "Compare your conversion at that stage this month with last month. What do you think explains the difference?",
    "Which part of the new approach would you teach to a new joiner, and which part did not work for you?"] },
  { v: "service", l: "Customer service programme", p: [
    "Which customer complaint do you hear most often? What would a better response look like?",
    "Choose one phrase or step from the programme and use it on your next five contacts.",
    "Tell me about a difficult contact you handled differently. What did you say, and how did the customer react?",
    "What do your customer ratings or comments say about the change? Show me two examples.",
    "What is one problem you now solve first time that you used to pass on?"] },
  { v: "technical", l: "Technical skills programme", p: [
    "Which task at work will this skill make faster or better? Bring a real example to the programme.",
    "Use the new skill on a real task this week. Which task, and by when?",
    "Show me the work you did with it. What took longer than you expected, and what was easier?",
    "What did you teach a colleague about it? Teaching shows where your own understanding is thin.",
    "How has the quality or speed of your work changed? What do the numbers or reviews say?"] },
  { v: "onboarding", l: "Onboarding programme", p: [
    "What are the three things you most need to learn in your first month? I will check we cover them.",
    "Which person or system from the programme will you contact first? I will introduce you if it helps.",
    "What is still unclear about your role or how things work here? Let us fix it now.",
    "Which part of the onboarding helped you start work, and which part did you not use?",
    "What do you know now that you wish you had been told in week one?"] },
  { v: "compliance", l: "Compliance programme", p: [
    "Think of a moment at work where the rule was hard to follow. Bring it to the session.",
    "Which rule from the programme applies to your work every week? How will you check you are following it?",
    "Tell me about a time you had to decide whether something was allowed. What did you do?",
    "What would make it easier for the team to raise a concern or a mistake?",
    "Which process in our team would you change so that following the rule is the easy option?"] },
  { v: "change", l: "Change programme", p: [
    "What worries you most about this change, and what do you hope it will make easier?",
    "What is one thing you will do in your team in the next week to help people through the change?",
    "What are people in your team saying about the change when I am not in the room?",
    "Which part of the change is working, and which part is people avoiding? What do you think is behind that?",
    "What would you tell a manager starting this change in another team?"] },
  { v: "dni", l: "Diversity and inclusion programme", p: [
    "Whose voice is least heard in your team's meetings? I would like us to look at that together.",
    "Choose one habit from the programme to change in your next team meeting, and tell me what it is.",
    "Whose ideas did you ask for who you might not have asked before? What happened?",
    "Ask your team in confidence what would make meetings or decisions more inclusive. What did you hear?",
    "What has changed in who speaks, who is promoted or who is asked to lead? What is the evidence?"] },
];

export const typeOf = (v) => TYPES.find((t) => t.v === v);
export const momentIndex = (v) => MOMENTS.findIndex((m) => m.v === v);
export const promptFor = (type, moment) => { const t = typeOf(type), i = momentIndex(moment); return t && i >= 0 ? t.p[i] : null; };
export const library = () => ({ moments: MOMENTS, types: TYPES.map((t) => ({ v: t.v, l: t.l, prompts: t.p })) });
