import { test } from "node:test"
import assert from "node:assert/strict"
import { flightTransform } from "../src/utils/flightMotion.js"
import { flightProgress } from "../src/utils/crashPresentation.js"
import { createBackStack } from "../src/utils/telegramBack.js"

test("route motion compensates the moving sky and reverses from an in-flight box", () => {
  const compact = { left: 200, top: 60, width: 160, height: 160 }
  const expanded = { left: 100, top: 180, width: 200, height: 200 }
  assert.equal(flightTransform(compact, expanded, -180), "translate3d(80px, 40px, 0) scale(0.8, 0.8)")
  assert.equal(flightTransform(expanded, compact, 180), "translate3d(-80px, -40px, 0) scale(1.25, 1.25)")
  const midway = { left: 150, top: 120, width: 180, height: 180 }
  assert.equal(flightTransform(midway, compact, 90), "translate3d(-40px, -20px, 0) scale(1.125, 1.125)")
  assert.equal(flightTransform(compact, compact), null)
})

test("the controls follow the moving edge without scaling the input", () => {
  const a = { top: 280, left: 0, width: 390, height: 1500 }
  const b = { ...a, top: 465, height: 340 }
  assert.equal(flightTransform(a, b, 0, true), "translate3d(0px, -185px, 0) scale(1, 1)")
  assert.equal(flightTransform({ ...a, height: 0 }, b), null)
})

test("visual travel responds to sub-cent ticks without overshooting", () => {
  assert.equal(flightProgress(.7), 0)
  assert.ok(flightProgress(1.002) > flightProgress(1.001))
  assert.equal(flightProgress(20), 1)
  assert.equal(flightProgress(40), 1)
})

test("one Telegram subscription dismisses the highest sheet before navigating", () => {
  const register = createBackStack()
  const events = []
  const callbacks = new Set()
  const app = { BackButton: {
    show: () => events.push("show"), hide: () => events.push("hide"),
    onClick: fn => callbacks.add(fn), offClick: fn => callbacks.delete(fn),
  } }
  const press = () => callbacks.forEach(fn => fn())
  const route = register(app, 0, () => events.push("back"))
  const profile = register(app, 1, () => events.push("sheet"))
  const deposit = register(app, 2, () => events.push("deposit"))
  assert.equal(callbacks.size, 1)
  press()
  deposit()
  press()
  profile()
  press()
  route()
  assert.equal(callbacks.size, 0)
  assert.deepEqual(events, ["show", "deposit", "sheet", "back", "hide"])
  assert.equal(register(null, 0, press), undefined)
  assert.equal(register({ ...app, isVersionAtLeast: () => false }, 0, press), undefined)
  assert.equal(callbacks.size, 0)
})
