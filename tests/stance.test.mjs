import test from "node:test";
import assert from "node:assert/strict";
import { stock } from "../src/modspec/model.js";
import { vehicle, updateStance, sameWheelMesh } from "../src/modspec/vehicle.js";

test("only stance changes bypass wheel rebuilding", () => {
  const a = stock().front;
  for (const key of Object.keys(a)) {
    assert.equal(sameWheelMesh(a, {...a,[key]:"changed"}),
      ["lift","offset","spacer","camber"].includes(key),key);
  }
});
for (const kind of ["Pickup","Coupe"]) test(kind+" retains geometry during stance edits",()=>{
  const v = stock(kind), car = vehicle(v);
  const ids = () => {
    const result = [];
    car.traverse(m => { if (m.geometry) result.push(m.geometry.uuid); });
    return result;
  };
  const original = ids();
  for (let i=0;i<100;i++) {
    v.front = {...v.front,lift:i,offset:i/2,camber:-i/25};
    v.rear = {...v.rear,spacer:i/4,lift:-i};
    updateStance(car,v);
  }
  assert.deepEqual(ids(),original);
  const fresh = vehicle(v);
  car.updateMatrixWorld(true);
  fresh.updateMatrixWorld(true);
  car.children.forEach((part,i)=>assert.deepEqual(part.matrixWorld.elements,fresh.children[i].matrixWorld.elements));
  assert.ok(car.children[0].rotation.z>0);
  assert.ok(car.children[1].position.z<0 && car.children[2].position.z>0);
});
