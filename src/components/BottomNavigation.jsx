import { useLocation, useNavigate } from "react-router-dom"
import { triggerHaptic } from "../utils/haptics"
import { Icon } from "./ui/Icons"

const links = [
  ["/", "home", "Главная"],
  ["/bonus", "prize", "Награды"],
  ["/giveaways", "friends", "Друзья"],
  ["/profile", "profile", "Профиль"],
]

export default function BottomNavigation() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const selected = links.findIndex(([path]) => path === pathname)
  if (selected < 0) return null

  return (
    <nav className="dock" aria-label="Основная навигация">
      <div className="dock-tabs">
        <span className="dock-cursor" style={{ transform: "translateX(" + selected * 100 + "%)" }} />
        {links.map(([path, icon, label]) => (
          <button type="button" key={path} aria-current={path === pathname ? "page" : undefined}
            onClick={() => {
              triggerHaptic()
              if (pathname !== path) navigate(path)
              else window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
            }}>
            <Icon name={icon} size={23} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}
