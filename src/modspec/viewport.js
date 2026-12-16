// Quality scales a 1080p pixel budget. CSS and camera framing use layout pixels.
export function viewportSizer(renderer) {
  const gl = renderer.getContext();
  const [maxWidth, maxHeight] = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const edge = Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), renderer.capabilities.maxTextureSize);
  let previousWidth = 0, previousHeight = 0;
  return (width, height, dpr, quality) => {
    if (!(width > 0 && height > 0)) return;
    const scale = Math.min(
      dpr || 1, quality,
      quality * Math.sqrt((1920 * 1080) / (width * height)),
      Math.min(maxWidth, edge) / width,
      Math.min(maxHeight, edge) / height,
    );
    const w = Math.max(1, Math.floor(width * scale));
    const h = Math.max(1, Math.floor(height * scale));
    if (previousWidth === w && previousHeight === h) return;
    // Keep the renderer pixel ratio at one. Dimensions are already physical.
    renderer.setSize(w, h, false);
    previousWidth = w;
    previousHeight = h;
  };
}
