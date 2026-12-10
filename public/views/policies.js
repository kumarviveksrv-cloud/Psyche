import { legalPage, CONTACT } from "./legal.js";

// Terms, refunds and help. Draft wording for the founder to review; every factual statement about payments matches src/billing.

const TERMS = [
  ["Agreeing to these terms", [
    "By creating an account or using Psyche you agree to these terms and to our privacy policy. If you do not agree, do not use Psyche.",
    "Psyche is provided by Virorah Private Limited, Gurgaon, India."]],
  ["Who can use Psyche", [
    "Psyche is for HR, L&D and coaching professionals aged 18 or over. You tell us your professional role when you start. If your role is not one of these, you get the free plan only.",
    "Keep your sign-in details to yourself. You are responsible for what happens under your account."]],
  ["Plans and payment", [
    ["Free plan", "Mirror and short previews of some tools cost nothing. We may change what the free plan includes."],
    ["Paid plans", "Essential and Professional are bought for a fixed period: 3, 6 or 12 months. Each payment is a one-time payment. Nothing renews or charges you automatically."],
    ["Prices and tax", "Prices are shown on the plans page before you pay. Indian rupee prices include GST. Dollar prices exclude tax, and the payment provider adds any tax that applies at checkout."],
    ["Who you pay", "Payments in rupees go through Razorpay. Payments in dollars go through Dodo Payments, which acts as the merchant of record for those purchases."],
    ["When access ends", "Your plan works until the end of the period you paid for. We email you about 30 days before it ends. After that you move to the free plan. Your saved work stays in your account and comes back if you buy again."],
    ["Renewing and upgrading", "If you buy the same plan again before it ends, the new period is added to the end of your current one. If you buy a higher plan, the unused time on your current plan is converted into extra time on the new one. You cannot move to a lower plan while a higher one is active."],
    ["Price changes", "We may change prices. A change applies to purchases made after it, not to a period you have already paid for."]]],
  ["Refunds", ["Refunds are covered in the refund and cancellation policy, which forms part of these terms."]],
  ["How to use Psyche", [
    "Use Psyche lawfully and for your professional work. Do not attempt to break, overload or get around it, do not share your account, and do not copy, scrape, resell or republish the tools, questionnaires, reports or framework content.",
    "When you invite colleagues, participants or managers, you confirm that you have a legitimate professional reason to contact them. Do not invite anyone who has asked not to be contacted."]],
  ["Your results and your content", [
    "You own the answers and notes you enter. You give us permission to store and process them to run Psyche for you, as the privacy policy describes.",
    "You may use your own results and exports in your professional work, including with your clients. The tools, questionnaires, scoring, framework and report text belong to Virorah, and you get a personal, non-transferable licence to use them through Psyche while your account is open."]],
  ["What Psyche is and is not", [
    "Psyche gives development tools built on self-report and the views of people you invite. Results are prompts for a conversation. They are not clinical, psychological or medical advice, and they are not a certified psychometric test.",
    "Do not use a result as the only basis for a decision to hire, dismiss, promote, discipline or set pay for anyone."]],
  ["Availability and changes", [
    "We work to keep Psyche available but do not promise it will always run without interruption or error. We may add, change or remove tools and will tell you about a change that takes away something you have paid for."]],
  ["Ending your account", [
    "You can delete your account at any time from the Account page. We may suspend or close an account that breaks these terms. If we close a paid account without a breach by you, we will refund the unused part of the period."]],
  ["Our liability", [
    "Psyche is provided as it is. To the extent the law allows, we are not liable for indirect or consequential loss, and our total liability to you for any claim is limited to the amount you paid us in the 12 months before the claim. Nothing here limits liability that cannot be limited by law."]],
  ["Governing law", [
    "These terms are governed by the laws of India. Courts at Gurgaon, Haryana have jurisdiction, except where the law of your country gives you the right to bring a claim elsewhere."]],
  ["Changes to these terms", [`We may update these terms and will change the date above. If a change matters to you, we will email you. Questions: ${CONTACT}.`]],
];

const REFUNDS = [
  ["The short version", [
    "Paid plans are not refundable once you have paid, apart from the cases below. You can try Mirror and the previews on the free plan before you buy."]],
  ["When we do refund", [
    ["Charged twice", "If you were charged more than once for the same plan period, we refund the extra payment in full."],
    ["Paid but no access", "If your payment went through and your plan was not activated within 48 hours, and we cannot fix it, we refund the payment in full."],
    ["Where the law requires it", "If the law where you live gives you a right to a refund, we honour it."]]],
  ["Cancelling", [
    "Nothing renews automatically, so there is nothing to cancel. If you do not buy again, your plan simply ends at the end of the period you paid for. You keep access until then."]],
  ["How to ask for a refund", [
    `Write to ${CONTACT} from the email on your account. Include the payment id from your receipt and say which case above applies. We will reply as quickly as we can.`,
    "We send an approved refund to the original payment method through Razorpay or Dodo Payments. Your bank sets how long it takes to show, usually 5 to 10 working days. When we refund a payment, the access it bought ends."]],
  ["Disputes", [
    `If something looks wrong on your statement, write to us first at ${CONTACT} so we can sort it out.`]],
];

const FAQ = [
  ["What can I use for free?", [
    "Mirror is free: two short sessions about how you lead at home and at work, then colleague views. You can also try a 6-question Manager Shadow Map preview and a headline Training ROI preview. See the plans page for what the paid plans add."]],
  ["How do I pay, and does it renew by itself?", [
    "You pay once for 3, 6 or 12 months, in rupees through Razorpay if you are in India or in dollars through Dodo Payments elsewhere. Nothing renews automatically. We email you about 30 days before your plan ends so you can renew if you want."]],
  ["Can I change my plan?", [
    "You can move up at any time: the time left on your current plan is added to the new one. You cannot move down while a higher plan is active. After a plan ends, you can buy any plan."]],
  ["Can I get a refund?", [["Only in a few cases", "Double charges, payment taken without access, and where the law requires it. Read the refund and cancellation policy for the details."]]],
  ["How does Mirror work with colleagues?", [
    "You invite 3 to 5 colleagues by email. They open a private link, rate a few statements, and do not need an account. You see combined results once at least 3 have replied. Invites expire after 21 days, and we remove their email addresses 30 days after that."]],
  ["Who can see my results?", [
    "Only you. Colleagues you invite never see your answers or results."]],
  ["How do I download or delete my data?", [
    "Open Account. You can download everything we hold about you, or delete your account and data. Deleting cannot be undone."]],
  ["I am not in HR, L&D or coaching. Can I use Psyche?", [
    "You can sign up and use the free plan. The paid plans are for HR, L&D and coaching professionals."]],
  ["How do I contact you?", [`Write to ${CONTACT}. We reply as quickly as we can.`]],
];

export const termsPage = (root) => legalPage(root, { title: "Terms of service", sections: TERMS });
export const refundsPage = (root) => legalPage(root, { title: "Refund and cancellation policy", sections: REFUNDS });
export const helpPage = (root) => legalPage(root, { title: "Help", intro: `Answers to common questions. For anything else, write to ${CONTACT}.`, sections: FAQ });
