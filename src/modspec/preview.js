export const isPreview = id => id === "preview" ||
  (typeof id === "string" && id.startsWith("preview:"));

export function previewId() {
  return "preview:" + crypto.randomUUID();
}

export function promote(build, local, saved) {
  if (!isPreview(local) || !saved || isPreview(saved)) throw Error("Invalid draft ID");
  const axle = a => a.asset === local ? {...a, asset:saved} : a;
  return {
    ...build,
    bodyAsset: build.bodyAsset === local ? saved : build.bodyAsset,
    front: axle(build.front),
    rear: axle(build.rear),
  };
}
