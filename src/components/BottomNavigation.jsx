import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useUser } from "../context/UserContext"
import { triggerHaptic } from "../utils/haptics"
import { shouldShowReturnToTop } from "../utils/navigation"
import { Icon } from "./ui/Icons"

const links = [
  ["/", "home", "Главная"],
  ["/bonus", "prize", "Награды"],
  ["/giveaways", "friends", "Друзья"],
]

export default function BottomNavigation() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user } = useUser()
  const [homeScrolled, setHomeScrolled] = useState(false)
  const frame = useRef(0)
  const isHome = pathname === "/"
  const inFlight = pathname === "/crash" || pathname === "/crash/"
  const visible = inFlight || isHome || links.some(([path]) => path === pathname) || pathname === "/profile"
  const toTop = isHome && homeScrolled

  useEffect(() => {
    if (!isHome) {
      setHomeScrolled(false)
      return undefined
    }

    const readScroll = () => {
      frame.current = 0
      const top = window.scrollY || document.documentElement.scrollTop || 0
      setHomeScrolled(previous => shouldShowReturnToTop(pathname, top, previous))
    }
    const onScroll = () => {
      if (!frame.current) frame.current = window.requestAnimationFrame(readScroll)
    }
    readScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (frame.current) window.cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [isHome, pathname])

  const scrollToTop = () => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
  }

  const openTab = (path) => {
    triggerHaptic()
    if (path === pathname) scrollToTop()
    else navigate(path)
  }

  const openProfileOrTop = () => {
    triggerHaptic()
    if (toTop || pathname === "/profile") scrollToTop()
    else navigate("/profile")
  }

  if (!visible) return null

  return (
    <nav className={"dock" + (toTop ? " dock-scrolled" : "") + (inFlight ? " dock-away" : "")}
      aria-hidden={inFlight} inert={inFlight ? "" : undefined} aria-label="Основная навигация">
      <div className="dock-panel" aria-hidden={toTop ? "true" : undefined}>
        <div className="dock-tabs">
          {links.map(([path, icon, label]) => (
            <button type="button" key={path} aria-current={path === pathname ? "page" : undefined}
              tabIndex={toTop ? -1 : 0} onClick={() => openTab(path)}>
              <Icon name={icon} size={24} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
      <button type="button" className={"dock-profile" + (toTop ? " is-to-top" : "")}
        onClick={openProfileOrTop}
        aria-current={pathname === "/profile" ? "page" : undefined}
        aria-label={toTop ? "Вернуться наверх" : "Открыть профиль"}>
        <span className="dock-profile-face" aria-hidden="true">
          {user.photoUrl
            ? <img src={user.photoUrl} referrerPolicy="no-referrer" alt="" draggable={false} />
            : <span className="dock-profile-placeholder"><Icon name="profile" size={27} /></span>}
        </span>
        <span className="dock-profile-up" aria-hidden="true"><Icon name="arrow-up" size={29} /></span>
      </button>
    </nav>
  )
}
