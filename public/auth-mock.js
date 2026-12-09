// Local development only. Loaded when config.js says mock:true, which only scripts/mock-server.js does.
const qs = new URLSearchParams(location.search);
const plan = qs.get("plan") || "free";
const out = qs.has("signedout");
export const mockClerk = {
  user: out ? null : { firstName: "Asha" },
  session: out ? null : { getToken: async () => `asha|${plan}|${qs.get("role") || "hr"}|${qs.get("until") || ""}` },
  mountSignIn(el) { el.textContent = "Clerk sign-in appears here."; },
  mountSignUp(el) { el.textContent = "Clerk sign-up appears here."; },
  mountUserButton(el) { el.textContent = "Asha"; },
  async signOut() {},
};
