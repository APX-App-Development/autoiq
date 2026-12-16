import { Group, Mesh, MeshBasicMaterial, TorusGeometry } from "three";

// Keep overlays outside the vehicle so they never intercept vehicle raycasts.
export function axleSelection() {
  const group = new Group();
  const ring = new Mesh(
    new TorusGeometry(1, 0.016, 6, 72),
    new MeshBasicMaterial({ color: 0xff6b18 }),
  );
  group.add(ring, ring.clone());
  group.visible = false;
  function update(car, spec, slot) {
    group.visible = false;
    if (slot !== "front" && slot !== "rear") return;
    const axle = spec[slot];
    const outside = Math.max(axle.tire / 1000, axle.width * 0.0254) / 2 + 0.012;
    let count = 0;
    for (const wheel of car.children) {
      if (wheel.name !== slot) continue;
      const marker = group.children[count++];
      marker.scale.setScalar(wheel.position.y + 0.02);
      marker.quaternion.copy(wheel.quaternion);
      marker.position.copy(wheel.position);
      marker.translateZ(outside);
    }
    group.visible = count === 2;
  }
  return { group, update };
}
