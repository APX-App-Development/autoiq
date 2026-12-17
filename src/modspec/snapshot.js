import { isPreview } from "./preview.js";
import { assetIds } from "./model.js";

export function checkAsset(build, id, row, pins) {
  if (!row || row.id !== id || isPreview(id) ||
      (build.bodyAsset === id && row.slot !== "body") ||
      ([build.front.asset, build.rear.asset].includes(id) && row.slot !== "wheel"))
    throw Error("Missing or incompatible build asset");
  const revision = String(row.revision ?? "").trim();
  const expected = Array.isArray(pins) && pins.find(p => p?.id === id);
  if (pins !== undefined && (!expected || expected.slot !== row.slot || expected.revision !== revision))
    throw Error("Asset revision changed. Current build kept.");
  const pin = { id, slot: row.slot, revision };
  if (row.slot === "body") {
    const yaw = row.yaw ?? 0, raise = row.raise ?? 0;
    if (!Number.isFinite(yaw) || !Number.isFinite(raise))
      throw Error("Invalid model placement. Current build kept.");
    const angle = yaw % 360;
    pin.placement = { yaw: angle < 0 ? angle + 360 : angle || 0, raise };
    // Pre-placement snapshots can only compare the current record to its cache.
    if (expected?.placement !== undefined &&
        (expected.placement?.yaw !== pin.placement.yaw || expected.placement?.raise !== raise))
      throw Error("Body rotation or height changed. Current build kept.");
  }
  return pin;
}

export function snapshot(build, loaded) {
  const assetVersions = assetIds(build).map(id => {
    const pin = checkAsset(build, id, loaded[id]);
    const sha256 = loaded[id].sha256;
    if (!/^[a-f0-9]{64}$/.test(sha256)) throw Error("Missing model fingerprint");
    return { ...pin, sha256 };
  });
  return JSON.stringify({ ...build, assetVersions });
}

export async function restoreAssets(build, getRow, fetchMesh) {
  const ids = assetIds(build);
  const rows = await Promise.all(ids.map(id => getRow(id)));
  const pins = ids.map((id,i) => checkAsset(build,id,rows[i],build.assetVersions));
  await Promise.all(ids.map(async (id,i) => {
    const expected = build.assetVersions?.find(p => p?.id === id)?.sha256;
    const mesh = await fetchMesh(id, rows[i], expected);
    checkAsset(build,id,mesh,pins);
    if (expected !== undefined && mesh.sha256 !== expected) throw Error("Model file changed");
  }));
}

export async function modelDigest(bytes, expected, cached) {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  const hash = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
  if (expected !== undefined && hash !== expected)
    throw Error("Model file changed since this build was saved. Current build kept.");
  if (cached && cached.sha256 !== hash)
    throw Error("Cached model differs from storage. Reload the garage before reopening.");
  return hash;
}

// A failed list refresh must never invite a duplicate create.
export async function saveSnapshot(entity, record, refresh) {
  await entity.create(record);
  try {
    await refresh();
    return "Snapshot saved";
  } catch {
    return "Snapshot saved. Reload the garage to refresh the list.";
  }
}
