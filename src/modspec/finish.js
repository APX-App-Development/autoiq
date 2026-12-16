// Cache per immutable mesh hierarchy, never across source and render clones.
const targets = new WeakMap();
function panels(root) {
  if (!root) return [];
  if (!targets.has(root)) {
    const found = new Set();
    root.traverse(node => {
      if (!node.isMesh) return;
      for (const mat of [].concat(node.material || [])) {
        if (mat?.isMeshStandardMaterial && mat.name === "modspec_paint")
          found.add(mat);
      }
    });
    targets.set(root, [...found]);
  }
  return targets.get(root);
}

export function canPaint(root) {
  return panels(root).length > 0;
}

export function applyFinish(root, spec) {
  for (const mat of panels(root)) {
    mat.color.set(spec.paint);
    mat.roughness = spec.roughness;
  }
}
