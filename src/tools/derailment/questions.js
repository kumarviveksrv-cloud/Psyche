// Manager Shadow Map: forced-choice design. Every option is a behaviour capable managers really show, so there is no flattering answer.
// Stage 1: 12 scenarios, pick the option MOST like you and the one LEAST like you (best-worst).
// Stage 2: 30-day behaviour counts for the 4 archetypes with the strongest pull (specific recall is harder to fudge than self-ratings).
export const ARCHETYPES = [
  "spineless_protector", "credit_vampire", "comfort_fossil", "blame_deflector",
  "capacity_blind", "upward_pleaser", "fear_merchant", "transactional_extractor",
];
const A = { SP: "spineless_protector", CV: "credit_vampire", CF: "comfort_fossil", BD: "blame_deflector", CB: "capacity_blind", UP: "upward_pleaser", FM: "fear_merchant", TE: "transactional_extractor" };

const sc = (id, prompt, opts) => ({
  id, prompt,
  options: opts.map(([k, text], i) => ({ id: `${id}${"abcd"[i]}`, archetype: A[k], text })),
});

export const INSTRUCTION = "Every option below is something capable managers do. Pick the one most like you and the one least like you.";

export const SCENARIOS = [
  sc("s1", "Leadership moves your team's deadline up by two weeks.", [
    ["SP", "I accept it in the meeting and work out later how the team will cope."],
    ["CV", "I treat it as a chance to show I can deliver anything, and I front the update."],
    ["CF", "I point out that the original plan was set for good reasons and should not be reopened."],
    ["FM", "I tell the team it is non-negotiable and watch who slips."],
  ]),
  sc("s2", "A project misses its target.", [
    ["BD", "I walk through the timeline to find where the handover failed."],
    ["CB", "I assume the team could have stretched a little more, since the target was reasonable."],
    ["UP", "I prepare a confident summary for my boss before anyone fully understands what happened."],
    ["TE", "I focus on the numbers and what output we can recover this quarter."],
  ]),
  sc("s3", "A team member says their workload is too heavy.", [
    ["SP", "I sympathise and promise to raise it with my boss, then wait for a better moment."],
    ["BD", "I ask which task is slipping and whose dependency is holding it up."],
    ["CB", "I tell them everyone is busy and it should ease soon."],
    ["FM", "I tell them that if they cannot handle the load, I need to know now."],
  ]),
  sc("s4", "A strong idea from your team impresses leadership, and they ask who came up with it.", [
    ["CV", "I say it came out of discussions in my team and that I shaped the final direction."],
    ["CF", "I mention that it builds on how we have always done things, with a small update."],
    ["UP", "I say I am glad it matches what leadership has been asking for."],
    ["TE", "I name the person briefly and move on to the results."],
  ]),
  sc("s5", "Someone proposes a new tool for the team.", [
    ["SP", "I agree to try it if my boss is behind it, but I will not push for it."],
    ["CF", "I ask for a long list of risks before anything changes."],
    ["BD", "I want clear owners named so we know who is accountable if it fails."],
    ["TE", "I ask what it will do for delivery speed and cost before anything else."],
  ]),
  sc("s6", "A senior stakeholder praises your team's result.", [
    ["CV", "I thank them and mention how much steering it took on my part."],
    ["CB", "I accept the praise and start thinking about what else we can take on."],
    ["UP", "I note exactly what they praised so I can repeat it in the next update."],
    ["FM", "I tell the team afterwards that the bar is now higher and slips will show."],
  ]),
  sc("s7", "Two senior leaders give you conflicting priorities.", [
    ["SP", "I try to satisfy both without asking either to compromise."],
    ["CV", "I take charge of the decision and present a plan as mine."],
    ["BD", "I put the conflict in writing so it is clear it came from above."],
    ["UP", "I side with whoever is more senior or more likely to reward me."],
  ]),
  sc("s8", "A quiet team member has stopped contributing in meetings.", [
    ["CF", "I assume they will settle back into their usual rhythm."],
    ["CB", "I assume they have capacity and give them a stretch task to re-engage them."],
    ["FM", "I call it out in the next meeting so they know it has been noticed."],
    ["TE", "I check whether their deliverables are still on track."],
  ]),
  sc("s9", "It is the end of the quarter and people are tired.", [
    ["SP", "I accept the extra push that was asked for from above."],
    ["CV", "I plan a strong closing presentation with me at the centre."],
    ["CB", "I plan a final sprint, since the team has handled pressure before."],
    ["TE", "I focus the final weeks on what produces the most output."],
  ]),
  sc("s10", "A decision you made turns out to be wrong.", [
    ["CF", "I stay with it a little longer to see if it turns around."],
    ["BD", "I explain that the information I had was incomplete."],
    ["UP", "I reframe it to my boss as a learning before they hear it elsewhere."],
    ["FM", "I get irritated with whoever should have caught it."],
  ]),
  sc("s11", "A team member asks for a one-to-one about their career.", [
    ["SP", "I listen and promise to look into it, though I know my influence is limited."],
    ["CV", "I use the chance to remind them how much my sponsorship has helped them."],
    ["BD", "I explain that growth depends on their own delivery first."],
    ["CB", "I schedule it for after the current rush, since everyone is stretched."],
  ]),
  sc("s12", "A senior leader asks you to take on one more initiative.", [
    ["CF", "I ask whether it can wait until the current process is stable."],
    ["UP", "I say yes and work out the details afterwards."],
    ["FM", "I tell the team it is happening and I do not want pushback."],
    ["TE", "I ask what the team will deliver and move quickly."],
  ]),
];

// Stage 2: 30-day counts. Answer index 0..3 = "0", "1 to 2", "3 to 5", "6 or more".
export const COUNT_CHOICES = ["0", "1 to 2", "3 to 5", "6 or more"];
export const COUNT_SCORES = [0, 30, 65, 100];
export const COUNT_ITEMS = [
  { id: "c_sp", archetype: A.SP, text: "In the last 30 days, how many times did you accept a deadline or demand for your team without pushing back on it?" },
  { id: "c_cv", archetype: A.CV, text: "In the last 30 days, how many times did you present team work without naming the person who did it?" },
  { id: "c_cf", archetype: A.CF, text: "In the last 30 days, how many times did you decline or delay a change because the current way was working?" },
  { id: "c_bd", archetype: A.BD, text: "In the last 30 days, how many times did you start a review of a problem by asking who was responsible?" },
  { id: "c_cb", archetype: A.CB, text: "In the last 30 days, how many times did your team work beyond normal hours because of something you committed to?" },
  { id: "c_up", archetype: A.UP, text: "In the last 30 days, how many times did you agree to something with your boss that you doubted was feasible?" },
  { id: "c_fm", archetype: A.FM, text: "In the last 30 days, how many times did you raise your voice, use sarcasm or call someone out in front of others?" },
  { id: "c_te", archetype: A.TE, text: "In the last 30 days, how many times did you skip a one-to-one or cut it down to a status update?" },
];
