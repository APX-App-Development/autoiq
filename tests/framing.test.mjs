import test from "node:test";
import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { reframe } from "../src/modspec/framing.mjs";

test("quality changes leave custom camera position untouched", () => {
  const cam = new PerspectiveCamera(34, 1.2);
  cam.position.set(2, 3, -4);
  const before = cam.position.clone();
  reframe(cam, {}, 1.2);
  assert.ok(cam.position.equals(before));
});

test("portrait and back preserve panned target, orbit and relative zoom", () => {
  const cam = new PerspectiveCamera(34, 2);
  const target = new Vector3(1, 2, 3);
  const controls = { target, update() { cam.lookAt(target); } };
  cam.position.set(4, 4, -1);
  const before = cam.position.clone();
  const projection = cam.projectionMatrix.clone();
  reframe(cam, controls, 0.835);
  assert.ok(cam.position.distanceTo(new Vector3(7, 6, -5)) < 1e-9);
  assert.ok(!projection.equals(cam.projectionMatrix));
  reframe(cam, controls, 2);
  assert.ok(cam.position.distanceTo(before) < 1e-9);
  assert.ok(target.equals(new Vector3(1, 2, 3)));
  assert.ok(projection.equals(cam.projectionMatrix));
});
