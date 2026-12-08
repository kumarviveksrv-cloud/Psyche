import { renewalEmail } from "../lib/email.js";
import { isoDate } from "./catalog.js";

const LIMIT = 40; // per run, to stay inside the Worker subrequest limit; whoever is left is picked up the next day
const PAID = ["essential", "professional"];

// Runs daily. Looks at plans ending 30, 29 and 28 days from now, so one missed run does not skip anyone.
// Each period is reminded once (Users.renewal_reminded_for holds the end date already reminded).
export async function sendRenewalReminders({ db, mail, now, origin }) {
  const todo = [];
  for (const days of [30, 29, 28]) {
    const date = isoDate(Math.floor(now / 1000) + days * 86400);
    for (const u of await db.list("Users", { onDate: { field: "plan_renews_on", date }, max: 100 })) {
      if (todo.length >= LIMIT) break;
      if (u.fields.email && PAID.includes(u.fields.plan) && u.fields.renewal_reminded_for !== date) todo.push({ u, date });
    }
  }
  if (!todo.length) return { sent: 0 };
  await mail(todo.map(({ u, date }) => ({ to: u.fields.email, ...renewalEmail({ plan: u.fields.plan, endsOn: date, link: `${origin}/pricing` }) })));
  for (const { u, date } of todo) await db.update("Users", u.id, { renewal_reminded_for: date });
  return { sent: todo.length };
}
