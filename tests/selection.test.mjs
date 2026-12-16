import test from "node:test";
import assert from "node:assert/strict";
import { stock } from "../src/modspec/model.js";
import { vehicle, release, updateStance } from "../src/modspec/vehicle.js";
import { axleSelection } from "../src/modspec/selection.js";

test("both markers follow their outward wheel faces through stance changes", () => {
  const spec = stock(), car = vehicle(spec);
  const {group,update} = axleSelection();
  const geo = group.children[0].geometry;
  for (let i=0;i<100;i++) {
    const slot = i%2 ? "front" : "rear";
    spec[slot] = {...spec[slot], camber:-i/25, spacer:i/4};
    updateStance(car,spec);
    update(car,spec,slot);
    assert.ok(group.visible);
    const wheels = car.children.filter(m => m.name === slot);
    group.children.forEach((marker,j) => {
      const wheel = wheels[j];
      assert.equal(marker.geometry,geo);
      assert.ok(marker.quaternion.equals(wheel.quaternion));
      assert.equal(marker.scale.x,wheel.position.y+0.02);
      assert.ok(Math.abs(marker.position.z)>Math.abs(wheel.position.z));
      assert.equal(marker.position.x,wheel.position.x);
    });
  }
  update(car,spec,null);
  assert.equal(group.visible,false);
  let disposed = 0;
  geo.addEventListener("dispose",()=>disposed++);
  release(group);
  assert.equal(disposed,1);
});
