import assert from "node:assert/strict";
import test from "node:test";
import { stock, restore } from "../src/modspec/model.js";
import { snapshot, restoreAssets, modelDigest } from "../src/modspec/snapshot.js";
const sha256 = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const row = {sha256,id:"rim",slot:"wheel",revision:"1",file_uri:"private"};
const build = stock();
build.front.asset = build.rear.asset = row.id;
const saved = restore(snapshot(build,{rim:row}));
test("shared wheels pin one revision without private file data", async () => {
  assert.deepEqual(saved.assetVersions,[{sha256,id:"rim",slot:"wheel",revision:"1"}]);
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
test("same revision replacement blocked even with cached original", async () => {
  const bytes = new TextEncoder().encode("abc");
  assert.equal(await modelDigest(bytes,sha256,row),sha256);
  bytes[2]++;
  await assert.rejects(restoreAssets(saved,()=>row,async (id,meta,expected)=>{
    await modelDigest(bytes,expected,row);
    return row;
  }),/file changed/);
  await assert.rejects(modelDigest(bytes,undefined,row),/Cached model/);
});
test("legacy revision-only snapshots reopen and new saves require hashes", async () => {
  const old = structuredClone(saved);
  delete old.assetVersions[0].sha256;
  await restoreAssets(old,()=>row,()=>row);
  assert.throws(()=>snapshot(build,{rim:{...row,sha256:undefined}}),/fingerprint/);
  await assert.rejects(restoreAssets(saved,()=>row,()=>({...row,sha256:"0".repeat(64)})),/file changed/);
});
test("save survives failed refresh without a duplicate write", async()=>{
  const {saveSnapshot} = await import("../src/modspec/snapshot.js");
  const rows = [];
  const record = {name:"QA",configuration:snapshot(stock(),{})};
  const result = await saveSnapshot({create:r=>rows.push(r)},record,async()=>{throw Error("offline");});
  assert.match(result,/Snapshot saved.*Reload/);
  assert.deepEqual(rows,[record]);
  await assert.rejects(saveSnapshot({create:async()=>{throw Error("denied");}},record,()=>assert.fail()),/denied/);
});

const shell = {id:"shell",slot:"body",revision:"1",sha256,yaw:-90,raise:0.025};
const coupe = restore(snapshot({...stock(),bodyAsset:"shell"},{shell}));
test("body placement changes stop restoration before downloading unchanged files",async()=>{
  let reads=0;
  for (const diff of [{yaw:90},{raise:0},{raise:NaN}]) {
    await assert.rejects(restoreAssets(coupe,()=>({...shell,...diff}),()=>{
      reads++;
      return shell;
    }),/Current build kept/);
  }
  assert.equal(reads,0);
});
test("equivalent rotations reopen while stale cached body height fails",async()=>{
  await restoreAssets(coupe,()=>({...shell,yaw:270}),()=>shell);
  await assert.rejects(restoreAssets(coupe,()=>shell,()=>({...shell,raise:1})),/height changed/);
});
test("older snapshots still compare cached orientation to current records",async()=>{
  const legacy = structuredClone(coupe);
  delete legacy.assetVersions[0].placement;
  await restoreAssets(legacy,()=>shell,()=>shell);
  await assert.rejects(restoreAssets(legacy,()=>shell,()=>({...shell,yaw:0})),/rotation/);
});
