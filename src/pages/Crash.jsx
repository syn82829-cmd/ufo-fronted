import { useContext, useEffect, useMemo, useRef, useState } from "react"
import { useOutletContext } from "react-router-dom"
import { formatStars } from "../utils/crashHelpers"
import { getPlayerRank } from "../utils/playerRank"
import { triggerHaptic } from "../utils/haptics"
import { useUser } from "../context/UserContext"
import { DepositContext, Wallet } from "../components/ui/Chrome"
import { Icon, Star } from "../components/ui/Icons"

const CRASH_BET_STORAGE_KEY = "ufo_crash_last_bet"

export default function Crash() {
  const deposit = useContext(DepositContext)
  const { user } = useUser()

  const savedCrashBet = useMemo(() => {
    try {
      return localStorage.getItem(CRASH_BET_STORAGE_KEY) || ""
    } catch {
      return ""
    }
  }, [])

  const betInputRef = useRef(null)
  const actionInFlightRef = useRef(false)
  const [actionError, setActionError] = useState("")
  const betZoneRef = useRef(null)

  const [betAmount, setBetAmount] = useState(savedCrashBet || "100")
  const [isInitialDefaultBet, setIsInitialDefaultBet] = useState(!savedCrashBet)
  const [isBetInputFocused, setIsBetInputFocused] = useState(false)

  const {
    crashState,
    connectionStatus,
    livePlayers,
    crashHistory,
    profit,
    isBetLoading,
    isCashoutLoading,
    placeBet,
    cashout,
  } = useOutletContext()

  useEffect(() => {
    if (!isBetInputFocused) return undefined

    const scrollBetControlsIntoView = () => {
      const target = betZoneRef.current
      if (!target) return

      try {
        target.scrollIntoView({ behavior: "auto", block: "end", inline: "nearest" })
      } catch {
        target.scrollIntoView(false)
      }
    }

    const timers = [260, 520].map((delay) => window.setTimeout(scrollBetControlsIntoView, delay))

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [isBetInputFocused])

  useEffect(() => {
    if (!actionError) return undefined
    const timer = window.setTimeout(() => setActionError(""), 4500)
    return () => window.clearTimeout(timer)
  }, [actionError])

  const numericBet = /^\d+$/.test(betAmount) && Number.isSafeInteger(Number(betAmount)) ? Number(betAmount) : 0
  const userBalance = Number(user?.balance || 0)
  const status = crashState?.status || "waiting"
  const myBet = crashState?.myBet || null
  const cashedOutProfit = Number(profit || myBet?.profit || 0)

  const isConnected = connectionStatus === "online" && Boolean(crashState?.roundId)
  const isWaiting = status === "waiting"
  const isFlying = status === "flying"
  const hasEnoughBalance = numericBet <= userBalance
  const isInsufficientBalance = isConnected && isWaiting && numericBet > 0 && !myBet && !hasEnoughBalance

  const canPlaceBet = isConnected && isWaiting && numericBet > 0 && hasEnoughBalance && !myBet && !isBetLoading && !isCashoutLoading
  const canCashout = isConnected && isFlying && myBet?.status === "active" && !isCashoutLoading

  const handleBetFocus = () => {
    setIsBetInputFocused(true)

    if (isInitialDefaultBet && betAmount === "100") {
      setBetAmount("")
      setIsInitialDefaultBet(false)
    }
  }

  const handleBetBlur = () => setIsBetInputFocused(false)

  const handleBetChange = (event) => {
    const nextValue = event.target.value

    setBetAmount(nextValue)
    setIsInitialDefaultBet(false)

    try {
      if (String(nextValue).trim()) localStorage.setItem(CRASH_BET_STORAGE_KEY, nextValue)
      else localStorage.removeItem(CRASH_BET_STORAGE_KEY)
    } catch {}
  }

  const handleMainAction = async () => {
    if (!user?.id || user.id === "—" || actionInFlightRef.current) return
    setActionError("")

    if (isInsufficientBalance) {
      deposit()
      return
    }

    if (canPlaceBet) {
      actionInFlightRef.current = true
      triggerHaptic("medium")
      try {
        await placeBet(numericBet)
      } catch {
        setActionError("Не удалось принять ставку. Проверьте соединение.")
        triggerHaptic("error")
      } finally {
        actionInFlightRef.current = false
      }
      return
    }

    if (canCashout) {
      actionInFlightRef.current = true
      triggerHaptic("medium")
      try {
        await cashout()
        triggerHaptic("success")
      } catch {
        setActionError("Вывод не подтверждён сервером. Проверьте состояние раунда.")
        triggerHaptic("error")
      } finally {
        actionInFlightRef.current = false
      }
      return
    }
  }

  const guest = user.id === "—"
  const observing = isConnected && (isFlying || guest) && !myBet && !isBetLoading
  const label = !isConnected ? "Нет связи"
    : isCashoutLoading || myBet?.status === "cashout_pending" ? "Подтверждаем…"
    : myBet?.status === "cashed_out" ? "Забрано"
    : isBetLoading || myBet?.status === "placing" ? "Отправляем…"
    : canCashout ? "Забрать"
    : myBet && isWaiting ? "Ставка принята"
    : isInsufficientBalance ? "Пополнить"
    : isWaiting ? "Сделать ставку" : "Ставки закрыты"

  return (
    <div className="crash-controls">
      <div className="history" aria-label="Последние раунды">
        {crashHistory.map(round => (
          <span key={round.roundNumber} className={round.multiplier >= 2 ? "high" : ""}>
            ×{Number(round.multiplier).toFixed(2)}
          </span>
        ))}
      </div>
      <section className="bet" ref={betZoneRef}>
        <div className="bet-title">
          {observing ? <><Icon name="eye" size={18} />Вы наблюдаете</>
            : !isConnected ? (connectionStatus === "connecting" ? "Подключение…" : "Восстанавливаем связь…")
            : myBet?.status === "cashed_out" ? "Прибыль"
            : myBet ? "Ваша ставка" : "Ставка"}
          <Wallet />
        </div>
        {observing ? <div className="closed"><Icon name="lock" size={17} />{guest ? "Ставки доступны в Telegram" : "Ставки закрыты"}</div> : (
          <div className="bet-actions">
            <label className="bet-value">
              <Star />
              <input ref={betInputRef} type="text" inputMode="numeric" autoComplete="off"
                aria-label="Размер ставки в Stars"
                value={myBet?.status === "cashed_out" ? formatStars(cashedOutProfit) : myBet?.amount ?? betAmount}
                onFocus={handleBetFocus} onChange={handleBetChange} onBlur={handleBetBlur}
                disabled={!isConnected || !isWaiting || !!myBet || isBetLoading} placeholder="Сумма" />
            </label>
            <button type="button" className="action" disabled={!canPlaceBet && !canCashout && !isInsufficientBalance}
              onClick={handleMainAction} aria-busy={isCashoutLoading || isBetLoading}>{label}</button>
          </div>
        )}
        {actionError && <p className="error" role="alert">{actionError}</p>}
      </section>
      <section className="round-players">
        <h2>Ставки раунда <span>{isConnected ? livePlayers.length : "—"}</span></h2>
        {(!isConnected || !livePlayers.length) && (
          <div className="empty"><Icon name="friends" size={24} />{isConnected
            ? "В этом раунде пока нет ставок" : "Ставки появятся после подключения"}</div>
        )}
        {isConnected && livePlayers.map(item => {
          const player = item.user || {}
          return (
            <div className="player" key={item.id}>
              <span className="avatar">{(player.username || "Г").charAt(0).toUpperCase()}</span>
              <span className="identity"><b>{player.username || "Гость"}</b>
                <small>{getPlayerRank(player.casesOpened, player.crashGamesPlayed).name}</small>
              </span>
              {item.status === "cashed_out" && <span className="paid">×{Number(item.cashout_multiplier).toFixed(2)}</span>}
              <span className="amount"><Star />{formatStars(item.amount)}</span>
            </div>
          )
        })}
      </section>
    </div>
  )
}
