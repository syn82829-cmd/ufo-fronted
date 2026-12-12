import { test } from "node:test"
import assert from "node:assert/strict"
import { shouldShowReturnToTop } from "../src/utils/navigation.js"

test("the home dock hides on downward scroll, stays hidden until near top", () => {
  assert.equal(shouldShowReturnToTop("/", 0), false)
  assert.equal(shouldShowReturnToTop("/", 80, false), false)
  assert.equal(shouldShowReturnToTop("/", 110, false), true)
  assert.equal(shouldShowReturnToTop("/", 60, true), true)
  assert.equal(shouldShowReturnToTop("/", 28, true), false)
})

test("other navigation routes never display the return-to-top control", () => {
  for (const path of ["/bonus", "/giveaways", "/profile", "/crash"]) {
    assert.equal(shouldShowReturnToTop(path, 500, true), false)
  }
})
