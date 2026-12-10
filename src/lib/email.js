const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function inviteEmail({ fromName, link, days }) {
  const subject = `${fromName} would value your honest view (2 minutes)`;
  const text = [
    `${fromName} has asked you for honest feedback through Virorah Psyche, a professional development platform.`,
    ``,
    `It takes about 2 minutes: 8 short questions about how they come across at work. Your answers are combined with other responses and are never shown on their own. No account is needed.`,
    ``,
    `Open this link to respond: ${link}`,
    `The link works once and expires in ${days} days.`,
    ``,
    `This request was sent by a Virorah Psyche user, and we have not verified who they are. If you do not know this person, ignore this email.`,
  ].join("\n");
  const html = `<p>${esc(fromName)} has asked you for honest feedback through Virorah Psyche, a professional development platform.</p>
<p>It takes about 2 minutes: 8 short questions about how they come across at work. Your answers are combined with other responses and are never shown on their own. No account is needed.</p>
<p><a href="${esc(link)}">Give your feedback</a></p>
<p>The link works once and expires in ${days} days.</p>
<p style="color:#666;font-size:13px">This request was sent by a Virorah Psyche user, and we have not verified who they are. If you do not know this person, ignore this email.</p>`;
  return { subject, text, html };
}

// One request for the whole batch, so a 5-invite send stays inside Resend's per-second rate limit.
export async function sendBatch(env, messages, f = fetch) {
  const from = env.EMAIL_FROM || "Virorah Psyche <psyche@virorah.com>";
  const replyTo = env.EMAIL_REPLY_TO || "info@virorah.com";
  const res = await f("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify(messages.map((m) => ({ from, reply_to: replyTo, to: [m.to], subject: m.subject, html: m.html, text: m.text }))),
  });
  if (!res.ok) throw new Error(`email_${res.status}`);
}

export function pulseEmail({ fromName, programme, checkpoint, role, link, days }) {
  const subject = `Two minutes: how is it going since ${programme}?`;
  const text = [
    `${fromName} is following up on ${programme} through Virorah Psyche, a professional development platform.`,
    ``,
    `It takes about 2 minutes: 6 short statements about how well what was learned is being used at work (${checkpoint} check-in). Your answers are combined with others and are never shown on their own. No account is needed.`,
    ``,
    `Open this link to respond: ${link}`,
    `The link works once and expires in ${days} days.`,
    ``,
    `This request was sent by a Virorah Psyche user, and we have not verified who they are. If it is not expected, ignore this email.`,
  ].join("\n");
  const html = `<p>${esc(fromName)} is following up on ${esc(programme)} through Virorah Psyche, a professional development platform.</p>
<p>It takes about 2 minutes: 6 short statements about how well what was learned is being used at work (${esc(checkpoint)} check-in). Your answers are combined with others and are never shown on their own. No account is needed.</p>
<p><a href="${esc(link)}">Answer the check-in</a></p>
<p>The link works once and expires in ${days} days.</p>
<p style="color:#666;font-size:13px">This request was sent by a Virorah Psyche user, and we have not verified who they are. If it is not expected, ignore this email.</p>`;
  return { subject, text, html };
}

// A conversation prompt for a manager to use with a participant. No link and nothing stored: the prompt is fixed text.
export function activationEmail({ fromName, programme, moment, prompt, who }) {
  const subject = `A question to ask ${who || "your team member"} (${programme})`;
  const text = [
    `${fromName} is supporting ${who || "a participant"} after ${programme}, and has sent you a question to ask them. Moment: ${moment}.`,
    ``,
    `Ask: "${prompt}"`,
    ``,
    `Ask it in a one-to-one, listen, and help them choose a next step. The point is to help them use what they learned at work.`,
    ``,
    `This was sent through Virorah Psyche by a user whose identity we have not verified. If it is not expected, ignore this email.`,
  ].join("\n");
  const html = `<p>${esc(fromName)} is supporting ${esc(who || "a participant")} after ${esc(programme)}, and has sent you a question to ask them. Moment: ${esc(moment)}.</p>
<blockquote style="margin:12px 0;padding-left:12px;border-left:3px solid #00a88f;font-size:16px">${esc(prompt)}</blockquote>
<p>Ask it in a one-to-one, listen, and help them choose a next step. The point is to help them use what they learned at work.</p>
<p style="color:#666;font-size:13px">This was sent through Virorah Psyche by a user whose identity we have not verified. If it is not expected, ignore this email.</p>`;
  return { subject, text, html };
}

export function renewalEmail({ plan, endsOn, link }) {
  const name = plan === "professional" ? "Professional" : "Essential";
  const subject = `Your Virorah Psyche ${name} plan ends on ${endsOn}`;
  const text = [
    `Your Virorah Psyche ${name} plan ends on ${endsOn}.`,
    ``,
    `Nothing is charged automatically. To keep your access, renew before that date and the new period is added after your current one: ${link}`,
    ``,
    `If you do nothing, your account moves to the free plan on ${endsOn}. Your saved results and data stay with you.`,
  ].join("\n");
  const html = `<p>Your Virorah Psyche ${name} plan ends on <strong>${esc(endsOn)}</strong>.</p>
<p>Nothing is charged automatically. To keep your access, renew before that date and the new period is added after your current one.</p>
<p><a href="${esc(link)}">Renew my plan</a></p>
<p style="color:#666;font-size:13px">If you do nothing, your account moves to the free plan on ${esc(endsOn)}. Your saved results and data stay with you.</p>`;
  return { subject, text, html };
}
