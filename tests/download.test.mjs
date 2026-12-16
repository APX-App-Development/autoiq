import test from "node:test";
import assert from "node:assert/strict";
import { readAsset } from "../src/modspec/storage.js";

const row = {file_uri:"private/test.glb"};
test("late authorization cannot start a download after timeout", async t => {
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  const fetch = t.mock.method(globalThis,"fetch",async () => new Response());
  await assert.rejects(readAsset({CreateFileSignedUrl:()=>pending},row,15),/stalled/);
  resolve({signed_url:"https://example.invalid"});
  await Promise.resolve();
  assert.equal(fetch.mock.callCount(),0);
});
test("stalled stream aborts and releases reader", async t => {
  let cancelled = false, stream;
  const core = {CreateFileSignedUrl:async()=>({signed_url:"https://example.invalid"})};
  t.mock.method(globalThis,"fetch",async (_, {signal}) => {
    stream = new ReadableStream({
      start(c) {
        c.enqueue(new Uint8Array(2));
        signal.addEventListener("abort",()=>{ cancelled=true; c.error(signal.reason); });
      }
    });
    return new Response(stream);
  });
  await assert.rejects(readAsset(core,row,40),/stalled/);
  assert.ok(cancelled);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(stream.locked, false);
});
test("leaving during signing blocks late and subsequent transfers", async t => {
  const owner = new AbortController();
  let finish;
  const signing = new Promise(resolve => {finish=resolve;});
  const core = {CreateFileSignedUrl:()=>signing};
  const fetch = t.mock.method(globalThis,"fetch",async()=>new Response());
  const read = () => readAsset(core,row,45000,owner.signal);
  const pending = read();
  owner.abort();
  await assert.rejects(pending,{name:"AbortError"});
  finish({signed_url:"https://example.invalid"});
  await assert.rejects(read(),{name:"AbortError"});
  assert.equal(fetch.mock.callCount(),0);
});
test("navigation abort reaches an active network request",async t=>{
  const owner = new AbortController();
  const core = {CreateFileSignedUrl:async()=>({signed_url:"https://example.invalid"})};
  let request;
  t.mock.method(globalThis,"fetch",(_, {signal})=>{
    request=signal;
    return new Promise((_,reject)=>signal.addEventListener("abort",()=>reject(signal.reason)));
  });
  const pending = readAsset(core,row,45000,owner.signal);
  await Promise.resolve();
  owner.abort();
  await assert.rejects(pending,{name:"AbortError"});
  assert.equal(request.aborted,true);
});
