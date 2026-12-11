import test from "node:test"
import assert from "node:assert/strict"

import { centeredReelOffset, makeReelKeyframes, reelTravelProgress } from "../src/utils/rouletteMotion.js"

test("motion starts and stops at the exact endpoints, monotonically", () => {
  assert.equal(reelTravelProgress(0), 0)
  assert.equal(reelTravelProgress(1), 1)
  let previous = 0
  for (let i = 1; i <= 1000; i++) {
    const value = reelTravelProgress(i / 1000)
    assert.ok(value >= previous - 1e-10, "timeline must never reverse")
    assert.ok(value <= 1 + 1e-10)
    previous = value
  }
  assert.ok(reelTravelProgress(0.55) > 0.68, "fast section covers most distance")
  assert.ok(reelTravelProgress(0.9) < 0.997, "the reel keeps moving visibly during late braking")
})

test("winner lands on the viewport center on common mobile widths", () => {
  for (const width of [320, 375, 390, 430, 560]) {
    const slot = 112
    const winnerLeft = 44 * 124 + 14
    const offset = centeredReelOffset({
      winnerLeft,
      winnerWidth: slot,
      viewportWidth: width,
      reelWidth: 8000,
      devicePixelRatio: 3,
    })
    const deviation = Math.abs(winnerLeft + slot / 2 - offset - width / 2)
    assert.ok(deviation <= 1 / 6 + 1e-9, "center accurate to half a device pixel")
  }
})

test("offset respects reel bounds; animation last keyframe is exact", () => {
  assert.equal(centeredReelOffset({
    winnerLeft: 0, winnerWidth: 100, viewportWidth: 300, reelWidth: 1000,
  }), 0)
  assert.equal(centeredReelOffset({
    winnerLeft: 950, winnerWidth: 100, viewportWidth: 300, reelWidth: 1000,
  }), 700)

  const frames = makeReelKeyframes(5272.5)
  assert.equal(frames[0].transform, "translate3d(-0.000px, 0, 0)")
  assert.equal(frames.at(-1).transform, "translate3d(-5272.500px, 0, 0)")
  assert.equal(frames.length, 73)
})
