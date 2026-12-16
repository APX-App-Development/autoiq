import test from "node:test";
import assert from "node:assert/strict";
import { tapTracker } from "../src/modspec/tap.mjs";
const p = { pointerId: 1, isPrimary: true, button: 0, clientX: 0, clientY: 0 };
const second = { ...p, pointerId: 2, isPrimary: false };
for (const [name, action] of Object.entries({
  pinch: t => t.down(second),
  cancel: t => t.cancel(),
  orbit: t => t.move({...p, clientX: 7}),
  mismatched: t => assert.equal(t.up(second), false),
})) test(name + " suppresses selection until a fresh tap", () => {
  const t = tapTracker();
  t.down(p);
  action(t);
  assert.equal(t.up(p), false);
  assert.equal(t.up(second), false);
  t.down(p);
  assert.equal(t.up({...p, clientY: 4}), true);
  assert.equal(t.up(p), false);
});
