import test from "node:test";
import assert from "node:assert/strict";
import { linkedParts } from "../src/modspec/catalog.js";
const part = {id:"101",name:"Rim",part_number:"A",other:"excluded"};
test("off-page links fetch by exact id and carry only planning fields",async()=>{
  const result = await linkedParts([],[],part.id,async id=>{
    assert.equal(id,part.id);
    return part;
  });
  assert.deepEqual(result.products,[{id:"101",name:"Rim",number:"A",status:"Planned",cost:null}]);
});
test("loaded and existing parts avoid redundant reads and preserve user costs",async()=>{
  const {products} = await linkedParts([],[part],part.id,assert.fail);
  products[0].cost=100;
  assert.equal((await linkedParts(products,[],part.id,assert.fail)).products,products);
});
test("missing, inaccessible and mismatched links never substitute parts",async()=>{
  for(const get of [()=>null,()=>({...part,id:"102"}),async()=>{throw Error("denied");}])
    assert.deepEqual(await linkedParts([],[],part.id,get),{products:[],unavailable:true});
});
