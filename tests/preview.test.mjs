import test from "node:test";
import assert from "node:assert/strict";
import { stock } from "../src/modspec/model.js";
import { snapshot } from "../src/modspec/snapshot.js";
import { previewId, promote, isPreview } from "../src/modspec/preview.js";
test("only the uploaded preview changes across undo and redo",()=>{
  const a=previewId(), b=previewId();
  assert.notEqual(a,b);
  const v=stock();
  v.front.asset=v.rear.asset=a;
  const older={...stock(),bodyAsset:b};
  const [first,second]=[older,v].map(x=>promote(x,a,"saved"));
  assert.deepEqual(first,older);
  assert.equal(second.front.asset,"saved");
  assert.equal(second.rear.asset,"saved");
  assert.equal(v.front.asset,a);
  assert.equal(promote(older,b,"body").bodyAsset,"body");
});
test("local previews cannot be persisted",()=>{
  for(const id of ["preview",previewId()]){
    assert.ok(isPreview(id));
    assert.throws(()=>snapshot({...stock(),bodyAsset:id},{[id]:{id,slot:"body",sha256:"a".repeat(64)}}),/incompatible/);
  }
});
