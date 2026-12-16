import { Vector3 } from "three";

// Read in the scaled, yaw-adjusted vehicle frame before suspension transforms.
export function hubLayout(mesh, halfLength, halfWidth) {
  const layout = {};
  mesh.updateMatrixWorld(true);
  for (const axle of ["front", "rear"]) {
    const points = [];
    for (const side of ["a", "b"]) {
      const node = mesh.getObjectByName("modspec_" + axle + "_" + side);
      if (!node) return null;
      points.push(node.getWorldPosition(new Vector3()));
    }
    const [left, right] = points.sort((a, b) => a.z - b.z);
    const x = (left.x + right.x) / 2;
    const track = (right.z - left.z) / 2;
    if (!(Math.abs(left.x - right.x) <= 0.01 &&
          Math.abs(left.z + right.z) <= 0.01 &&
          track >= halfWidth * 0.5 && track <= halfWidth * 1.3 &&
          Math.abs(x) < halfLength)) return null;
    layout[axle] = { x, track };
  }
  return layout.front.x - layout.rear.x >= halfLength ? layout : null;
}
