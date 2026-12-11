// Compositor-friendly velocity profile: smooth launch, even travel, gentle landing.
// The backend (or demo picker) determines the prize; this controls presentation only.
const ACCEL_END = 0.12
const CRUISE_END = 0.55
const DECEL_SPAN = 1 - CRUISE_END
const DECEL_INTEGRAL = 13 / 35
const TOTAL_DISTANCE = ACCEL_END / 2 + (CRUISE_END - ACCEL_END) + DECEL_SPAN * DECEL_INTEGRAL

function clamp01(value) {
  return Math.min(1, Math.max(0, value))
}

export function reelTravelProgress(timeFraction) {
  const t = clamp01(timeFraction)
  let distance

  if (t <= ACCEL_END) {
    const u = t / ACCEL_END
    // Integral of smoothstep(u) = 3u² - 2u³.
    distance = ACCEL_END * (u ** 3 - 0.5 * u ** 4)
  } else if (t <= CRUISE_END) {
    distance = ACCEL_END / 2 + (t - ACCEL_END)
  } else {
    const u = (t - CRUISE_END) / DECEL_SPAN
    // Integral of (1 - smoothstep(u))²; velocity reaches zero at t=1.
    const tail = u - 2 * u ** 3 + u ** 4 + 1.8 * u ** 5 -
      2 * u ** 6 + (4 / 7) * u ** 7
    distance = ACCEL_END / 2 + (CRUISE_END - ACCEL_END) + DECEL_SPAN * tail
  }

  return clamp01(distance / TOTAL_DISTANCE)
}

export function centeredReelOffset({
  winnerLeft,
  winnerWidth,
  viewportWidth,
  reelWidth,
  devicePixelRatio = 1,
}) {
  const center = winnerLeft + winnerWidth / 2
  const maxOffset = Math.max(0, reelWidth - viewportWidth)
  const offset = Math.min(Math.max(center - viewportWidth / 2, 0), maxOffset)
  const dpr = devicePixelRatio > 0 ? devicePixelRatio : 1
  return Math.round(offset * dpr) / dpr
}

export function makeReelKeyframes(distance, samples = 72) {
  const count = Math.max(2, Math.trunc(samples))
  return Array.from({ length: count + 1 }, (_, index) => {
    const time = index / count
    const traveled = index === count ? distance : distance * reelTravelProgress(time)
    return {
      offset: time,
      transform: "translate3d(-" + traveled.toFixed(3) + "px, 0, 0)",
    }
  })
}
