import test from "node:test";
import assert from "node:assert/strict";
import { decode } from "../src/modspec/studio.js";
import { bodyStatus } from "../src/modspec/identity.js";
const car = {year:2011,make:"Chevrolet",model:"Camaro",trim:"2SS"};
test("synthetic triangle GLB carries scene labels only for bodies", async () => {
  const doc = {asset:{version:"2.0"},scene:0,scenes:[{nodes:[0],extras:{modspecVehicle:car}}],
    nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0}}]}],
    buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],
    accessors:[{bufferView:0,componentType:5126,count:3,type:"VEC3",min:[0,0,0],max:[1,1,0]}]};
  const json = JSON.stringify(doc), n = Math.ceil(json.length/4)*4;
  const bytes = new ArrayBuffer(n+64);
  new Uint32Array(bytes,0,5).set([0x46546c67,2,bytes.byteLength,n,0x4e4f534a]);
  new Uint8Array(bytes,20,n).set(new TextEncoder().encode(json.padEnd(n)));
  new Uint32Array(bytes,20+n,2).set([36,0x004e4942]);
  new Float32Array(bytes,28+n).set([0,0,0,1,0,0,0,1,0]);
  assert.deepEqual((await decode(bytes,{slot:"body"})).bodyLabels,car);
  assert.equal((await decode(bytes,{slot:"wheel"})).bodyLabels,undefined);
});
test("label agreement never verifies geometry",()=>{
  assert.match(bodyStatus(car,{...car,year:"2011",trim:" 2ss "}),/agree .*unverified/);
  assert.match(bodyStatus(car,{year:2012,trim:"SS"}),/mismatch .*year, trim/);
  assert.match(bodyStatus(car,{...car,trim:null}),/missing trim/);
  assert.match(bodyStatus(car),/missing year/);
  assert.match(bodyStatus(null,car),/Select/);
});
