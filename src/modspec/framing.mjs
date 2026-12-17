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

// Keep camera state independent of the WebGL context and its disposed scene.
export function captureView(cam, controls, kind) {
  return {
    kind, aspect: cam.aspect,
    position: cam.position.clone(),
    target: controls.target.clone(),
  };
}

export function recoverView(cam, controls, kind, saved) {
  if (!saved || saved.kind !== kind) return false;
  controls.target.copy(saved.target);
  cam.position.copy(saved.position).sub(saved.target)
    .multiplyScalar(aspectScale(cam.aspect) / aspectScale(saved.aspect))
    .add(saved.target);
  controls.update();
  return true;
}
