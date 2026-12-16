import test from "node:test";
import assert from "node:assert/strict";
import { Mesh, Texture, MeshStandardMaterial } from "three";
import { stock } from "../src/modspec/model.js";
import { prunePreviews, releaseAssets } from "../src/modspec/cache.js";

test("current, undo, redo and saved assets survive pruning", () => {
  const ids = ["preview:a","preview:b","preview:c","saved"];
  const cache = Object.fromEntries(ids.map(id=>[id,{mesh:new Mesh()}]));
  const a = stock(), b = stock(), c = stock();
  a.bodyAsset = ids[0];
  b.front = {...b.front,asset:ids[1]};
  c.rear = {...c.rear,asset:ids[2]};
  assert.equal(prunePreviews(cache,a,[b],[c]),cache);
  const next = prunePreviews(cache,a,[b],[]);
  assert.deepEqual(Object.keys(next),[ids[0],ids[1],"saved"]);
  assert.ok(cache[ids[2]]);
});
test("shared textures and bitmaps release exactly once after final use",()=>{
  let closed=0, disposed=0, geometry=0;
  const image = {close(){closed++;}};
  const map = new Texture(image);
  map.addEventListener("dispose",()=>disposed++);
  const first = new Mesh(), second = new Mesh();
  first.geometry.addEventListener("dispose",()=>geometry++);
  first.material = [new MeshStandardMaterial({map}),new MeshStandardMaterial({map})];
  second.material = new MeshStandardMaterial({map,normalMap:new Texture(image)});
  const cache = {"preview:old":{mesh:first},saved:{mesh:second}};
  const next = prunePreviews(cache,stock(),[],[]);
  assert.deepEqual([geometry,disposed,closed],[1,0,0]);
  releaseAssets(Object.values(next));
  assert.deepEqual([geometry,disposed,closed],[1,1,1]);
});
test("models decoded after exit are disposed before insertion",async()=>{
  const {acceptDecoded}=await import("../src/modspec/cache.js");
  const owner=new AbortController(), item={mesh:new Mesh()};
  let disposed=0;
  item.mesh.geometry.addEventListener("dispose",()=>disposed++);
  assert.equal(acceptDecoded(item,owner.signal),item);
  assert.equal(disposed,0);
  owner.abort();
  assert.throws(()=>acceptDecoded(item,owner.signal),{name:"AbortError"});
  assert.equal(disposed,1);
});
