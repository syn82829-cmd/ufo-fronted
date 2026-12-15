import { useTelegramBack } from "../../hooks/useTelegramBack"
import { createContext, useContext } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useUser } from "../../context/UserContext"
import { triggerHaptic } from "../../utils/haptics"
import { formatStars } from "../../utils/crashHelpers"
import { getPlayerRank } from "../../utils/playerRank"
import { Icon, Star } from "./Icons"

export const DepositContext = createContext(null)

export function Wallet() {
  const { user, isUserLoading } = useUser()
  const openDeposit = useContext(DepositContext)
  return (
    <button className="wallet" onClick={openDeposit} type="button" aria-label={'Пополнить баланс, сейчас ' + formatStars(user.balance) + ' Stars'}>
      <Star /><b>{isUserLoading ? "…" : formatStars(user.balance)}</b>
      <span className="wallet-plus"><Icon name="plus" size={18} /></span>
    </button>
  )
}

export function DepositShortcut({ disabled = false }) {
  const openDeposit = useContext(DepositContext)
  return (
    <button className="deposit-shortcut" type="button" disabled={disabled}
      aria-label="Пополнить баланс Stars"
      onClick={() => { triggerHaptic(); openDeposit?.() }}>
      <Star /><span><Icon name="plus" size={13} /></span>
    </button>
  )
}

export function AccountBar({ title, textOnly = false }) {
  const { user } = useUser()
  const navigate = useNavigate()
  const profile = useLocation().pathname === "/profile"
  const rank = getPlayerRank(user.casesOpened, user.crashGamesPlayed)
  const identity = <span className="identity"><b>{user.username}</b><small>{rank.name}</small></span>
  return (
    <header className="account-bar">
      {title ? <h1>{title}</h1> : textOnly ? (
        <div className="profile-link account-identity">{identity}</div>
      ) : (
        <button type="button" className="profile-link" aria-disabled={profile} onClick={() => { if (!profile) { triggerHaptic(); navigate("/profile") } }}>
          <span className="avatar">{user.photoUrl
            ? <img src={user.photoUrl} referrerPolicy="no-referrer" alt="" />
            : user.username.slice(0, 1).toUpperCase()}</span>
          {identity}
        </button>
      )}
      <Wallet />
    </header>
  )
}

export function PageHeader({ title, disabled, expanded, onInfo, showDeposit = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const goBack = () => {
    if (disabled) return
    triggerHaptic()
    if (location.state?.fromHome) navigate(-1)
    else navigate("/", { replace: true })
  }
  useTelegramBack(!disabled, goBack)
  return (
    <header className="detail-bar">
      <button type="button" className="icon-btn" disabled={disabled} aria-label="Назад"
        onClick={goBack}>
        <Icon name="back" />
      </button>
      <h1>{title}</h1>
      {showDeposit ? <DepositShortcut disabled={disabled} /> : onInfo ? <button className="icon-btn" type="button" aria-label="Информация" disabled={disabled}
        aria-expanded={expanded} onClick={() => { triggerHaptic(); onInfo() }}>
        <Icon name={expanded ? "close" : "info"} />
      </button> : <span aria-hidden="true" />}
    </header>
  )
}
