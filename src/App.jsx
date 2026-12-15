import { useTelegramBack } from "./hooks/useTelegramBack"
import { lazy, Suspense, useState, useLayoutEffect, useEffect, useCallback } from "react"
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom"
import { CatalogProvider } from "./context/Catalog"
import { DepositContext } from "./components/ui/Chrome"
import Crash from "./pages/Crash"
import FlightLayout from "./components/crash/FlightLayout"
import BottomNavigation from "./components/BottomNavigation"
import DepositMenu from "./components/DepositMenu"
import { triggerHaptic } from "./utils/haptics"

const Profile = lazy(() => import("./pages/Profile"))
const Bonus = lazy(() => import("./pages/Bonus"))
const Giveaways = lazy(() => import("./pages/Giveaways"))
const CasePage = lazy(() => import("./pages/CasePage"))

function AppRoutes() {
  const location = useLocation()
  const navigate = useNavigate()
  const tab = ["/profile", "/giveaways", "/bonus"].includes(location.pathname)
  useTelegramBack(tab, () => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate("/", { replace: true })
  })
  const [deposit, setDeposit] = useState(false)
  const openDeposit = useCallback(() => { triggerHaptic(); setDeposit(true) }, [])

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    setDeposit(false)
  }, [location.pathname])

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual"
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.hidden) hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt >= 60000) window.location.reload()
    }
    const onRestore = event => { if (event.persisted) window.location.reload() }
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("pageshow", onRestore)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("pageshow", onRestore)
    }
  }, [])

  return (
    <DepositContext.Provider value={openDeposit}>
      <Suspense fallback={<div className="route-loader" role="status">Загрузка…</div>}>
        <Routes>
          <Route path="/" element={<FlightLayout />}>
            <Route path="crash" element={<Crash />} />
          </Route>
          <Route path="profile" element={<Profile />} />
          <Route path="bonus" element={<Bonus />} />
          <Route path="giveaways" element={<Giveaways />} />
          <Route path="case/:id" element={<CasePage key={location.pathname} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <BottomNavigation />
      <DepositMenu isOpen={deposit} onClose={() => setDeposit(false)} />
    </DepositContext.Provider>
  )
}

export default function App() {
  return <BrowserRouter><CatalogProvider><AppRoutes /></CatalogProvider></BrowserRouter>
}
