import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  radius,
  stock,
  mph,
  poke,
  restore,
  validate,
} from "../src/modspec/model.js";
import { vehicle, wheel, release } from "../src/modspec/vehicle.js";
import { decode } from "../src/modspec/studio.js";
import { Box3, Vector3 } from "three";
const read = (f) =>
  JSON.parse(fs.readFileSync("base44/entities/" + f + ".jsonc")).rls;
test("build owner and asset administration rules", () => {
  const b = read("ModBuild"),
    a = read("ModAsset");
  for (const op of ["read", "update", "delete"])
    assert.deepEqual(b[op], { created_by_id: "{{user.id}}" });
  for (const op of ["create", "update", "delete"])
    assert.deepEqual(a[op], { user_condition: { role: "admin" } });
  assert.equal(a.read.$or[1].$and[0]["data.published"], true);
});
test("rolling dimensions and offset sign", () => {
  const a = stock().front;
  assert.ok(Math.abs(radius(a) - 343.3) < 1e-8);
  assert.ok(Math.abs(mph(a, a) - 60) < 1e-8);
  assert.equal(poke({ ...a, spacer: 5, offset: 25 }) - poke(a), 10);
});
test("wheel meshes have distinct spoke layouts", () => {
  const shapes = [0, 1, 2].map((design) => {
    let m = wheel({ ...stock().front, design }),
      n = 0;
    m.traverse((x) => {
      if (x.geometry) n += x.geometry.attributes.position.count;
    });
    release(m);
    return (
      n +
      ":" +
      m.children
        .filter((x) => x.isGroup)
        .map((x) => x.children[0].rotation.z)
        .join(",")
    );
  });
  assert.equal(new Set(shapes).size, 3);
});
for (const kind of ["Coupe", "Pickup"])
  test(
    kind + " preserves paint, independent axles, stance and wheel anchors",
    () => {
      const v = stock(kind);
      v.paint = "#112233";
      v.front.design = 1;
      v.front.spacer = 25;
      v.rear.lift = 55;
      v.rear.camber = -4;
      const copy = restore(JSON.stringify(v));
      assert.deepEqual(copy, v);
      assert.equal(copy.rear.design, 0);
      const car = vehicle(copy);
      assert.equal(
        car.getObjectByName("paint").children[0].material.color.getHexString(),
        "112233",
      );
      assert.equal(car.children.filter((x) => x.name === "front").length, 2);
      assert.ok(
        Math.abs(
          car.children[2].position.z - car.children[4].position.z - 0.025,
        ) < 1e-6,
      );
      assert.ok(car.children[0].rotation.z < 0);
      assert.ok(car.children[4].rotation.x < 0);
      const size = new Box3().setFromObject(car).getSize(new Vector3());
      assert.ok(size.x > 4 && size.z > 1.5 && size.y > 1);
      release(car);
    },
  );
test("invalid build, invalid GLB and oversized uploads fail", () => {
  assert.throws(() => restore("{}"));
  assert.throws(() => validate(new ArrayBuffer(30)));
  assert.throws(() => validate(new ArrayBuffer(6000001)));
});
test("binary GLB loads as an independently mounted wheel; external buffer rejected", async () => {
  const doc = {
    asset: { version: "2.0" },
    buffers: [{ byteLength: 36 }],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        type: "VEC3",
        count: 3,
        min: [0, 0, 0],
        max: [1, 1, 0],
      },
    ],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [0] }],
    scene: 0,
  };
  function file() {
    let json = JSON.stringify(doc);
    while (json.length % 4) json += " ";
    let b = new ArrayBuffer(64 + json.length);
    new Uint32Array(b, 0, 5).set([
      0x46546c67,
      2,
      b.byteLength,
      json.length,
      0x4e4f534a,
    ]);
    new Uint8Array(b, 20, json.length).set(new TextEncoder().encode(json));
    new Uint32Array(b, 20 + json.length, 2).set([36, 0x004e4942]);
    new Float32Array(b, 28 + json.length).set([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    return b;
  }
  const a = await decode(file(), { slot: "wheel", id: "test" });
  assert.equal(a.mesh.userData.span, 1);
  const v = stock();
  v.front.asset = "test";
  const car = vehicle(v, a);
  assert.equal(car.children[1].children.at(-1).userData.span, 1);
  release(car);
  doc.buffers[0].uri = "external.bin";
  assert.throws(() => validate(file()));
});


test("independent body and axle assets survive attachment and serialization", async () => {
  const { assetIds, attachAsset } = await import("../src/modspec/model.js");
  const T = await import("three");
  let v = stock();
  v = { ...v, ...attachAsset(v, { id: "body1", slot: "body" }, "front", true) };
  v = { ...v, ...attachAsset(v, { id: "front1", slot: "wheel" }, "front", false) };
  v = { ...v, ...attachAsset(v, { id: "rear1", slot: "wheel" }, "rear", false) };
  assert.deepEqual(assetIds(restore(JSON.stringify(v))), ["body1", "front1", "rear1"]);
  const make = (id, slot, color) => {
    const mesh = new T.Group();
    mesh.add(new T.Mesh(new T.BoxGeometry(1,1,1), new T.MeshStandardMaterial({color})));
    mesh.userData.span = 1;
    return { id, slot, mesh, raise: 0, yaw: 0 };
  };
  const assets = { body1: make("body1","body",0x111111), front1: make("front1","wheel",0xff0000), rear1: make("rear1","wheel",0x00ff00) };
  const car = vehicle(v, assets);
  const imported = slot => car.children.find(x => x.name === slot).children.at(-1).children[0];
  assert.equal(imported("front").material.color.getHex(), 0xff0000);
  assert.equal(imported("rear").material.color.getHex(), 0x00ff00);
  assert.equal(car.children[0].children[0].children[0].material.color.getHex(), 0x111111);
  assert.notEqual(imported("front").geometry, assets.front1.mesh.children[0].geometry);
  release(car);
  for (const asset of Object.values(assets)) release(asset.mesh);
});
