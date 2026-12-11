import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react"
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom"

import Home from "./pages/Home"
import DepositMenu from "./components/DepositMenu"
import BottomNavigation from "./components/BottomNavigation"
import { triggerHaptic } from "./utils/haptics"

const Profile = lazy(() => import("./pages/Profile"))
const Bonus = lazy(() => import("./pages/Bonus"))
const Giveaways = lazy(() => import("./pages/Giveaways"))
const CasePage = lazy(() => import("./pages/CasePage"))
const Crash = lazy(() => import("./pages/Crash"))

const WAKE_REFRESH_AFTER_MS = 60 * 1000
const WAKE_REFRESH_PARAM = "wake"

function PageLoader() {
  return (
    <div className="route-loader">
      Загрузка…
    </div>
  )
}

function resetDocumentScroll() {
  window.scrollTo(0, 0)
  window.scrollTo({ top: 0, left: 0, behavior: "auto" })

  document.documentElement.scrollTop = 0
  document.body.scrollTop = 0
}

function reloadMiniAppFresh() {
  try {
    const url = new URL(window.location.href)
    url.searchParams.set(WAKE_REFRESH_PARAM, String(Date.now()))
    window.location.replace(url.toString())
  } catch {
    window.location.reload()
  }
}

function ScrollToTop() {
  const location = useLocation()

  useLayoutEffect(() => {
    resetDocumentScroll()

    const frameOne = requestAnimationFrame(resetDocumentScroll)
    const frameTwo = requestAnimationFrame(() => {
      requestAnimationFrame(resetDocumentScroll)
    })

    const timeoutOne = window.setTimeout(resetDocumentScroll, 60)
    const timeoutTwo = window.setTimeout(resetDocumentScroll, 180)
    const timeoutThree = window.setTimeout(resetDocumentScroll, 360)

    return () => {
      cancelAnimationFrame(frameOne)
      cancelAnimationFrame(frameTwo)
      window.clearTimeout(timeoutOne)
      window.clearTimeout(timeoutTwo)
      window.clearTimeout(timeoutThree)
    }
  }, [location.pathname, location.search, location.key])

  return null
}

function AppRoutes() {
  const location = useLocation()

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Home />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/bonus" element={<Bonus />} />
        <Route path="/giveaways" element={<Giveaways />} />
        <Route path="/case/:id" element={<CasePage />} />
        <Route path="/crash" element={<Crash />} />
      </Routes>
    </Suspense>
  )
}

function App() {
  const [isGlobalDepositOpen, setIsGlobalDepositOpen] = useState(false)

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual"
    }

    const preventDefault = (e) => e.preventDefault()

    document.addEventListener("contextmenu", preventDefault)
    document.addEventListener("copy", preventDefault)
    document.addEventListener("cut", preventDefault)
    document.addEventListener("dragstart", preventDefault)
    document.addEventListener("selectstart", preventDefault)

    return () => {
      document.removeEventListener("contextmenu", preventDefault)
      document.removeEventListener("copy", preventDefault)
      document.removeEventListener("cut", preventDefault)
      document.removeEventListener("dragstart", preventDefault)
      document.removeEventListener("selectstart", preventDefault)
    }
  }, [])

  useEffect(() => {
    const handleDepositClick = (event) => {
      const depositTrigger = event.target?.closest?.(".casepage-topup-btn, .crash-topbar-plus")

      if (!depositTrigger) return

      event.preventDefault()
      event.stopPropagation()

      triggerHaptic("light")
      setIsGlobalDepositOpen(true)
    }

    document.addEventListener("click", handleDepositClick, true)

    return () => {
      document.removeEventListener("click", handleDepositClick, true)
    }
  }, [])

  useEffect(() => {
    let hiddenAt = 0
    let isReloading = false

    const rememberHiddenTime = () => {
      hiddenAt = Date.now()
    }

    const refreshIfNeeded = () => {
      if (isReloading || !hiddenAt) return

      const hiddenForMs = Date.now() - hiddenAt
      hiddenAt = 0

      if (hiddenForMs >= WAKE_REFRESH_AFTER_MS) {
        isReloading = true
        reloadMiniAppFresh()
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        rememberHiddenTime()
        return
      }

      if (document.visibilityState === "visible") {
        refreshIfNeeded()
      }
    }

    const handlePageShow = (event) => {
      if (event.persisted) {
        isReloading = true
        reloadMiniAppFresh()
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("pagehide", rememberHiddenTime)
    window.addEventListener("focus", refreshIfNeeded)
    window.addEventListener("pageshow", handlePageShow)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("pagehide", rememberHiddenTime)
      window.removeEventListener("focus", refreshIfNeeded)
      window.removeEventListener("pageshow", handlePageShow)
    }
  }, [])

  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppRoutes />
      <BottomNavigation />
      <DepositMenu
        isOpen={isGlobalDepositOpen}
        onClose={() => setIsGlobalDepositOpen(false)}
      />
    </BrowserRouter>
  )
}

export default App
