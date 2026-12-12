import test from "node:test"
import assert from "node:assert/strict"
import {
  MIN_STARS,
  MAX_STARS,
  BONUS_TIERS,
  getBonusPercent,
  getCreditAmount,
} from "../src/utils/starsDepositPresentation.js"

test("deposit presets start at 250 with progressive bonuses", () => {
  assert.equal(MIN_STARS, 15)
  assert.equal(MAX_STARS, 5000)
  assert.deepEqual(BONUS_TIERS.map(t => [t.minAmount,t.percent]), [
    [5000,30],[2500,25],[1000,20],[500,18],[250,15],
  ])
  assert.equal(BONUS_TIERS.some(t=>t.minAmount<=100), false)
})

test("client preview matches the authoritative Stars tier rounding", () => {
  for (const [paid,percent,credit] of [
    [15,0,15],[100,0,100],[249,0,249],[250,15,287],[500,18,590],
    [999,18,1178],[1000,20,1200],[2500,25,3125],[5000,30,6500],
  ]) {
    assert.equal(getBonusPercent(paid), percent)
    assert.equal(getCreditAmount(paid), credit)
  }
})
