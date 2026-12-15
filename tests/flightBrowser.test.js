import { test } from "node:test"
import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const chrome = process.env.CHROME_BIN || "/usr/bin/google-chrome"

// Run with the Chrome available on the GitHub runner. The bundle talks only
// to fixtures, including during reconnects; no live account or bet is used.
test("mobile home ↔ Crash keeps the same scene, gift and filter", {
  skip: !process.env.GITHUB_ACTIONS && !existsSync(chrome) && "Set CHROME_BIN for the browser test",
  timeout: 90000,
}, async t => {
  const { build, preview } = await import("vite")
  const { chromium } = await import("playwright-core")
  const outDir = await mkdtemp(join(tmpdir(), "ufo-test-"))
  t.after(() => rm(outDir, { recursive: true, force: true }))
  await build({
    logLevel: "error", build: { outDir },
    plugins: [{
      name: "fixture-socket", enforce: "pre",
      resolveId: id => id === "socket.io-client" ? "\0fixture-socket" : null,
      load: id => id === "\0fixture-socket" ? `
        export function io() {
          const handlers = new Map()
          window.emitRound = data => handlers.get("crash:state")?.(data)
          return { connected: true, on: (k,v) => handlers.set(k,v), off: k => handlers.delete(k), emit() {} }
        }
      ` : null,
    }],
  })
  const server = await preview({ build: { outDir }, preview: { host: "127.0.0.1", port: 0, open: false } })
  t.after(() => server.httpServer.close())
  const origin = "http://127.0.0.1:" + server.httpServer.address().port
  const browser = await chromium.launch({ executablePath: chrome })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on("pageerror", error => errors.push(error.message))
  let gifts = 0
  const round = { status: "flying", roundId: "test", roundNumber: 1, multiplier: 13.11 }
  await page.route("**/*", route => {
    const url = new URL(route.request().url())
    if (url.origin === origin) return route.continue()
    const reply = json => route.fulfill({ json, headers: { "Access-Control-Allow-Origin": "*" } })
    if (url.hostname === "telegram.org") return route.fulfill({ contentType: "text/javascript", body: "" })
    if (url.pathname === "/user") return reply({ telegram_id: "1", username: "test" })
    if (url.pathname === "/case/catalog") return reply({ version: "fixture", cases: [
      { id: "firstpepe", price: 100, drops: [{ id: "star", png: "star", chance: 1 }] },
    ] })
    if (url.pathname.startsWith("/bonus/state/")) {
      gifts++
      return reply({ claimedCount: 0, claimedLimit: 10 })
    }
    if (url.pathname === "/crash/state") return reply(round)
    if (url.pathname === "/crash/history") return reply([])
    return route.abort()
  })
  await page.addInitScript(() => {
    window.Telegram = { WebApp: {
      initDataUnsafe: { user: { id: 1 } }, ready() {}, expand() {}, safeAreaInset: { top: 92, bottom: 24 },
      BackButton: {
        show() { this.visible = true }, hide() { this.visible = false },
        onClick(fn) { this.back = fn }, offClick(fn) { if (fn === this.back) this.back = null },
      },
    } }
    window.moves = []
    const animate = Element.prototype.animate
    Element.prototype.animate = function (frames, options) {
      const animation = animate.call(this, frames, options)
      if (this.closest(".flight-shell")) window.moves.push([this.className, options.duration])
      if (this.className === "craft-anchor") {
        const times = []
        const record = time => {
          times.push(time)
          if (animation.playState === "running") requestAnimationFrame(record)
        }
        requestAnimationFrame(record)
        window.run = { animation, times }
      }
      return animation
    }
  })
  await page.goto(origin)
  await page.waitForSelector(".rocket svg")
  await page.waitForSelector(".daily-card")
  await page.locator(".sort button").first().click()
  const home = await page.evaluate(() => {
    window.rocket = document.querySelector(".rocket svg")
    return document.querySelector(".multiplier").getBoundingClientRect().top
  })
  await page.locator(".flight-link").click()
  await page.waitForSelector(".expanded .crash-controls")
  await page.waitForFunction(() => window.Telegram.WebApp.BackButton.visible)
  const moves = await page.evaluate(() => window.moves.slice())
  for (const part of ["craft-anchor", "horizon", "multiplier", "sky", "flight-lower"]) {
    assert.ok(moves.some(([name, ms]) => name === part && ms === 450), part + JSON.stringify(moves))
  }
  // Complete a full trip first. An immediate back before the first frame
  // has zero displacement and correctly needs no reverse animation.
  const completedMove = async () => {
    const metrics = await page.evaluate(async () => {
      const { animation, times } = window.run
      await animation.finished
      return { samples: times.length, duration: animation.effect.getTiming().duration }
    })
    t.diagnostic("Chrome requestAnimationFrame " + JSON.stringify(metrics))
  }
  await completedMove()
  await page.evaluate(() => window.Telegram.WebApp.BackButton.back())
  await page.waitForSelector(".compact .daily-card")
  await completedMove()
  await page.waitForFunction(() => document.querySelector(".multiplier").getAnimations().length === 0)
  assert.equal(await page.locator(".sort button").first().getAttribute("aria-pressed"), "true")
  assert.equal(await page.evaluate(() => window.rocket === document.querySelector(".rocket svg")), true)
  assert.equal(await page.evaluate(() => document.querySelector(".multiplier").getBoundingClientRect().top), home)
  assert.equal(await page.evaluate(() => window.moves.filter(([name]) => name === "craft-anchor").length), 2)
  assert.equal(gifts, 1)

  // Reverse part way through a transition, without relying on runner speed.
  await page.locator(".flight-link").click()
  await page.waitForSelector(".expanded .crash-controls")
  await page.evaluate(() => {
    for (const move of document.querySelectorAll(".craft-anchor, .sky, .multiplier")) {
      for (const animation of move.getAnimations()) {
        animation.pause()
        animation.currentTime = 150
      }
    }
    window.Telegram.WebApp.BackButton.back()
  })
  await page.waitForSelector(".compact .daily-card")
  await completedMove()
  assert.equal(await page.evaluate(() => window.rocket === document.querySelector(".rocket svg")), true)
  assert.equal(await page.evaluate(() => window.moves.filter(([name]) => name === "craft-anchor").length), 4)
  assert.equal(gifts, 1)
  await page.locator(".flight-link").click()
  await page.locator(".game-bar .deposit-shortcut").click()
  await page.waitForSelector(".deposit-overlay")
  await page.evaluate(() => window.Telegram.WebApp.BackButton.back())
  await page.waitForSelector(".deposit-overlay", { state: "detached" })
  assert.equal(new URL(page.url()).pathname, "/crash")
  await page.evaluate(data => window.emitRound(data), { ...round, status: "crashed" })
  await page.waitForSelector(".flight-wave")
  await page.locator(".game-bar .icon-btn").click()
  await page.waitForSelector(".compact .daily-card")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(origin + "/crash")
  await page.waitForSelector(".rocket svg")
  await page.evaluate(() => window.Telegram.WebApp.BackButton.back())
  await page.waitForSelector(".compact .flight-link")
  assert.equal(await page.evaluate(() => window.moves.length), 0)
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320)
  assert.deepEqual(errors, [])
})
