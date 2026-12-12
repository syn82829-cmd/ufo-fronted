import "./style.css"
import "./performance.css"
import "./polish.css"
import "./result-polish.css"
import "./friends-polish.css"
import "./friends-hero-polish.css"
import "./bonus-polish.css"
import "./crash-polish.css"
import "./crash-cta-polish.css"
import "./crash-glass-history.css"
import "./deposit-polish.css"
import "./asset-glow-polish.css"
import "./case-glass-polish.css"
import "./background-blur-polish.css"
import "./ui-motion-polish.css"
import "./premium-ambient-polish.css"
import "./ice-glass-system.css"
import "./glow-v3.css"
import "./crash-experience.css"
import "./final-art-direction.css"
import "./deposit-keyboard-fix.css"
import "./crash-orbits.css"
import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import ErrorBoundary from "./ErrorBoundary"
import { UserProvider } from "./context/UserContext"

try {
  const tg = window.Telegram?.WebApp

  if (tg) {
    tg.ready()
    tg.expand()
    tg.requestFullscreen?.()
    tg.disableVerticalSwipes?.()
  }
} catch (err) {
  console.error("Telegram WebApp init error:", err)
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <UserProvider>
        <App />
      </UserProvider>
    </ErrorBoundary>
  </React.StrictMode>
)
