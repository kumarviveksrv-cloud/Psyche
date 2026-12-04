// Manager Derailment Detector question bank. 8 archetypes x 5 items.
// Scale 1-5 (Never .. Always). rev:true items are reverse scored.
// stage 1 = screener (one item per archetype, 8 items). stage 2 = follow-ups for the top 3 archetypes (4 items each, 12 items).
export const ARCHETYPES = [
  "spineless_protector", "credit_vampire", "comfort_fossil", "blame_deflector",
  "capacity_blind", "upward_pleaser", "fear_merchant", "transactional_extractor",
];

const q = (id, archetype, stage, text, rev = false) => ({ id, archetype, stage, text, rev });

export const QUESTIONS = [
  q("sp1", "spineless_protector", 1, "When leadership criticises my team unfairly, I stay quiet instead of pushing back."),
  q("sp2", "spineless_protector", 2, "I have softened or dropped a request on behalf of my team because I did not want to argue with my boss."),
  q("sp3", "spineless_protector", 2, "I agree to deadlines in the room that I already know my team cannot meet."),
  q("sp4", "spineless_protector", 2, "I suspect my team feels I do not fight for them."),
  q("sp5", "spineless_protector", 2, "When my team's work is under attack, I defend it openly even if it costs me goodwill.", true),

  q("cv1", "credit_vampire", 1, "In updates to senior people I say \"I\" more often than \"we\" for work my team did."),
  q("cv2", "credit_vampire", 2, "I have presented a team member's idea to leadership without naming them."),
  q("cv3", "credit_vampire", 2, "I feel uneasy when someone on my team gets visibility ahead of me."),
  q("cv4", "credit_vampire", 2, "I rarely name individual contributors when I report results upward."),
  q("cv5", "credit_vampire", 2, "I make sure senior leaders know exactly who on my team produced key results.", true),

  q("cf1", "comfort_fossil", 1, "My first reaction to a proposed change is to list the reasons it will not work."),
  q("cf2", "comfort_fossil", 2, "I rely on \"this is how we have always done it\" when I make decisions."),
  q("cf3", "comfort_fossil", 2, "I adopt new tools or ways of working later than my peers."),
  q("cf4", "comfort_fossil", 2, "I avoid experiments that could make my team's numbers dip."),
  q("cf5", "comfort_fossil", 2, "In the last six months I changed a long-standing way of working because of new evidence.", true),

  q("bd1", "blame_deflector", 1, "When a project goes wrong, my first question is who dropped the ball."),
  q("bd2", "blame_deflector", 2, "I have explained a miss to my boss by pointing at other teams or my own people."),
  q("bd3", "blame_deflector", 2, "I find it hard to say \"that was my decision and it was wrong\"."),
  q("bd4", "blame_deflector", 2, "I keep records mainly to protect myself if something goes wrong."),
  q("bd5", "blame_deflector", 2, "After a failure I start by examining my own part in it.", true),

  q("cb1", "capacity_blind", 1, "I hand out new work without checking what my team already carries."),
  q("cb2", "capacity_blind", 2, "My team works late or on weekends because of commitments I made."),
  q("cb3", "capacity_blind", 2, "I learn about overload only when someone raises it formally or resigns."),
  q("cb4", "capacity_blind", 2, "I say \"this should only take an hour\" about tasks I have not done myself."),
  q("cb5", "capacity_blind", 2, "Before I accept new work, I check my team's current workload.", true),

  q("up1", "upward_pleaser", 1, "I have said yes to my boss's request without checking whether it was feasible."),
  q("up2", "upward_pleaser", 2, "I change my stated opinion in a meeting after seeing how my boss reacts."),
  q("up3", "upward_pleaser", 2, "I spend more effort shaping how things look to leadership than solving the underlying problem."),
  q("up4", "upward_pleaser", 2, "I find it hard to tell my boss that a priority is wrong."),
  q("up5", "upward_pleaser", 2, "I give my manager bad news early, even when it is uncomfortable.", true),

  q("fm1", "fear_merchant", 1, "People on my team go quiet when I join a discussion."),
  q("fm2", "fear_merchant", 2, "I raise my voice or use sarcasm when I am frustrated at work."),
  q("fm3", "fear_merchant", 2, "I believe a bit of fear keeps people sharp."),
  q("fm4", "fear_merchant", 2, "I have embarrassed someone in front of others to make a point."),
  q("fm5", "fear_merchant", 2, "My team tells me bad news without hesitation.", true),

  q("te1", "transactional_extractor", 1, "I know my team members' output better than I know their goals or worries."),
  q("te2", "transactional_extractor", 2, "I have not had a conversation about someone's career in the last three months."),
  q("te3", "transactional_extractor", 2, "I treat development time as a cost against delivery."),
  q("te4", "transactional_extractor", 2, "I could not name what two of my direct reports want from their next role."),
  q("te5", "transactional_extractor", 2, "In one-on-ones I spend real time on growth, not only status updates.", true),
];
