import { h, mount } from "../dom.js";
import { auth } from "../auth.js";

export function authView(kind) {
  return (root) => {
    const box = h("div", { class: "auth-box" });
    mount(root, h("div", { class: "stack" }, h("h1", { class: "visually-hidden" }, kind === "up" ? "Create your account" : "Sign in"), box));
    if (kind === "up") auth().mountSignUp(box, { signInUrl: "/sign-in", forceRedirectUrl: "/dashboard" });
    else auth().mountSignIn(box, { signUpUrl: "/sign-up", forceRedirectUrl: "/dashboard" });
    return kind === "up" ? "Create account" : "Sign in";
  };
}
