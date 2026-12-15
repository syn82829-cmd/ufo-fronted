// Client-side presentation only. The backend remains authoritative for
// crash outcomes, bets, cashouts and the final settled multiplier.
const GROWTH_PER_SECOND = 0.14
export const MAX_VISUAL_EXTRAPOLATION_MS = 260

function validMs(value) {
  const ms = value ? Date.parse(value) : NaN
  return Number.isFinite(ms) ? ms : null
}

export function interpolatedCrashMultiplier(state, elapsedSinceReceiptMs = 0) {
  const reported = Math.max(1, Number(state?.multiplier) || 1)
  if (state?.status !== "flying") return reported

  const start = validMs(state.flyingStartedAt)
  const serverNow = validMs(state.serverTime)
  if (start == null || serverNow == null || serverNow < start) return reported

  const receivedElapsed = Math.max(0, serverNow - start)
  const advance = Math.min(
    Math.max(0, elapsedSinceReceiptMs),
    MAX_VISUAL_EXTRAPOLATION_MS
  )
  const predicted = Math.exp(GROWTH_PER_SECOND * (receivedElapsed + advance) / 1000)
  return Math.max(reported, predicted)
}

// Presentation position grows smoothly from x1 to x20 without exposing
// the undisclosed server-side crash point. Values past x20 remain on-screen.
export function flightProgress(multiplier) {
  const safe = Math.max(1, Number(multiplier) || 1)
  return Math.min(1, Math.log(safe) / Math.log(20))
}

export function crashFlightPose(multiplier) {
  const progress = flightProgress(multiplier)
  const eased = 1 - Math.pow(1 - progress, 1.65)
  const arc = Math.sin(progress * Math.PI / 2) * 10

  return {
    progress,
    x: Math.round(4 + eased * 79),
    y: Math.round(14 - eased * 108 - arc),
    rotate: Math.round(-15 + progress * 26),
    scale: (0.96 + progress * 0.11).toFixed(3),
    moonX: Math.round(-progress * 20),
    moonY: Math.round(progress * 14),
  }
}
