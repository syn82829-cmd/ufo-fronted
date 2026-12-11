import test from "node:test"
import assert from "node:assert/strict"
import {
  MAX_VISUAL_EXTRAPOLATION_MS,
  interpolatedCrashMultiplier,
  crashFlightPose,
} from "../src/utils/crashPresentation.js"

test("Crash view never predicts an outcome or proceeds beyond the short interpolation horizon", () => {
  const state = {
    status: "flying",
    multiplier: 1.49,
    flyingStartedAt: "2026-12-11T00:00:00.000Z",
    serverTime: "2026-12-11T00:00:03.000Z",
  }
  assert.ok(interpolatedCrashMultiplier(state, 0) >= state.multiplier)
  assert.ok(interpolatedCrashMultiplier(state, 100) >= interpolatedCrashMultiplier(state, 0))
  assert.equal(
    interpolatedCrashMultiplier(state, 10000),
    interpolatedCrashMultiplier(state, MAX_VISUAL_EXTRAPOLATION_MS)
  )
  assert.equal(interpolatedCrashMultiplier({...state, status:"crashed", multiplier: 1.52}, 10000), 1.52)
  assert.equal(interpolatedCrashMultiplier({...state, status:"waiting", multiplier: 1}, 10000), 1)
  assert.equal(interpolatedCrashMultiplier({...state, serverTime: null}, 10000), 1.49)
})

test("flight path never reverses or leaves its designed coordinates", () => {
  let prev = crashFlightPose(1)
  for (let m = 1.05; m <= 25; m += 0.05) {
    const next = crashFlightPose(m)
    assert.ok(next.progress >= prev.progress)
    assert.ok(next.x >= prev.x)
    assert.ok(next.y <= prev.y)
    assert.ok(next.x <= 83 && next.y >= -105)
    prev = next
  }
  assert.equal(crashFlightPose(1).progress, 0)
  assert.equal(crashFlightPose(20).progress, 1)
})
