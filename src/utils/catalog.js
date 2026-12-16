import { covers, inviteCase } from "../data/cases.js"

export function mergeCatalog(data) {
  if (!data?.version || !Array.isArray(data.cases)) throw new Error("Missing catalogue")
  const result = {}
  for (const entry of [...data.cases, inviteCase]) {
    const cover = covers[entry.id]
    if (!cover || !Number.isInteger(entry.price) || !Array.isArray(entry.drops)) continue
    const drops = entry.drops.filter(drop => drop.id && Number.isFinite(drop.chance) && drop.chance >= 0 && drop.png)
    if (!drops.length || drops.length !== entry.drops.length || !drops.some(drop => drop.chance > 0)) continue
    const [name, file, tone] = cover
    result[entry.id] = {
      ...entry, name, tone, image: "/orbit/" + file, drops,
      version: data.version, free: entry.type === "invite" || entry.type === "subscription",
    }
  }
  if (Object.keys(result).length < 2) throw new Error("Empty catalogue")
  return result
}

export function displayDrop(drop) {
  return drop.png === "star"
    ? Number(drop.priceStars).toLocaleString("ru-RU") + " Stars"
    : drop.name
}

export function pickDemo(drops, random = Math.random) {
  const eligible = drops.filter(drop => drop.chance > 0)
  if (!eligible.length) return null
  let target = random() * eligible.reduce((sum, d) => sum + d.chance, 0)
  for (const d of eligible) {
    target -= d.chance
    if (target < 0) return d
  }
  return eligible.at(-1)
}

// The confirmed inventory item must still render if the local catalogue
// changed while the request was in flight.
export function confirmedDrop(item, drops) {
  if (!item?.dropId || !item.id) throw new Error("Missing item confirmation")
  const local = drops.find(drop => drop.id === item.dropId)
  return {
    ...local,
    id: item.dropId,
    inventoryId: item.id,
    name: item.dropName || local?.name || "Предмет в инвентаре",
    priceStars: item.priceStars ?? local?.priceStars,
    priceGems: item.priceGems,
    png: item.png || local?.png,
    lottie: item.lottie || local?.lottie,
  }
}


// Retain the full catalogue label on the result. In a compact grid the
// model or collectible name is enough if it uniquely identifies the item.
const shortNames = {
  "Snoop Cigar Space Wrap": "Space Wrap",
  "Bow Tie Singularity": "Bow Tie",
  "Witch Hat Nebula Mist": "Witch Hat",
  "Input Key Black Hole": "Input Key",
}

export function shortDrop(drop) {
  const full = displayDrop(drop)
  return shortNames[full] || full.replace(/^Clover Pin /, "")
}


// A value-based, per-case rarity *label*, never a probability or a prize weight.
// A 0-weight item must remain explicitly unavailable to win.
export function priceRarity(drop, drops) {
  const price = Math.max(0, Number(drop?.priceStars) || 0)
  const values = (drops || []).map(d => Number(d?.priceStars)).filter(n => Number.isFinite(n) && n > 0)
  if (!values.length) return "Коллекционный"
  const lower = values.filter(value => value < price).length
  const relative = lower / Math.max(1, values.length - 1)
  if (relative >= .9) return "Эксклюзивный"
  if (relative >= .7) return "Легендарный"
  if (relative >= .4) return "Редкий"
  if (relative >= .2) return "Необычный"
  return "Обычный"
}


/**
 * A per-case, price-only display INDEX, NOT winning odds.
 * All items participate, even the items with a real server weight of zero.
 * Normalizing inverse item values gives an intuitive 100%-scale comparison.
 * Never pass this number to pickDemo, payments, or the server.
 */
export function priceDisplayShares(drops) {
  if (!Array.isArray(drops) || !drops.length) return []
  const validPrices = drops
    .map(drop => Number(drop?.priceStars))
    .filter(price => Number.isFinite(price) && price > 0)
    .sort((a, b) => a - b)
  const fallbackPrice = validPrices.length ? validPrices[Math.floor(validPrices.length / 2)] : 1
  const values = drops.map(drop => {
    const price = Number(drop?.priceStars)
    const safePrice = Number.isFinite(price) && price > 0 ? price : fallbackPrice
    return Math.pow(safePrice, -0.9)
  })
  const total = values.reduce((sum, value) => sum + value, 0)
  return values.map(value => 100 * value / total)
}

// Avoid rounding a positive percentage to "0%" — that would hide nonzero odds.
export function formatDetailedPercent(value) {
  if (!(value > 0) || !Number.isFinite(value)) return "0%"
  if (value < 0.000001) return "<0,000001%"
  const decimals = value < 0.001 ? 6 : value < 0.01 ? 5 : value < 0.1 ? 4 : value < 1 ? 3 : 2
  return value.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
  }) + "%"
}

export function actualDropPercent(drop, totalChance) {
  if (!Number.isFinite(totalChance) || totalChance <= 0) return 0
  return Math.max(0, Number(drop?.chance) || 0) / totalChance * 100
}
