import { assetIds } from "./model.js";
import { isPreview } from "./preview.js";

function resources(items) {
  const objects = new Set(), images = new Set();
  for (const item of items) {
    item.mesh.traverse(node => {
      if (node.geometry) objects.add(node.geometry);
      for (const material of [].concat(node.material || [])) {
        if (!material || objects.has(material)) continue;
        objects.add(material);
        for (const value of Object.values(material)) {
          if (!value?.isTexture) continue;
          objects.add(value);
          if (typeof value.image?.close === "function") images.add(value.image);
        }
      }
    });
  }
  return { objects, images };
}

// Only cache owners may close bitmaps. Render clones share texture sources.
export function releaseAssets(removed, retained = []) {
  const unused = resources(removed), live = resources(retained);
  for (const object of unused.objects) if (!live.objects.has(object)) object.dispose();
  for (const image of unused.images) if (!live.images.has(image)) image.close();
}

export function prunePreviews(cache, current, past, future) {
  const previews = Object.keys(cache).filter(isPreview);
  if (!previews.length) return cache;
  const keep = new Set([current, ...past, ...future].flatMap(assetIds));
  const expired = previews.filter(id => !keep.has(id));
  if (!expired.length) return cache;
  const next = { ...cache };
  for (const id of expired) delete next[id];
  releaseAssets(expired.map(id => cache[id]), Object.values(next));
  return next;
}

// GLTFLoader cannot interrupt a parse already in progress.
export function acceptDecoded(item, signal) {
  if (signal.aborted) {
    releaseAssets([item]);
    throw signal.reason;
  }
  return item;
}
