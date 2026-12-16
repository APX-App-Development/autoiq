// Cache per immutable mesh hierarchy, never across source and render clones.
const targets = new WeakMap();
function panels(root, name = "modspec_paint") {
  if (!root) return new Set();
  if (!targets.has(root)) {
    const found = new Map([["modspec_paint", new Set()], ["modspec_rim", new Set()]]);
    root.traverse(node => {
      if (!node.isMesh) return;
      for (const mat of [].concat(node.material || [])) {
        if (mat?.isMeshStandardMaterial) found.get(mat.name)?.add(mat);
      }
    });
    targets.set(root, found);
  }
  return targets.get(root).get(name);
}

export function canPaint(root) {
  return panels(root).size > 0;
}

export function applyFinish(root, spec) {
  for (const mat of panels(root)) {
    mat.color.set(spec.paint);
    mat.roughness = spec.roughness;
  }
}

export function canTintRim(root) {
  return panels(root, "modspec_rim").size > 0;
}

export function tintRim(root, color) {
  for (const material of panels(root, "modspec_rim")) material.color.set(color);
}
