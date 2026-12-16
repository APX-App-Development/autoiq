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
  let v;
  try { v = JSON.parse(s); }
  catch { throw Error("Unreadable snapshot. Current build kept."); }
  const color = value => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
  const amount = value => Number.isFinite(value) && value >= 0;
  if (
    v?.version !== 1 ||
    !["Coupe", "Pickup"].includes(v.kind) ||
    !Array.isArray(v.products) ||
    !color(v.paint) || !v.front || !v.rear
  )
    throw Error("Unsupported build");
  // Older builds can omit optional fields. Never inherit the open build's values.
  const defaults = stock(v.kind);
  for (const key of ["notes", "identity", "vehicle", "budget", "roughness", "bodyAsset"])
    v[key] ??= defaults[key];
  if (!amount(v.budget) || !amount(v.roughness) || v.roughness > 1 ||
      ["notes", "identity", "vehicle"].some(key => typeof v[key] !== "string"))
    throw Error("Invalid build settings. Current build kept.");
  const ids = new Set();
  for (const p of v.products) {
    if (typeof p?.id !== "string" || !p.id.trim() || ids.has(p.id) ||
        typeof p.name !== "string" ||
        (p.number != null && typeof p.number !== "string" && !Number.isFinite(p.number)) ||
        (p.status != null && typeof p.status !== "string") ||
        (p.cost != null && !amount(p.cost)))
      throw Error("Invalid saved part or cost. Current build kept.");
    ids.add(p.id);
  }
  for (const id of [v.bodyAsset, v.front.asset, v.rear.asset]) {
    if (id != null && (typeof id !== "string" || !id.trim() ||
        id === "preview" || id.startsWith("preview:")))
      throw Error("Invalid saved model reference. Current build kept.");
  }
  for (const a of [v.front, v.rear]) {
    for (let [k, min, max] of fields)
      if (!Number.isFinite(a[k]) || a[k] < min || a[k] > max)
        throw Error("Invalid " + k);
    if (
      ![0, 1, 2].includes(a.design) ||
      ![a.finish, a.brake].every(color)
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
export const MAX_GLB_BYTES = 20 * 1024 * 1024;
const allowedExtensions = new Set(["KHR_materials_clearcoat", "KHR_materials_ior",
  "KHR_materials_specular", "KHR_materials_sheen", "KHR_materials_transmission",
  "KHR_materials_emissive_strength", "KHR_materials_unlit", "KHR_texture_transform"]);

function imageDimensions(bytes, mime) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (mime === "image/png" && bytes.length >= 24 &&
      view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a &&
      view.getUint32(12) === 0x49484452) {
    return [view.getUint32(16), view.getUint32(20)];
  }
  if (mime === "image/jpeg" && bytes[0] === 255 && bytes[1] === 216) {
    let pos = 2;
    while (pos + 4 <= bytes.length) {
      if (bytes[pos++] !== 255) break;
      while (bytes[pos] === 255) pos++;
      const marker = bytes[pos++];
      if (marker === 0xda || marker === 0xd9 || pos + 2 > bytes.length) break;
      const len = view.getUint16(pos);
      if (len < 2 || pos + len > bytes.length) break;
      if ([0xc0,0xc1,0xc2].includes(marker) && len >= 8)
        return [view.getUint16(pos+5), view.getUint16(pos+3)];
      pos += len;
    }
  }
  throw Error("Invalid or unsupported embedded texture");
}

export function validate(buffer) {
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 28 || buffer.byteLength > MAX_GLB_BYTES)
    throw Error("Expected a complete GLB up to 20 MiB");
  const v = new DataView(buffer), u = n => v.getUint32(n, true);
  const jsonLen = u(12), binStart = 20 + jsonLen;
  if (u(0) !== 0x46546c67 || u(4) !== 2 || u(8) !== buffer.byteLength ||
      u(16) !== 0x4e4f534a || jsonLen > 2000000 || jsonLen % 4 ||
      binStart + 8 > buffer.byteLength || u(binStart+4) !== 0x004e4942 ||
      u(binStart) !== buffer.byteLength-binStart-8)
    throw Error("Expected a self-contained GLB 2.0");
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLen)));
  const binLength = u(binStart), views = doc.bufferViews || [];
  if (doc.asset?.version !== "2.0" || doc.buffers?.length !== 1 ||
      doc.buffers[0].uri !== undefined || !Number.isInteger(doc.buffers[0].byteLength) ||
      doc.buffers[0].byteLength < 1 || doc.buffers[0].byteLength > binLength ||
      [...(doc.extensionsUsed || []), ...(doc.extensionsRequired || [])].some(x => !allowedExtensions.has(x)) ||
      !doc.meshes?.length || !doc.nodes?.length || doc.nodes.length > 2000 ||
      doc.animations?.length || doc.skins?.length || !doc.accessors?.length ||
      doc.accessors.some(a => a.sparse || !Number.isInteger(a.count) || a.count < 1) ||
      doc.accessors.reduce((sum,a) => sum+a.count,0) > 3000000 ||
      views.some(b => b.buffer !== 0 || !Number.isInteger(b.byteLength) ||
        !Number.isInteger(b.byteOffset ?? 0) || (b.byteOffset ?? 0) < 0 ||
        b.byteLength < 1 || (b.byteOffset ?? 0)+b.byteLength > doc.buffers[0].byteLength))
    throw Error("Unsupported or overly complex GLB geometry");
  let pixels = 0;
  for (const image of doc.images || []) {
    const b = views[image.bufferView];
    if (image.uri !== undefined || !b || !["image/png","image/jpeg"].includes(image.mimeType))
      throw Error("Only embedded PNG/JPEG textures are supported");
    const [w,h] = imageDimensions(new Uint8Array(buffer,binStart+8+(b.byteOffset??0),b.byteLength), image.mimeType);
    pixels += w*h;
    if (!w || !h || w > 4096 || h > 4096 || pixels > 32000000)
      throw Error("Texture limit exceeded: 4096px per side, 32MP total");
  }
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
