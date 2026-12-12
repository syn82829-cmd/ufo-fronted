import { test } from "node:test"
import assert from "node:assert/strict"
import { confirmedDrop, displayDrop, mergeCatalog, pickDemo, shortDrop } from "../src/utils/catalog.js"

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
