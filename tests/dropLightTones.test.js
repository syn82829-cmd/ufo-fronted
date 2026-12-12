import test from "node:test"
import assert from "node:assert/strict"
import { buildDropLightTones, numericStarValue } from "../src/utils/dropLightTones.js"

test("display-price parsing handles separated thousands", () => {
  assert.equal(numericStarValue("2.235.953"), 2235953)
  assert.equal(numericStarValue("1 500"), 1500)
  assert.equal(numericStarValue(null), 0)
})

test("drop lighting is decorative and deterministic", () => {
  const drops = [
    {id:"a", name:"Premium A", priceStars:"10.000", png:"a"},
    {id:"b", name:"Premium B", priceStars:"8.000", png:"b"},
    {id:"c", name:"Ordinary", priceStars:"4.000", png:"c"},
    {id:"d", name:"Ordinary 2", priceStars:"2.000", png:"d"},
    {id:"e", name:"Ordinary 3", priceStars:"1.000", png:"e"},
    {id:"stars_500", name:"Stars", priceStars:"500", png:"star"},
    {id:"gold-watch", name:"Golden Watch", priceStars:"800", png:"watch"},
  ]
  const tones = buildDropLightTones(drops)
  assert.equal(tones.a, "prism")
  assert.equal(tones.b, "ice")
  assert.equal(tones.c, "ice")
  assert.equal(tones.stars_500, "gold")
  assert.equal(tones["gold-watch"], "gold")
  assert.deepEqual(buildDropLightTones([]), {})
  assert.equal(buildDropLightTones([{id:"only",priceStars:42}]).only, "ice")
})
