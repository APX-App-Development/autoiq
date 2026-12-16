import test from "node:test";
import assert from "node:assert/strict";
import { Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry } from "three";
import { stock } from "../src/modspec/model.js";
import { vehicle } from "../src/modspec/vehicle.js";
import { canPaint, applyFinish, canTintRim } from "../src/modspec/finish.js";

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

test("shared wheel asset supports independent front and rear tints", () => {
  const mesh = new Group();
  mesh.userData.span = 1;
  const rim = new MeshStandardMaterial({name:"modspec_rim",roughness:0.4});
  const trim = new MeshStandardMaterial({name:"modspec_paint"});
  const face = new Mesh(new BoxGeometry(), [rim,trim]);
  face.name = "testFace";
  mesh.add(face);
  assert.ok(canTintRim(mesh));
  const spec = stock();
  spec.front = {...spec.front,asset:"same",finish:"#ff0000"};
  spec.rear = {...spec.rear,asset:"same",finish:"#0000ff"};
  const car = vehicle(spec,{same:{mesh,slot:"wheel"}});
  const wheels = car.children.filter(m => ["front","rear"].includes(m.name));
  assert.equal(wheels.length,4);
  for (const wheel of wheels) {
    const [paint,other] = wheel.getObjectByName("testFace").material;
    assert.equal(paint.color.getHex(),wheel.name === "front" ? 0xff0000 : 0xff);
    assert.equal(paint.roughness,0.4);
    assert.equal(other.color.getHex(),0xffffff);
  }
  assert.equal(rim.color.getHex(),0xffffff);
});
test("untagged wheels retain their authored color", () => {
  assert.equal(canTintRim(new Mesh(new BoxGeometry(),new MeshStandardMaterial())),false);
  assert.equal(canTintRim(null),false);
});
