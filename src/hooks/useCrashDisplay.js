import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { CRASH_WAITING_MS } from "../utils/crashMath"
import { interpolatedCrashMultiplier } from "../utils/crashPresentation"

export function useCrashDisplay(crashState, paintFlight, expanded) {
  const [displayMultiplier, setDisplayMultiplier] = useState(1)
  const [displayCountdown, setDisplayCountdown] = useState(null)
  const [showStartText, setShowStartText] = useState(false)
  const frameRef = useRef(null)
  const latestRoundRef = useRef(null)
  const lastDisplayedRef = useRef(1)
  const lastTextAt = useRef(-Infinity)
  const visual = useRef({ paintFlight, expanded })

  // Keep the receipt clock intact when navigating during a round.
  useLayoutEffect(() => {
    visual.current = { paintFlight, expanded }
  }, [paintFlight, expanded])

  useEffect(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null

    if (!crashState) {
      latestRoundRef.current = null
      lastDisplayedRef.current = 1
      visual.current.paintFlight?.(1)
      setDisplayMultiplier(1)
      setDisplayCountdown(null)
      setShowStartText(false)
      return undefined
    }

    const {
      status, roundNumber, serverTime, countdownStartedAt,
      countdown, multiplier, crashPoint,
    } = crashState

    const roundKey = crashState.roundId || roundNumber
    if (latestRoundRef.current !== roundKey) {
      latestRoundRef.current = roundKey
      const initial = status === "crashed"
        ? Math.max(1, Number(crashPoint || multiplier || 1))
        : status === "flying"
          ? Math.max(1, Number(multiplier || 1))
          : 1
      lastTextAt.current = -Infinity
      lastDisplayedRef.current = initial
      setDisplayMultiplier(initial)
    }

    if (status === "waiting") visual.current.paintFlight?.(1)
    const receivedAt = Date.now()
    const parsedServerTime = serverTime ? Date.parse(serverTime) : NaN
    const clockOffsetMs = Number.isFinite(parsedServerTime)
      ? receivedAt - parsedServerTime
      : 0
    const countdownStart = countdownStartedAt
      ? Date.parse(countdownStartedAt)
      : NaN
    const paint = (now) => {
      const textDue = now - lastTextAt.current >= 50
      if (textDue) lastTextAt.current = now
      if (status === "waiting" && !textDue) {
        frameRef.current = requestAnimationFrame(paint)
        return
      }
      if (status === "waiting") {
        if (lastDisplayedRef.current !== 1) {
          lastDisplayedRef.current = 1
          setDisplayMultiplier(1)
        }
        const remaining = Number.isFinite(countdownStart)
          ? Math.max(0, CRASH_WAITING_MS - Math.max(0, Date.now() - clockOffsetMs - countdownStart))
          : Math.max(0, Number(countdown ?? 0) * 1000)
        const seconds = remaining <= 120 ? 0 : Math.ceil(remaining / 1000)
        setDisplayCountdown((prev) => prev === seconds ? prev : seconds)
        setShowStartText((prev) => prev === (seconds === 0) ? prev : seconds === 0)
      } else if (status === "flying") {
        const value = interpolatedCrashMultiplier(crashState, Date.now() - receivedAt)
        // Each socket update is authoritative. Within a round, never visually
        // travel backward if two updates arrive with slightly different clocks.
        const next = Math.max(lastDisplayedRef.current, value)
        lastDisplayedRef.current = next
        const camera = visual.current
        if (camera.expanded || textDue) camera.paintFlight?.(next)
        if (textDue) {
          setDisplayCountdown(null)
          setShowStartText(false)
          setDisplayMultiplier(prev => prev.toFixed(2) === next.toFixed(2) ? prev : next)
        }
      } else {
        const finalValue = status === "crashed"
          ? Math.max(1, Number(crashPoint || multiplier || 1))
          : 1
        lastDisplayedRef.current = finalValue
        visual.current.paintFlight?.(finalValue)
        setDisplayMultiplier((prev) => prev === finalValue ? prev : finalValue)
        setDisplayCountdown(null)
        setShowStartText(false)
      }

      if (status === "waiting" || status === "flying") {
        frameRef.current = requestAnimationFrame(paint)
      }
    }

    frameRef.current = requestAnimationFrame(paint)
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
  }, [crashState])

  return { displayMultiplier, displayCountdown, showStartText }
}
