import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { decode } from "../src/modspec/studio.js";
import { vehicle } from "../src/modspec/vehicle.js";
import { stock } from "../src/modspec/model.js";

async function fixture(z, name="modspec_wheel_center") {
  const json = JSON.stringify({asset:{version:"2.0"},scene:0,scenes:[{nodes:[0]}],
    nodes:[{mesh:0,name:"rim",translation:[4,7,1],children:[1]},
      {name,translation:[0.1,-0.1,z]}],
    meshes:[{primitives:[{attributes:{POSITION:0}}]}],
    buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],
    accessors:[{bufferView:0,componentType:5126,count:3,type:"VEC3",min:[-1,-1,-0.5],max:[1,1,0.5]}]});
  const n=Math.ceil(json.length/4)*4, bytes=new ArrayBuffer(n+64);
  new Uint32Array(bytes,0,5).set([0x46546c67,2,bytes.byteLength,n,0x4e4f534a]);
  new Uint8Array(bytes,20,n).set(new TextEncoder().encode(json.padEnd(n)));
  new Uint32Array(bytes,20+n,2).set([36,0x004e4942]);
  new Float32Array(bytes,28+n).set([-1,-1,-0.5,1,-1,0.5,0,1,0]);
  const rim=await decode(bytes,{id:"rim",slot:"wheel"});
  const v=stock();
  v.front.asset=v.rear.asset="rim";
  v.front.camber=-5;
  v.rear.spacer=12;
  return vehicle(v,{rim});
}
test("nested rim centers coincide with all four transformed wheel origins",async()=>{
  const car=await fixture(0.2);
  const wheels=car.children.slice(1);
  assert.equal(wheels.length,4);
  for(const wheel of wheels) {
    const center=wheel.getObjectByName("modspec_wheel_center").getWorldPosition(new Vector3());
    assert.ok(center.distanceTo(wheel.position)<1e-6);
  }
});
test("face-only rims retain original offset",async()=>{
  const car=await fixture(0,"unrelated");
  const wheel=car.getObjectByName("rear");
  const face=wheel.getObjectByName("rim").getWorldPosition(new Vector3());
  assert.ok(Math.abs(face.distanceTo(wheel.position)-9*0.0254/2)<1e-6);
});
test("out-of-bounds rim center rejected",()=>assert.rejects(fixture(3),/rim bounds/));
