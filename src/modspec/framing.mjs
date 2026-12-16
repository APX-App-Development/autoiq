export const aspectScale = aspect => Math.max(1, 1.67 / aspect);

// Preserve the user's orbit, pan and relative zoom across viewport changes.
export function reframe(cam, controls, aspect) {
  if (cam.aspect !== aspect) {
    const ratio = aspectScale(aspect) / aspectScale(cam.aspect);
    cam.position.sub(controls.target).multiplyScalar(ratio).add(controls.target);
    cam.aspect = aspect;
    cam.updateProjectionMatrix();
    controls.update(); // Apply orbit distance limits.
  }
}
