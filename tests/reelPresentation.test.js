import test from "node:test"
import assert from "node:assert/strict"
import { makeDisplayReel, REEL_WINNER_INDEX, REEL_DURATION_MS } from "../src/utils/reelPresentation.js"
import { pickDemo } from "../src/utils/catalog.js"

const drops = [
  { id: "ultra", name: "Ultra", png: "ultra", chance: 0, priceStars: 20000 },
  { id: "rare", name: "Rare", png: "rare", chance: 0, priceStars: 9000 },
  { id: "common", name: "Common", png: "common", chance: 90, priceStars: 10 },
  { id: "normal", name: "Normal", png: "normal", chance: 10, priceStars: 100 },
]

test("longer classic reel shows every display item, including zero-weight items", () => {
  const winner = pickDemo(drops, () => .42)
  const reel = makeDisplayReel(drops, winner, () => .25)
  assert.equal(REEL_DURATION_MS, 5400)
  assert.ok(REEL_WINNER_INDEX >= 42)
  assert.equal(reel[REEL_WINNER_INDEX], winner)
  assert.equal(reel[REEL_WINNER_INDEX - 1].id !== winner.id, true)
  assert.equal(reel[REEL_WINNER_INDEX + 1].id !== winner.id, true)
  assert.deepEqual(new Set(drops.map(d => d.id)), new Set(reel.map(d => d.id)))
  assert.equal(winner.id, "common")
  assert.ok(reel.some(d => d.id === "ultra"))
})

test("single-drop reels remain valid; zero-weight winners remain impossible", () => {
  const single = [{ id: "only", png: "only", chance: 1 }]
  const reel = makeDisplayReel(single, single[0], () => 0)
  assert.ok(reel.every(d => d.id === "only"))
  assert.equal(pickDemo(drops, () => 0).id, "common")
  assert.equal(pickDemo(drops, () => 0.99999).id, "normal")
})
