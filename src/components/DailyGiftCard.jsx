import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { getBonusState } from "../api"
import { useUser } from "../context/UserContext"
import { Icon } from "./ui/Icons"

const hiddenKey = "ufomo_hide_daily_gift_popup_date"
const today = () => new Date().toISOString().slice(0, 10)

export default function DailyGiftCard() {
  const navigate = useNavigate()
  const { user, isUserLoading } = useUser()
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (isUserLoading || !user.id || user.id === "—") return
    try { if (localStorage.getItem(hiddenKey) === today()) return } catch { /* Optional */ }
    let disposed = false
    getBonusState(user.id).then(data => {
      if (!disposed) setVisible(!data.dailyGiftReservedToday && data.claimedCount < data.claimedLimit)
    }).catch(() => {})
    return () => { disposed = true }
  }, [isUserLoading, user.id])

  if (!visible) return null
  return (
    <aside className="daily-card">
      <button type="button" onClick={() => navigate("/bonus")}>
        <img src="/drops/podarok.webp" alt="" loading="lazy" />
        <span>Ежедневный подарок<small>Посмотреть условия</small></span>
      </button>
      <button type="button" className="icon-btn" aria-label="Скрыть на сегодня"
        onClick={() => {
          setVisible(false)
          try { localStorage.setItem(hiddenKey, today()) } catch { /* Optional */ }
        }}><Icon name="close" size={17} /></button>
    </aside>
  )
}
