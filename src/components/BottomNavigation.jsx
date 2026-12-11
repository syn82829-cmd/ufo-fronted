import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"

import { useUser } from "../context/UserContext"
import { triggerHaptic } from "../utils/haptics"

const NAV_ITEMS = [
  { path: "/bonus", icon: "/ui/cupnav.PNG", label: "Награды" },
  { path: "/giveaways", icon: "/ui/frnav.PNG", label: "Друзья" },
  { path: "/", icon: "/ui/main.PNG", label: "Главная" },
]

const NAV_ROUTES = new Set(["/", "/bonus", "/giveaways", "/profile"])

function getScrollTop() {
  return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0
}

export default function BottomNavigation() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user } = useUser()
  const navRef = useRef(null)
  const tabRefs = useRef([])
  const [pill, setPill] = useState({ left: 0, width: 0, visible: false })
  const [showHomeTop, setShowHomeTop] = useState(false)

  const isVisible = NAV_ROUTES.has(pathname)
  const activeIndex = NAV_ITEMS.findIndex((item) => item.path === pathname)

  // Keep the glass indicator mounted across route changes, so it actually slides.
  useLayoutEffect(() => {
    if (!isVisible || !navRef.current || activeIndex < 0) {
      setPill((previous) => ({ ...previous, visible: false }))
      return undefined
    }

    const updatePill = () => {
      const tab = tabRefs.current[activeIndex]
      if (!tab) return

      setPill((previous) => {
        const nextLeft = tab.offsetLeft
        const nextWidth = tab.offsetWidth
        if (
          previous.visible &&
          previous.left === nextLeft &&
          previous.width === nextWidth
        ) return previous

        return { left: nextLeft, width: nextWidth, visible: true }
      })
    }

    updatePill()
    window.addEventListener("resize", updatePill, { passive: true })

    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(updatePill)
      : null
    if (observer) observer.observe(navRef.current)

    return () => {
      window.removeEventListener("resize", updatePill)
      observer?.disconnect()
    }
  }, [activeIndex, isVisible])

  useEffect(() => {
    if (pathname !== "/") {
      setShowHomeTop(false)
      return undefined
    }

    const updateScroll = () => setShowHomeTop(getScrollTop() > 150)
    updateScroll()
    window.addEventListener("scroll", updateScroll, { passive: true })
    document.body.addEventListener("scroll", updateScroll, { passive: true })

    return () => {
      window.removeEventListener("scroll", updateScroll)
      document.body.removeEventListener("scroll", updateScroll)
    }
  }, [pathname])

  if (!isVisible) return null

  const changePage = (path) => {
    if (pathname === path) return
    triggerHaptic("light")
    navigate(path)
  }

  return (
    <nav className="bottom-nav-shell ufo-nav-shell" aria-label="Основная навигация">
      <div
        ref={navRef}
        className={["bottom-nav", showHomeTop && pathname === "/" ? "bottom-nav-hidden" : ""].filter(Boolean).join(" ")}
      >
        <span
          className="nav-active-glass"
          aria-hidden="true"
          style={{
            width: pill.width + "px",
            transform: "translate3d(" + pill.left + "px, 0, 0)",
            opacity: pill.visible ? 1 : 0,
          }}
        />

        {NAV_ITEMS.map((item, index) => (
          <button
            key={item.path}
            type="button"
            ref={(node) => { tabRefs.current[index] = node }}
            className={["nav-item", pathname === item.path ? "active" : ""].filter(Boolean).join(" ")}
            aria-current={pathname === item.path ? "page" : undefined}
            onClick={() => changePage(item.path)}
          >
            <img src={item.icon} alt="" className="nav-icon" draggable={false} />
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <button
        type="button"
        className={["floating-profile", pathname === "/profile" ? "active" : ""].filter(Boolean).join(" ")}
        aria-label={showHomeTop && pathname === "/" ? "Наверх" : "Профиль"}
        aria-current={pathname === "/profile" ? "page" : undefined}
        onClick={() => {
          if (showHomeTop && pathname === "/") {
            triggerHaptic("light")
            window.dispatchEvent(new Event("ufo:home-scroll-top"))
            return
          }
          changePage("/profile")
        }}
      >
        <span className={["profile-avatar-wrapper", showHomeTop && pathname === "/" ? "hidden" : ""].filter(Boolean).join(" ")}>
          {user?.photoUrl ? (
            <img
              src={user.photoUrl}
              alt=""
              className="floating-profile-image"
              draggable={false}
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="floating-profile-fallback">
              {(user?.username?.[0] || "G").toUpperCase()}
            </span>
          )}
        </span>
        {pathname === "/" && (
          <img
            src="/ui/top.PNG"
            alt=""
            className={["scroll-top-icon", showHomeTop ? "visible" : ""].filter(Boolean).join(" ")}
            draggable={false}
          />
        )}
      </button>
    </nav>
  )
}
