export const axle = {
  asset: null,
  design: 0,
  diameter: 19,
  width: 9,
  tire: 255,
  ratio: 40,
  offset: 30,
  spacer: 0,
  camber: 0,
  finish: "#a0a5af",
  brake: "#ed4020",
  lift: 0,
};
export function stock(kind = "Coupe") {
  const spec =
    kind === "Pickup"
      ? { ...axle, diameter: 20, width: 10, tire: 285, ratio: 60 }
      : axle;
  return {
    version: 1,
    bodyAsset: null,
    kind,
    paint: "#ff590e",
    roughness: 0.24,
    front: { ...spec },
    rear: { ...spec },
    vehicle: "",
    products: [],
    notes: "",
    budget: 0,
    identity: "",
  };
}
export const radius = (a) => a.diameter * 12.7 + (a.tire * a.ratio) / 100;
export const poke = (a) => a.width * 12.7 - a.offset + a.spacer;
export const mph = (a, b) => (60 * radius(a)) / radius(b);
export function restore(s) {
  const v = JSON.parse(s);
  if (
    v.version !== 1 ||
    !["Coupe", "Pickup"].includes(v.kind) ||
    !Array.isArray(v.products) ||
    !/^#[0-9a-f]{6}$/i.test(v.paint)
  )
    throw Error("Unsupported build");
  for (const a of [v.front, v.rear]) {
    for (let [k, min, max] of fields)
      if (!Number.isFinite(a[k]) || a[k] < min || a[k] > max)
        throw Error("Invalid " + k);
    if (
      ![0, 1, 2].includes(a.design) ||
      ![a.finish, a.brake].every((c) => /^#[0-9a-f]{6}$/i.test(c))
    )
      throw Error("Invalid wheel");
  }
  return v;
}
export const fields = [
  ["diameter", 15, 26, 1, "Rim Ø", "in"],
  ["width", 6, 14, 0.5, "Rim width", "in"],
  ["tire", 185, 385, 5, "Tire width", "mm"],
  ["ratio", 20, 80, 5, "Aspect", "%"],
  ["offset", -60, 80, 1, "Offset", "mm"],
  ["spacer", 0, 60, 1, "Spacer", "mm"],
  ["camber", -12, 6, 0.5, "Camber", "°"],
  ["lift", -100, 200, 5, "Ride height", "mm"],
];
export function validate(buffer) {
  if (buffer.byteLength < 24 || buffer.byteLength > 500000)
    throw Error("Expected a complete GLB up to 500 KB");
  const v = new DataView(buffer),
    u = (n) => v.getUint32(n, true);
  if (
    u(0) !== 0x46546c67 ||
    u(4) !== 2 ||
    u(8) !== buffer.byteLength ||
    u(16) !== 0x4e4f534a ||
    u(12) > 1000000
  )
    throw Error("Expected GLB 2.0");
  const doc = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 20, u(12))),
  );
  if (
    doc.buffers?.length !== 1 ||
    doc.buffers[0].uri !== undefined ||
    doc.images?.length ||
    doc.extensionsUsed?.length ||
    !doc.meshes?.length ||
    !doc.nodes?.length ||
    doc.nodes.length > 500 ||
    doc.animations?.length ||
    doc.skins?.length ||
    !doc.accessors?.length ||
    doc.accessors.some(
      (a) => a.sparse || !Number.isInteger(a.count) || a.count < 1,
    ) ||
    doc.accessors.reduce((s, a) => s + a.count, 0) > 1500000
  )
    throw Error(
      "Use a small, self-contained static GLB without textures or extensions",
    );
  return doc;
}


// Asset IDs are independent of the rendered scene and persisted in builds.
export function assetIds(v) {
  return [...new Set([v.bodyAsset, v.front.asset, v.rear.asset].filter(Boolean))];
}
export function attachAsset(v, item, side, both) {
  if (item.slot === "body") return { bodyAsset: item.id };
  if (item.slot !== "wheel") throw Error("Unsupported asset slot");
  return Object.fromEntries((both ? ["front", "rear"] : [side]).map(k =>
    [k, { ...v[k], asset: item.id }]));
}
