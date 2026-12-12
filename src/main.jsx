import "@fontsource-variable/inter"
import "@fontsource/space-grotesk/latin-700.css"
import "./styles/base.css"
import "./styles/flight.css"
import "./styles/catalog.css"
import "./styles/cases.css"
import "./styles/account.css"
import "./styles/sheets.css"
import "./styles/navigation.css"
import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import ErrorBoundary from "./ErrorBoundary"
import { UserProvider } from "./context/UserContext"

const tg = window.Telegram?.WebApp
const syncInsets = () => {
  const safe = tg?.safeAreaInset
  const content = tg?.contentSafeAreaInset
  const style = document.documentElement.style
  const header = (safe?.top || 0) + (content?.top || 0)
  const fallback = tg?.initData && !safe && !content && tg?.isFullscreen !== false ? 90 : 0
  style.setProperty("--tg-top", (header || fallback) + "px")
  style.setProperty("--tg-bottom", ((safe?.bottom || 0) + (content?.bottom || 0)) + "px")
}

if (tg) {
  for (const event of ["safeAreaChanged", "contentSafeAreaChanged", "viewportChanged", "fullscreenChanged"]) {
    tg.onEvent?.(event, syncInsets)
  }
  for (const [method, ...args] of [
    ["ready"], ["expand"], ["requestFullscreen"], ["disableVerticalSwipes"],
    ["setHeaderColor", "#070a17"], ["setBackgroundColor", "#070a17"], ["setBottomBarColor", "#0c1122"],
  ]) {
    try { tg[method]?.(...args) } catch { /* Older clients may lack this API. */ }
  }
}
syncInsets()

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary><UserProvider><App /></UserProvider></ErrorBoundary>
  </React.StrictMode>
)
