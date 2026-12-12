// Decorative lighting based on an item's artwork and relative listed value.
// This is NOT a rarity or probability classification.
export function numericStarValue(value) {
  const digits = String(value ?? "").replace(/[^\d]/g, "")
  return digits ? Number(digits) : 0
}

export function buildDropLightTones(drops = []) {
  const valid = Array.isArray(drops) ? drops.filter((drop) => drop && drop.id) : []
  const isWarm = (drop) =>
    /^stars?[_-]/i.test(String(drop.id)) ||
    String(drop.png || "").toLowerCase() === "star" ||
    /\b(gold|golden)\b|золот/i.test(String(drop.name || ""))

  const priced = valid
    .filter((drop) => !isWarm(drop) && numericStarValue(drop.priceStars) > 0)
    .sort((a, b) => numericStarValue(b.priceStars) - numericStarValue(a.priceStars))

  // Limit the stronger light to the upper slice within each case; the backend
  // odds remain completely untouched.
  const luminousCount = priced.length >= 4 ? Math.max(1, Math.ceil(priced.length * .15)) : 0
  const luminousIds = new Set(priced.slice(0, luminousCount).map((drop) => drop.id))

  return Object.fromEntries(valid.map((drop) => [
    drop.id,
    isWarm(drop) ? "gold" : luminousIds.has(drop.id) ? "prism" : "ice",
  ]))
}
