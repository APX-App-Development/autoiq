import test from "node:test";
import assert from "node:assert/strict";
import {restore,stock} from "../src/modspec/model.js";
const read = patch => restore(JSON.stringify({...stock(),...patch}));
test("malformed builds fail before rendering or model requests",()=>{
  for (const patch of [{roughness:2},{budget:-1},{bodyAsset:{}},{bodyAsset:"preview:old"},
    {paint:["#ff0000"]},{front:null},{notes:{}},{vehicle:[]},
    {rear:{...stock().rear,asset:123}}]) assert.throws(()=>read(patch));
  assert.throws(()=>restore("{"),/Unreadable/);
});
test("part costs remain numeric and rows have distinct IDs",()=>{
  const p={id:"rim",name:"Rim",number:123,cost:0};
  for (const products of [[null],[p,p],[{...p,name:{}}],[{...p,cost:"10"}],[{...p,cost:-1}]])
    assert.throws(()=>read({products}),/saved part/);
  const products=[p,{...p,id:"unpriced",cost:null}];
  assert.deepEqual(read({products}).products,products);
});
test("older builds supply defaults instead of inheriting active settings",()=>{
  assert.deepEqual(read({bodyAsset:undefined,roughness:undefined,budget:undefined,
    vehicle:undefined,identity:undefined,notes:undefined}),stock());
});
