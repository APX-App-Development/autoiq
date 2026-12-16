import assert from "node:assert/strict";
import test from "node:test";
import { stock, restore } from "../src/modspec/model.js";
import { snapshot, restoreAssets } from "../src/modspec/snapshot.js";
const row = {id:"rim",slot:"wheel",revision:"1",file_uri:"private"};
const build = stock();
build.front.asset = build.rear.asset = row.id;
const saved = restore(snapshot(build,{rim:row}));
test("shared wheels pin one revision without private file data", async () => {
  assert.deepEqual(saved.assetVersions,[{id:"rim",slot:"wheel",revision:"1"}]);
  let count = 0;
  await restoreAssets(saved,()=>row,()=>{count++;return row;});
  assert.equal(count,1);
});
test("changed revision or wrong slot stops before decoding", async () => {
  let called = false;
  for (const diff of [{revision:"2"},{slot:"body"},{id:"other"}])
    await assert.rejects(restoreAssets(saved,()=>({...row,...diff}),()=>{called=true;}));
  assert.equal(called,false);
});
test("stale cache fails while legacy builds accept matching slots",async () => {
  await assert.rejects(restoreAssets(saved,()=>row,()=>({...row,revision:"0"})),/revision/);
  await restoreAssets(build,()=>row,()=>row);
  assert.throws(()=>snapshot(build,{}),/Missing/);
});
