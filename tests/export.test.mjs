import test from "node:test";
import assert from "node:assert/strict";
import { capturePng } from "../src/modspec/export.js";

function capture(visible, encode, lost=false) {
  const overlay = {visible}, frames = [];
  const renderer = {
    getContext:()=>({isContextLost:()=>lost,drawingBufferWidth:300,drawingBufferHeight:200}),
    render:()=>frames.push(overlay.visible),
    domElement:{toBlob:cb=>encode(cb,overlay.visible)}
  };
  return {result:capturePng(renderer,{}, {},overlay),overlay,frames};
}
test("export omits rings and restores selection before encoding completes",async()=>{
  const png = new Blob(["sample"],{type:"image/png"});
  const {result,overlay,frames}=capture(true,(cb,shown)=>{
    assert.equal(shown,false);
    queueMicrotask(()=>cb(png));
  });
  assert.equal(overlay.visible,true);
  assert.deepEqual(frames,[false,true]);
  assert.equal(await result,png);
});
test("failed captures restore overlays and reject empty output",async()=>{
  for(const encode of [cb=>cb(null),()=>{throw Error("encoding failed");}]) {
    const {result,overlay}=capture(true,encode);
    await assert.rejects(result,/failed/);
    assert.equal(overlay.visible,true);
  }
});
test("lost context does not render or encode",async()=>{
  const {result,frames}=capture(false,()=>assert.fail(),true);
  await assert.rejects(result,/Graphics interrupted/);
  assert.deepEqual(frames,[]);
});
