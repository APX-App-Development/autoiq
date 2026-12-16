// A catalog association identifies a planning record only. Never infer fitment.
export async function linkedParts(products, parts, id, get) {
  if (!id || products.some(p => p.id === id)) return { products };
  let row = parts.find(p => p.id === id);
  if (!row) {
    try { row = await get(id); }
    catch { return { products, unavailable: true }; }
  }
  if (row?.id !== id || typeof row.name !== "string" || !row.name.trim())
    return { products, unavailable: true };
  return { products: [...products, {
    id, name: row.name, number: row.part_number, status: "Planned", cost: null,
  }] };
}
