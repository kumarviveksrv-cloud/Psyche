import { test } from "node:test";
import assert from "node:assert";
import { hasAccess } from "../src/plans.js";
test("plan hierarchy", () => {
  assert.equal(hasAccess("free", "essential"), false);
  assert.equal(hasAccess("professional", "essential"), true);
  assert.equal(hasAccess(undefined, "free"), true);
});
