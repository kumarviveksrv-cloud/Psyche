import { h, mount } from "../dom.js";
import { link } from "../components.js";

// Plain-language privacy policy. Every statement here describes what the code does today; change this page when the code changes.
const EFFECTIVE = "10 December 2026";
const CONTACT = "info@virorah.com";

const SECTIONS = [
  ["Who we are", [
    "Psyche is run by Virorah Private Limited, Gurgaon, India. We decide why and how your personal data is used, which makes us the data fiduciary under India's Digital Personal Data Protection Act, 2023.",
    `Write to us at ${CONTACT} for anything in this policy. Kumar Vivek, founder, handles questions and complaints about personal data.`]],
  ["What we collect", [
    ["Your account", "Your email address and name, which come from our sign-in provider, and the professional role you choose when you start (HR, L&D or coach). The sign-in provider also holds your profile picture if you add one."],
    ["Your work in Psyche", "Your answers and results from assessments, the numbers and notes you save in calculators and planners, and the plans you build."],
    ["People you invite", "Email addresses of colleagues, participants and managers you invite, and the short label you give a participant. We use these only to send the invite you asked for."],
    ["Payments", "The plan you bought, the amount, dates and the payment id from the payment provider. Card and bank details go to the payment provider and never reach us."],
    ["Usage analytics", "Page views, only if you choose Allow on the analytics banner. Your answers are never sent to analytics."]]],
  ["If someone invited you to give feedback", [
    "You open a private link, rate a few statements and submit. We do not ask you to sign in.",
    "For Mirror, your ratings are saved on the invite record next to your email address. The person who invited you sees only combined results, and only once at least three people have replied. We remove your email from the record 30 days after the invite expires, and from then on the ratings cannot be tied to you. For programme follow-up surveys, your answers are saved separately and carry no name or email.",
    "Your email address is saved with the invite so we can send it and stop the same address being invited twice in a month. To have it removed sooner, write to us."]],
  ["Why we use it", [
    "To run the tools you use, show your results, send the emails you ask for, take payment, keep your account safe and answer your questions. We do not sell your data, show ads or build advertising profiles. Psyche does not use AI models to process your answers."]],
  ["Who else handles your data", [
    ["Clerk", "Sign-in and account identity."],
    ["Airtable", "The database that holds your results and saved work."],
    ["Cloudflare", "Hosting, delivery and abuse protection. It sees your network address when you connect."],
    ["Resend", "Sending the invite, pulse and plan renewal emails."],
    ["Razorpay and Dodo Payments", "Payments. Razorpay serves customers in India and Dodo Payments serves the rest of the world."],
    ["Google Analytics", "Page views, only if you allow them. We turn off advertising features and ad personalisation."]],
    "These providers process data for us under their own terms. Some of their servers are outside India, so your data can be processed in other countries."],
  ["How long we keep it", [
    "We keep your data while your account is open. When you delete your account, we delete your results, saved work, invites and plan records.",
    "Payment records are kept because tax and audit rules require it, but they are cut loose from you: your user id and the raw payment details are removed.",
    "Email addresses of people you invited are removed from the invite record 30 days after the invite expires, or sooner if you delete your account."]],
  ["Your rights", [
    ["See and download your data", "Open Account, then download your data. You get a file of everything we hold about you."],
    ["Delete your data", "Open Account, then delete your account. It removes your data and your sign-in. This cannot be undone."],
    ["Correct your data", `Edit what you saved inside the tool, or write to ${CONTACT} and we will fix it.`],
    ["Change your analytics choice", "Clear this site's data in your browser and the banner will ask again."],
    ["Complain", `Write to ${CONTACT} first and we will reply as quickly as we can. You can also complain to the Data Protection Board of India.`]]],
  ["Security", [
    "All traffic uses HTTPS. We do not store your password; our sign-in provider does. Invite links carry a secret that we store only in scrambled form. Public links are rate limited to stop abuse. No system is perfectly secure, and if a breach affects you, we will tell you and the authorities as the law requires."]],
  ["Children", ["Psyche is built for working professionals. It is not for anyone under 18, and we do not knowingly collect their data."]],
  ["Changes", [`We will update this page when our practice changes and change the date above. For a change that matters to you, we will email you. This version applies from ${EFFECTIVE}.`]],
];

const part = (p) => Array.isArray(p) ? h("p", {}, h("strong", {}, p[0] + ". "), p[1]) : h("p", {}, p);

export function privacyPage(root) {
  mount(root, h("div", { class: "stack legal", style: "--gap:2rem" },
    h("h1", {}, "Privacy policy"),
    h("p", { class: "muted" }, `Applies from ${EFFECTIVE}. Virorah Private Limited, Gurgaon, India.`),
    SECTIONS.map(([title, parts, after]) => h("section", {}, h("div", { class: "stack", style: "--gap:0.75rem" }, h("h2", {}, title), parts.map(part), after ? h("p", { class: "muted" }, after) : null))),
    h("p", {}, link("/dashboard", "Back to Psyche", "btn secondary"))));
  return "Privacy policy";
}
