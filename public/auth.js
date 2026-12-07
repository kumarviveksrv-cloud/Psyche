import { CONFIG } from "./config.js";

let clerk = null;
export async function initAuth() {
  if (CONFIG.mock) { clerk = (await import("./auth-mock.js")).mockClerk; return clerk; }
  const frontendApi = atob(CONFIG.clerkKey.split("_")[2]).slice(0, -1);
  await new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.async = true; s.crossOrigin = "anonymous";
    s.dataset.clerkPublishableKey = CONFIG.clerkKey;
    s.src = `https://${frontendApi}/npm/@clerk/clerk-js@5/dist/clerk.browser.js`;
    s.onload = resolve; s.onerror = () => reject(new Error("clerk_load_failed"));
    document.head.append(s);
  });
  await window.Clerk.load();
  clerk = window.Clerk;
  return clerk;
}
export const auth = () => clerk;
export const signedIn = () => !!clerk?.user;
export const getToken = async () => (clerk?.session ? clerk.session.getToken() : null);
