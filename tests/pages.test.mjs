import test from "node:test";
import assert from "node:assert/strict";
import { createPager } from "../src/modspec/pages.js";
const rows = Array.from({length:123},(_,id)=>({id}));
test("older snapshots load past 100 with exact final page detection",async()=>{
  for (const count of [0,50,51,100,123]) {
    let state;
    const load=createPager(50,s=>state=s);
    const read=(limit,start)=>rows.slice(0,count).slice(start,start+limit);
    await load(read);
    for(let i=0;state.more && i<3;i++) await load(read,true);
    assert.deepEqual(state,{items:rows.slice(0,count),more:false});
  }
});
test("failed page retries the same offset and overlaps remain unique",async()=>{
  let state;
  const load=createPager(2,s=>state=s);
  await load(()=>rows.slice(0,3));
  const first=state;
  await assert.rejects(load(async()=>{throw Error("offline");},true),/offline/);
  assert.equal(state,first);
  await load((limit,start)=>{assert.equal(start,2);return rows.slice(1,4);},true);
  await load((limit,start)=>{assert.equal(start,4);return rows.slice(3,4);},true);
  assert.deepEqual(state.items,rows.slice(0,4));
});
test("late page cannot overwrite a newer refresh",async()=>{
  let state,finish;
  const load=createPager(2,s=>state=s);
  await load(()=>rows);
  const late=load(()=>new Promise(resolve=>{finish=resolve;}),true);
  await load(()=>[rows[10]]);
  finish(rows.slice(2,5));
  await late;
  assert.deepEqual(state,{items:[rows[10]],more:false});
});
