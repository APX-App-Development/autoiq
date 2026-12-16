export function capturePng(renderer, scene, camera, overlay) {
  const canvas = renderer.domElement;
  const gl = renderer.getContext();
  return new Promise((resolve, reject) => {
    if (gl.isContextLost() || !gl.drawingBufferWidth || !gl.drawingBufferHeight)
      throw Error("Graphics interrupted. Retry the studio before exporting.");
    const visible = overlay.visible;
    try {
      overlay.visible = false;
      renderer.render(scene, camera);
      canvas.toBlob(blob => {
        if (gl.isContextLost() || !blob?.size || blob.type !== "image/png")
          reject(Error("PNG export failed. Try a lower graphics quality."));
        else resolve(blob);
      }, "image/png");
    } finally {
      // Canvas capture snapshots synchronously before encoding in the background.
      overlay.visible = visible;
      if (visible && !gl.isContextLost()) renderer.render(scene, camera);
    }
  });
}

export function downloadPng(blob) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  try {
    link.download = "MODSPEC.png";
    link.href = url;
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
