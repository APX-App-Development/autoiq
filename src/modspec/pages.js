// Offset advances by records consumed, even if a new insertion overlaps pages.
export function createPager(size, publish) {
  let offset = 0, records = new Map(), request = 0;
  return async function load(read, append = false) {
    const token = ++request;
    const start = append ? offset : 0;
    const rows = await read(size + 1, start);
    if (request !== token) return;
    const next = append ? new Map(records) : new Map();
    for (const row of rows.slice(0, size)) next.set(row.id, row);
    offset = start + Math.min(size, rows.length);
    records = next;
    publish({ items: [...next.values()], more: rows.length > size });
  };
}
