import test from "node:test";
import assert from "node:assert/strict";
import { editTracker } from "../src/modspec/edits.js";
import { restoreAssets } from "../src/modspec/snapshot.js";
import { stock } from "../src/modspec/model.js";

test("a delayed model cannot overwrite a later edit or undo",async()=>{
  const edits=editTracker(), started=edits.capture();
  const next={...stock(),bodyAsset:"shell"};
  let active=stock(), finish;
  const pending=new Promise(resolve=>{finish=resolve;});
  const load=async()=>{
    await restoreAssets(next,()=>pending,(_,row)=>row);
    started.check();
    active=next;
  };
  const result=load();
  active.paint="#0000ff";
  edits.changed();
  edits.changed();
  finish({id:"shell",slot:"body",revision:"1"});
  await assert.rejects(result,/Newer edits kept/);
  assert.equal(active.paint,"#0000ff");
  assert.equal(active.bodyAsset,null);
});
test("a fresh retry succeeds while older save confirmations stay stale",()=>{
  const edits=editTracker(), save=edits.capture();
  edits.changed();
  const retry=edits.capture();
  assert.equal(save.current(),false);
  assert.equal(retry.current(),true);
  assert.doesNotThrow(retry.check);
});
