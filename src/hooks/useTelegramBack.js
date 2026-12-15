import { useLayoutEffect, useRef } from "react"
import { createBackStack } from "../utils/telegramBack"

const register = createBackStack()

export function useTelegramBack(enabled, onBack, layer = 0) {
  const latest = useRef(onBack)
  useLayoutEffect(() => { latest.current = onBack })
  useLayoutEffect(() => {
    if (enabled) return register(window.Telegram?.WebApp, layer, () => latest.current())
  }, [enabled, layer])
}
