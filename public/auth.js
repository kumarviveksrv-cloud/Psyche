import { CONFIG } from "./config.js";

let clerk = null;
export async function initAuth() {
  if (CONFIG.mock) { clerk = (await import("./auth-mock.js")).mockClerk; return clerk; }
  const frontendApi = atob(CONFIG.clerkKey.split("_")[2]).slice(0, -1);
  const load = (src) => new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.async = true; s.crossOrigin = "anonymous";
    s.dataset.clerkPublishableKey = CONFIG.clerkKey;
    s.src = src;
    s.onload = resolve; s.onerror = () => reject(new Error("clerk_load_failed"));
    document.head.append(s);
  });
  // Clerk Core 3 ships its sign-in and sign-up UI as a separate script.
  await load(`https://${frontendApi}/npm/@clerk/ui@1/dist/ui.browser.js`);
  await load(`https://${frontendApi}/npm/@clerk/clerk-js@6/dist/clerk.browser.js`);
  await window.Clerk.load({ ui: { ClerkUI: window.__internal_ClerkUICtor } });
  clerk = window.Clerk;
  return clerk;
}
export const auth = () => clerk;
export const signedIn = () => !!clerk?.user;
export const getToken = async () => (clerk?.session ? clerk.session.getToken() : null);
