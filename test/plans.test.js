import { test } from "node:test";
import assert from "node:assert";
import { hasAccess } from "../src/plans.js";
test("plan hierarchy", () => {
  assert.equal(hasAccess("free", "essential"), false);
  assert.equal(hasAccess("professional", "essential"), true);
  assert.equal(hasAccess(undefined, "free"), true);
});

test("every tool has an explicit plan", async () => {
  const { TOOL_PLAN } = await import("../src/plans.js");
  const { CALCS } = await import("../src/tools/calc/registry.js");
  const { SURVEYS } = await import("../src/tools/survey/registry.js");
  for (const k of [...Object.keys(CALCS), ...Object.keys(SURVEYS), "studio", "transferiq"]) assert.ok(["free", "essential", "professional", "team"].includes(TOOL_PLAN[k]), `${k} has no plan`);
});
test("an unknown or missing required plan denies access", () => {
  assert.equal(hasAccess("team", undefined), false);
  assert.equal(hasAccess("team", "nonsense"), false);
  assert.equal(hasAccess("free", "free"), true);
});
