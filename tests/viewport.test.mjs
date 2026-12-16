import test from "node:test";
import assert from "node:assert/strict";
import { viewportSizer } from "../src/modspec/viewport.js";

function fixture(limits = [16384,16384], edge = 16384) {
  const calls = [];
  const resize = viewportSizer({
    capabilities:{maxTextureSize:8192},
    getContext:()=>({MAX_VIEWPORT_DIMS:1, MAX_RENDERBUFFER_SIZE:2,
      getParameter:key=>key === 1 ? limits : edge}),
    setSize:(...args)=>calls.push(args)
  });
  return {calls, resize};
}
test("portrait DPR capped, hidden and identical sizes skip allocation",()=>{
  const {resize,calls}=fixture();
  resize(0,844,3,2);
  resize(390,844,3,2);
  resize(390,844,3,2);
  resize(390,844,1,2);
  assert.deepEqual(calls,[[780,1688,false],[390,844,false]]);
});
test("large surfaces stay within quality budgets",()=>{
  const {resize,calls}=fixture();
  for (const q of [0.75,1.45,2]) resize(7680,4320,3,q);
  assert.deepEqual(calls,[[1440,810,false],[2784,1566,false],[3840,2160,false]]);
});
test("hardware viewport and renderbuffer limits preserve aspect",()=>{
  const {resize,calls}=fixture([2048,1024],1536);
  resize(2000,1000,2,2);
  resize(1000,2000,2,2);
  assert.deepEqual(calls,[[1536,768,false],[512,1024,false]]);
});
