import test from "node:test";
import assert from "node:assert/strict";
import { Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry } from "three";
import { stock } from "../src/modspec/model.js";
import { vehicle } from "../src/modspec/vehicle.js";
import { canPaint, applyFinish } from "../src/modspec/finish.js";

test("imported finish updates cloned panels only, including material arrays", () => {
  const mesh = new Group();
  mesh.userData.span = 4;
  const panel = new MeshStandardMaterial({name:"modspec_paint"});
  const glass = new MeshStandardMaterial({name:"glass",color:0x223344});
  mesh.add(new Mesh(new BoxGeometry(), [panel, glass]));
  assert.ok(canPaint(mesh));
  const spec = {...stock(), bodyAsset:"body1",paint:"#00ff00"};
  const car = vehicle(spec,{body1:{mesh,slot:"body",yaw:0,raise:0}});
  const copy = car.children[0].children[0];
  const [paint, trim] = copy.children[0].material;
  assert.equal(paint.color.getHex(),0x00ff00);
  applyFinish(copy,{paint:"#112233",roughness:0.15});
  assert.equal(paint.color.getHex(),0x112233);
  assert.equal(paint.roughness,0.15);
  assert.equal(trim.color.getHex(),0x223344);
  assert.equal(trim.roughness,1);
  assert.equal(panel.color.getHex(),0xffffff);
  assert.equal(panel.roughness,1);
});
test("untagged, unsupported and unloaded bodies keep paint controls disabled", () => {
  assert.equal(canPaint(),false);
  assert.equal(canPaint(new Mesh(new BoxGeometry(), [
    new MeshStandardMaterial({name:"paint"}),
    new MeshBasicMaterial({name:"modspec_paint"})
  ])),false);
});
