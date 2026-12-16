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
    if (mesh.userData.hubHeights === true && Math.abs(left.y - right.y) <= 0.01 &&
        Math.max(Math.abs(left.y), Math.abs(right.y)) <= 1.5) {
      layout[axle].y = (left.y + right.y) / 2;
    }
  }
  return layout.front.x - layout.rear.x >= halfLength ? layout : null;
}

// Solve rigid body pitch against both axle heights. Keep each wheel grounded.
export function alignHubs(root, body, hubs, heights, stockRadius, raise) {
  if (!Number.isFinite(hubs?.front.y) || !Number.isFinite(hubs?.rear.y)) return;
  const {front, rear} = hubs;
  const dx = front.x - rear.x, dy = front.y - rear.y;
  const ratio = (heights[0] - heights[1]) / Math.hypot(dx, dy);
  if (Math.abs(ratio) > 1) return;
  const pitch = Math.asin(ratio) - Math.atan2(dy, dx);
  if (!Number.isFinite(pitch) || Math.abs(pitch) > Math.PI / 6) return;
  const sin = Math.sin(pitch), cos = Math.cos(pitch);
  body.rotation.z = pitch;
  body.position.y = stockRadius + heights[1] + raise - rear.x * sin - rear.y * cos;
  for (const wheel of root.children) {
    if (wheel === body) continue;
    const hub = hubs[wheel.name];
    wheel.position.x = hub.x * cos - hub.y * sin;
  }
}
