import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import Lottie from "lottie-react"
import { useMotion } from "../hooks/useMotion"

import { checkBonusChannel, getBonusState, getReferralState, prepareReferralShare, reserveBonusGift } from "../api"
import { useUser } from "../context/UserContext"
import { triggerHaptic } from "../utils/haptics"
import podarokAnimation from "../assets/animations/podarok.json"
import { channelUrl } from "../utils/channel"
import { AccountBar } from "../components/ui/Chrome"

const BONUS_REWARD_STORAGE_KEY = "ufo_bonus_reserved_reward"
const BOT_USERNAME = String(import.meta.env.VITE_BOT_USERNAME || "giftsonbot").replace(/^@/, "")
const SHARE_CACHE_PREFIX = "gifton_share_"
const DAILY_GIFT_LIMIT = 500

const bonusTasks = [
  { id: "invite_friend", title: "Пригласите друга", reward: 3, iconSrc: "/ui/ref.webp" },
  { id: "subscribe_channel", title: "Подпишитесь на канал", reward: 2, iconSrc: "/ui/ch.webp" },
  { id: "vote_channel", title: "Проголосуйте за канал", reward: 2, iconSrc: "/ui/golos.webp" },
]

function Bonus() {
  const navigate = useNavigate()
  const { user } = useUser()
  const motion = useMotion()
  const reserveInFlightRef = useRef(false)
  const shareInFlightRef = useRef(null)

  const [bonusState, setBonusState] = useState(null)
  const [reservation, setReservation] = useState("")
  const [referralCode, setReferralCode] = useState("")
  const [preparedShare, setPreparedShare] = useState(null)

  useEffect(() => {
    async function loadBonusState() {
      if (!user?.id || user.id === "—") return

      try {
        const [bonusData, referralData] = await Promise.all([
          getBonusState(user.id),
          getReferralState(user.id).catch(() => null),
        ])
        setBonusState(bonusData)
        setReferralCode(referralData?.referralCode || "")
      } catch {
        setReservation("Не удалось обновить данные о подарках.")
      }
    }

    loadBonusState()
  }, [user?.id])

  useEffect(() => {
    if (!user?.id || user.id === "—" || !referralCode) return
    if (!window.Telegram?.WebApp?.shareMessage) return

    try {
      const cached = JSON.parse(localStorage.getItem(`${SHARE_CACHE_PREFIX}${referralCode}`) || "null")
      if (cached?.id) {
        setPreparedShare(cached)
        return
      }
    } catch {}

    let cancelled = false

    const promise = prepareReferralShare({ telegram_id: user.id, referral_code: referralCode })
    shareInFlightRef.current = promise

    promise
      .then((prepared) => {
        if (cancelled) return

        if (prepared?.ok && prepared?.preparedInlineMessageId) {
          const share = { id: prepared.preparedInlineMessageId, fallbackText: prepared.fallbackText || "" }
          setPreparedShare(share)
          try {
            localStorage.setItem(`${SHARE_CACHE_PREFIX}${referralCode}`, JSON.stringify(share))
          } catch {}
        } else {
          setPreparedShare({ id: null, fallbackText: prepared?.fallbackText || "" })
        }
      })
      .catch((err) => console.error("BONUS SHARE PRELOAD ERROR:", err))
      .finally(() => {
        if (shareInFlightRef.current === promise) shareInFlightRef.current = null
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, referralCode])

  const claimedCount = Number(bonusState?.claimedCount || 0)
  const claimedLimit = Number(bonusState?.claimedLimit ?? DAILY_GIFT_LIMIT) || DAILY_GIFT_LIMIT
  const progressPercent = claimedLimit > 0 ? Math.min((claimedCount / claimedLimit) * 100, 100) : 0

  const hasReservedReward = (() => {
    if (bonusState?.dailyGiftReservedToday) return true

    try {
      const raw = localStorage.getItem(BONUS_REWARD_STORAGE_KEY)
      if (!raw) return false
      const parsed = JSON.parse(raw)
      if (!parsed?.reservedUntil) return false
      return String(parsed.ownerId) === String(user.id) && Number(parsed.reservedUntil) > Date.now()
    } catch {
      return false
    }
  })()

  const handleReserveGift = async () => {
    if (!user?.id || user.id === "—" || reserveInFlightRef.current || hasReservedReward || claimedCount >= claimedLimit) return

    reserveInFlightRef.current = true
    setReservation("pending")
    try {
      const result = await reserveBonusGift(user.id)
      if (!result?.ok) throw new Error("Missing confirmation")
    } catch {
      setReservation("Не удалось подтвердить резерв. Проверьте награды позже.")
      return
    } finally {
      reserveInFlightRef.current = false
    }

    const now = Date.now()
    const reservedUntil = now + 24 * 60 * 60 * 1000
    const rewardItem = {
      id: `bonus_podarok_${now}`,
      source: "bonus",
      dropId: "podarok",
      dropName: "Gift",
      png: "podarok",
      lottie: "/animations/spacetrash/podarok.json",
      priceStars: "25",
      priceGems: "0,15",
      status: "locked",
      createdAt: now,
      reservedUntil,
      conditions: {
        channelSubscribed: false,
        friendInvited: false,
      },
      ownerId: user.id,
    }

    try {
      localStorage.setItem(BONUS_REWARD_STORAGE_KEY, JSON.stringify(rewardItem))
    } catch {}

    setReservation("")
    navigate("/profile")
  }

  const openInviteShare = () => {
    if (!referralCode) return

    triggerHaptic("light")

    const tg = window.Telegram?.WebApp
    if (tg?.shareMessage && preparedShare?.id) {
      tg.shareMessage(preparedShare.id)
      return
    }

    const referralLink = `https://t.me/${BOT_USERNAME}?start=ref_${encodeURIComponent(referralCode)}`
    const text = preparedShare?.fallbackText || "Забирай бесплатный подарок каждый день!\n\nОткрывай кейсы и выигрывай NFT💙"
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(text)}`

    if (tg?.openTelegramLink) tg.openTelegramLink(shareUrl)
    else window.open(shareUrl, "_blank")
  }

  const checkChannelAfterOpen = () => {
    if (!user?.id || user.id === "—") return

    window.setTimeout(() => {
      checkBonusChannel(user.id)
        .then((result) => {
          setBonusState((prev) => ({
            ...(prev || {}),
            channelSubscribed: Boolean(result?.channelSubscribed),
          }))
        })
        .catch((err) => console.error("BONUS CHANNEL CHECK ERROR:", err))
    }, 900)
  }

  const openChannelTask = () => {
    triggerHaptic("light")
    const tg = window.Telegram?.WebApp

    if (tg?.openTelegramLink) tg.openTelegramLink(channelUrl(bonusState?.channelUsername))
    else window.open(channelUrl(bonusState?.channelUsername), "_blank")

    checkChannelAfterOpen()
  }

  const handleTaskClick = (taskId) => {
    if (taskId === "invite_friend") {
      openInviteShare()
      return
    }

    openChannelTask()
  }

  return (
    <div className="app">
      <AccountBar title="Награды" />
      <div className="bonus-page">
        <div className="bonus-section-heading">Ежедневный подарок</div>

        <div className="bonus-card">
          <div className="bonus-card-visual">
            <Lottie animationData={podarokAnimation} loop={motion} autoplay={motion} key={String(motion)} className="bonus-gift-lottie" />
          </div>

          <div className="bonus-event-title">Подарок за приглашение</div>

          <div className="bonus-event-subtitle">
            Зарезервируйте подарок и проверьте условия в инвентаре. Доступно один раз в день.
          </div>

          {bonusState && <>
            <div className="bonus-event-progress">
              <div className="bonus-event-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="bonus-event-progress-meta">
              <span>Зарезервировано</span>
              <span>{claimedCount}/{claimedLimit}</span>
            </div>
          </>}
          {reservation && reservation !== "pending" && <p className="error" role="alert">{reservation}</p>}

          <button
            type="button"
            className="bonus-open-sheet-btn"
            onClick={handleReserveGift}
            disabled={user.id === "—" || hasReservedReward || reservation === "pending" || claimedCount >= claimedLimit}
          >
            {user.id === "—" ? "Доступно в Telegram" : hasReservedReward ? "Уже зарезервирован" : reservation === "pending" ? "Проверяем…"
              : claimedCount >= claimedLimit ? "Все подарки разобраны" : "Зарезервировать подарок"}
          </button>
        </div>

        <div className="bonus-section-heading bonus-tasks-heading">Задания</div>

        <div className="bonus-tasks-list">
          {bonusTasks.map((task) => {
            return (
              <button
                key={task.id}
                type="button"
                className="bonus-task-card"
                onClick={() => handleTaskClick(task.id)}
              >
                <img src={task.iconSrc} alt="" className="bonus-task-icon" draggable={false} />
                <span className="bonus-task-title">{task.title}</span>
                <span className="bonus-task-reward">
                  <img src="/orbit/star.webp" alt="" className="bonus-task-star" draggable={false} />
                  <span>+{task.reward}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default Bonus
