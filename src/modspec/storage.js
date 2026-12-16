import { MAX_GLB_BYTES, validate } from "./model.js";

export async function readAsset(core, row, idleMs = 45000, lifetime) {
  if (lifetime?.aborted) throw lifetime.reason;
  if (row.file_uri) {
    return download(core, row, idleMs, lifetime);
  }
  if (!row.payload || row.payload.length > Math.ceil(MAX_GLB_BYTES/3)*4)
    throw Error("Missing or oversized legacy asset");
  const bytes = Uint8Array.from(atob(row.payload), c => c.charCodeAt(0));
  validate(bytes.buffer);
  return bytes.buffer;
}

export async function uploadAsset(core, file) {
  validate(await file.arrayBuffer());
  const { file_uri } = await core.UploadPrivateFile({ file });
  if (!file_uri) throw Error("Private asset upload failed");
  return { file_uri, byte_size: file.size };
}

// The signing SDK may not accept cancellation. Stop late replies before fetch.
async function download(core, row, idleMs, lifetime) {
  const controller = new AbortController();
  const { signal } = controller;
  const cancel = () => controller.abort(lifetime.reason);
  lifetime?.addEventListener("abort", cancel, { once: true });
  let timer;
  const deadline = new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
  function reset() {
    clearTimeout(timer);
    if (!signal.aborted) timer = setTimeout(() => {
      controller.abort(Error("Model download stalled. Check your connection and retry."));
    }, idleMs);
  }
  async function transfer() {
    const { signed_url } = await core.CreateFileSignedUrl({ file_uri: row.file_uri, expires_in: 300 });
    if (!signed_url) throw Error("Asset download authorization unavailable");
    if (signal.aborted) throw signal.reason;
    reset();
    const res = await fetch(signed_url, { credentials: "omit", signal });
    reset();
    if (!res.ok || !res.body) throw Error("Asset file unavailable");
    const reader = res.body.getReader(), chunks = [];
    let size = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        reset();
        size += value.byteLength;
        if (size > MAX_GLB_BYTES) throw Error("Asset exceeds 20 MiB");
        chunks.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    if (row.byte_size && size !== row.byte_size) throw Error("Incomplete asset download");
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    validate(bytes.buffer);
    return bytes.buffer;
  }
  reset();
  try {
    return await Promise.race([transfer(), deadline]);
  } finally {
    lifetime?.removeEventListener("abort", cancel);
    clearTimeout(timer);
  }
}
