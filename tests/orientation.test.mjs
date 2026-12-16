import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import { decode } from "../src/modspec/studio.js";
import { vehicle } from "../src/modspec/vehicle.js";
import { stock } from "../src/modspec/model.js";

// Offset reference triangle with a 2:1 length-to-width ratio along Z.
function fixture() {
  const json = JSON.stringify({asset:{version:"2.0"},scene:0,scenes:[{nodes:[0]}],
    nodes:[{mesh:0,translation:[7,3,-8]}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],
    buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],
    accessors:[{bufferView:0,componentType:5126,count:3,type:"VEC3",min:[0,0,0],max:[2,1,4]}]});
  const n = Math.ceil(json.length/4)*4;
  const bytes = new ArrayBuffer(n+64);
  new Uint32Array(bytes,0,5).set([0x46546c67,2,bytes.byteLength,n,0x4e4f534a]);
  new Uint8Array(bytes,20,n).set(new TextEncoder().encode(json.padEnd(n)));
  new Uint32Array(bytes,20+n,2).set([36,0x004e4942]);
  new Float32Array(bytes,28+n).set([0,0,0,2,1,0,0,0,4]);
  return bytes;
}
for (const yaw of [90,-90,450,0,180]) test("body scaling and centering at " + yaw, async () => {
  const item = await decode(fixture(),{slot:"body",yaw,id:"car",raise:0.1});
  const car = vehicle({...stock(),bodyAsset:"car"},{car:item});
  const box = new Box3().setFromObject(car.children[0],true);
  const size = box.getSize(new Vector3()), center = box.getCenter(new Vector3());
  assert.ok(Math.abs(size.x-4.52)<1e-6);
  assert.ok(Math.hypot(center.x,center.z)<1e-6);
  assert.ok(Math.abs(box.min.y-0.1)<1e-6);
  assert.equal(item.mesh.rotation.y,0);
});
test("invalid rotation rejected",async()=>{
  await assert.rejects(decode(fixture(),{slot:"body",yaw:Infinity}),/rotation/);
});
