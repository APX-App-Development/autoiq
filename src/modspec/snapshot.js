import { assetIds } from "./model.js";

export function checkAsset(build, id, row, pins) {
  if (!row || row.id !== id || id === "preview" ||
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
  const assetVersions = assetIds(build).map(id => checkAsset(build, id, loaded[id]));
  return JSON.stringify({ ...build, assetVersions });
}

export async function restoreAssets(build, getRow, fetchMesh) {
  const ids = assetIds(build);
  const rows = await Promise.all(ids.map(id => getRow(id)));
  const pins = ids.map((id,i) => checkAsset(build,id,rows[i],build.assetVersions));
  await Promise.all(ids.map(async (id,i) => {
    checkAsset(build,id,await fetchMesh(id, rows[i]),pins);
  }));
}
