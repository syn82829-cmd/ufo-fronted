import { test } from "node:test"
import assert from "node:assert/strict"
import { actualDropPercent, confirmedDrop, displayDrop, formatDetailedPercent, mergeCatalog, pickDemo, priceDisplayShares, priceRarity, shortDrop } from "../src/utils/catalog.js"

const drops = [
  { id: "unsh", png: "unsh", priceStars: 1306, name: "Witch Hat Nebula Mist", chance: 20 },
  { id: "stars_500", png: "star", priceStars: 500, name: "Stars", chance: 40 },
]

test("paid catalog takes prices and items from the server with no hard-coded fallback", () => {
  const cases = mergeCatalog({ version: "v1", cases: [
    { id: "purplehole", price: 699, drops },
    { id: "missing", price: 100, drops },
  ] })
  assert.equal(cases.purplehole.price, 699)
  assert.equal(cases.purplehole.version, "v1")
  assert.deepEqual(cases.purplehole.drops, drops)
  assert.equal(cases.missing, undefined)
  assert.equal(cases.spacevault, undefined)
  assert.throws(() => mergeCatalog({ version: "v1", cases: [] }))
  assert.throws(() => mergeCatalog({ cases: [{ id: "purplehole", price: 699, drops }] }))
})

test("demo uses the relative weights and compact names retain the full model label", () => {
  const results = Array.from({ length: 60 }, (_, i) => pickDemo(drops, () => (i + 0.5) / 60))
  assert.equal(results.filter(drop => drop.id === "unsh").length, 20)
  assert.equal(shortDrop(drops[0]), "Witch Hat")
  assert.equal(displayDrop(drops[0]), "Witch Hat Nebula Mist")
  assert.equal(displayDrop(drops[1]), "500 Stars")
})

test("paid result keeps the confirmed inventory id and value, including unfamiliar item ids", () => {
  const stars = confirmedDrop({ id: 3, dropId: "stars_1000", dropName: "Stars", png: "star", priceStars: 1000 }, drops)
  assert.equal(stars.inventoryId, 3)
  assert.equal(stars.priceStars, 1000)
  assert.equal(stars.id, "stars_1000")
  const hat = confirmedDrop({ id: 4, dropId: "unsh", priceStars: 1400 }, drops)
  assert.equal(hat.priceStars, 1400)
  assert.equal(hat.name, "Witch Hat Nebula Mist")
  assert.throws(() => confirmedDrop({ dropId: "unsh" }, drops))
})


test("zero-chance drops stay visible in every case but cannot win demo rolls", () => {
  const complete = [
    { id: "rare", png: "rare", name: "Rare item", chance: 0, priceStars: 10000 },
    { id: "available", png: "available", name: "Available item", chance: 10, priceStars: 100 },
    { id: "tail", png: "tail", name: "Tail rare", chance: 0, priceStars: 9000 },
  ]
  const merged = mergeCatalog({ version: "complete", cases: [
    { id: "purplehole", price: 699, drops: complete },
  ] })
  assert.deepEqual(merged.purplehole.drops, complete)
  for (const value of [0, 0.0001, 0.25, 0.5, 0.999999999]) {
    assert.equal(pickDemo(merged.purplehole.drops, () => value).id, "available")
  }
  assert.equal(pickDemo([complete[0], complete[2]]), null)
})


test("value-based rarity is separate from zero actual probability", () => {
  const catalogue = [
    { id: "cheap", priceStars: 100, chance: 80 },
    { id: "medium", priceStars: 1500, chance: 20 },
    { id: "unavailable", priceStars: 50000, chance: 0 },
  ]
  assert.equal(priceRarity(catalogue[2], catalogue), "Эксклюзивный")
  assert.equal(pickDemo(catalogue, () => .99999).id, "medium")
})


test("price indexes are case-specific presentation metrics, not live probability", () => {
  const full = [
    { id: "million", priceStars: 1000000, chance: 0 },
    { id: "rare", priceStars: 10000, chance: 0 },
    { id: "affordable", priceStars: 100, chance: 95 },
    { id: "common", priceStars: 20, chance: 5 },
  ]
  const values = priceDisplayShares(full)
  assert.equal(values.length, full.length)
  assert.ok(Math.abs(values.reduce((sum, x) => sum + x, 0) - 100) < 1e-8)
  for (let i = 1; i < values.length; i++) assert.ok(values[i] > values[i - 1])
  assert.equal(actualDropPercent(full[0], 100), 0)
  assert.equal(formatDetailedPercent(actualDropPercent(full[0], 100)), "0%")
  assert.equal(actualDropPercent(full[2], 100), 95)
  assert.ok(values[0] > 0)
  assert.notDeepEqual(full.map(d => d.chance), values)
  assert.deepEqual(priceDisplayShares([]), [])
})

test("small positive real percentages remain visibly nonzero", () => {
  assert.equal(formatDetailedPercent(0), "0%")
  assert.notEqual(formatDetailedPercent(0.0000014), "0%")
  assert.equal(formatDetailedPercent(0.00000003), "<0,000001%")
  assert.equal(formatDetailedPercent(15.234567), "15,23%")
})


test("subscription case is free, previews all shared gifts and has the requested channel URL", () => {
  const cases = mergeCatalog({ version: "v1", cases: [{ id: "purplehole", price: 699, drops }] })
  const item = cases["3friends"]
  assert.equal(item.name, "За подписку")
  assert.equal(item.type, "subscription")
  assert.equal(item.free, true)
  assert.equal(item.price, 0)
  assert.equal(item.channelUrl, "https://t.me/giftsonchannel")
  assert.equal(new Set(item.drops.map(d => d.id)).size, item.drops.length)
  for (const id of ["diamond", "dring", "cup", "rock", "podarok"]) assert.ok(item.drops.some(d => d.id === id))
})
