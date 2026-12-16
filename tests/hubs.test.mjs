import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { vehicle } from "../src/modspec/vehicle.js";
import { stock } from "../src/modspec/model.js";

function render(change) {
  const mesh = new Group();
  mesh.userData.span = 2.26;
  for (const [axle,x,z] of [["front",-0.8,0.42],["rear",0.6,0.39]]) {
    for (const side of ["a","b"]) {
      const mark = new Group();
      mark.name = "modspec_" + axle + "_" + side;
      mark.position.set(x,0,side === "a" ? z : -z);
      mesh.add(mark);
    }
  }
  change(mesh);
  const v = stock();
  v.bodyAsset = "custom";
  v.front.spacer = 10;
  return vehicle(v,{custom:{mesh,slot:"body",yaw:180,raise:0}});
}
test("scaled and rotated hub pairs drive wheelbase and independent tracks", () => {
  const car = render(() => {});
  for (const part of car.children.slice(1)) {
    const front = part.name === "front";
    assert.ok(Math.abs(part.position.x - (front ? 1.6 : -1.2)) < 1e-6);
    assert.ok(Math.abs(Math.abs(part.position.z) - (front ? 0.85 : 0.78)) < 1e-6);
  }
});
test("incomplete or asymmetric rear markers invalidate both axles", () => {
  for (const change of [m => m.remove(m.children[3]), m => m.children[3].position.z += 0.2]) {
    const car = render(change);
    assert.equal(car.getObjectByName("front").position.x,1.36);
    assert.equal(car.getObjectByName("rear").position.x,-1.36);
  }
});
