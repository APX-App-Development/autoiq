import { isPreview } from "./preview.js";
import { assetIds } from "./model.js";

export function checkAsset(build, id, row, pins) {
  if (!row || row.id !== id || isPreview(id) ||
      (build.bodyAsset === id && row.slot !== "body") ||
      ([build.front.asset, build.rear.asset].includes(id) && row.slot !== "wheel"))
    throw Error("Missing or incompatible build asset");
  const revision = String(row.revision ?? "").trim();
  if (pins !== undefined && (!Array.isArray(pins) ||
      !pins.some(p => p?.id === id && p.slot === row.slot && p.revision === revision)))
    throw Error("Asset revision changed. Current build kept.");
  return { id, slot: row.slot, revision };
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
