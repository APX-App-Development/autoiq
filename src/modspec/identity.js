const fields = ["year", "make", "model", "trim"];
function normalize(key, value) {
  if (key === "year") return ["number","string"].includes(typeof value) &&
    /^(19|20)[0-9]{2}$/.test(String(value)) ? String(value) : "";
  if (typeof value !== "string" || value.length > 100) return "";
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

// Asset authors supply labels. Neither geometry nor product fitment is certified.
export function bodyStatus(car, labels) {
  if (!car) return "Select a Garage vehicle to compare body details.";
  const conflicts = [], missing = [];
  for (const key of fields) {
    const a = normalize(key, car[key]), b = normalize(key, labels?.[key]);
    if (!a || !b) missing.push(key);
    else if (a !== b) conflicts.push(key);
  }
  if (conflicts.length) return "Body mismatch · " + conflicts.join(", ");
  if (missing.length) return "Body unverified · missing " + missing.join(", ");
  return "Vehicle labels agree · geometry unverified";
}
