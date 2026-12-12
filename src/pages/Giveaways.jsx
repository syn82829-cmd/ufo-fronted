import { Icon } from "../components/ui/Icons"
import { useEffect, useRef, useState } from "react"
import Lottie from "lottie-react"
import { useMotion } from "../hooks/useMotion"

import { getReferralState, prepareReferralShare } from "../api"
import { useUser } from "../context/UserContext"
import { triggerHaptic } from "../utils/haptics"
import friendsAnimation from "../assets/animations/frms.json"
import zarAnimation from "../assets/animations/zar.json"
import vivAnimation from "../assets/animations/viv.json"
import { AccountBar } from "../components/ui/Chrome"

const BOT_USERNAME = String(import.meta.env.VITE_BOT_USERNAME || "giftsonbot").replace(/^@/, "")
const SHARE_CACHE_PREFIX = "gifton_share_"

function formatNumber(value) {
  return String(Number(value || 0))
}

function Giveaways() {
  const { user } = useUser()
  const motion = useMotion()
  const prepareInFlightRef = useRef(null)
  const [referralState, setReferralState] = useState(null)
  const [preparedShare, setPreparedShare] = useState(null)
  const [copied, setCopied] = useState(false)

  const referralCode = referralState?.referralCode || "--------"
  const totalEarned = formatNumber(referralState?.totalEarned)
  const withdrawn = formatNumber(referralState?.withdrawn)
  const available = formatNumber(referralState?.available)

  useEffect(() => {
    let cancelled = false

    async function loadReferralState() {
      if (!user?.id || user.id === "—") return

      try {
        const data = await getReferralState(user.id)
        if (!cancelled) {
          setReferralState(data)
        }
      } catch (error) {
        console.error("REFERRAL STATE LOAD ERROR:", error)
      }
    }

    loadReferralState()

    return () => {
      cancelled = true
    }
  }, [user?.id])

  useEffect(() => {
    if (!user?.id || user.id === "—" || !referralCode || referralCode === "--------") return
    if (!window.Telegram?.WebApp?.shareMessage) return

    const cacheKey = `${SHARE_CACHE_PREFIX}${referralCode}`

    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || "null")
      if (cached?.id) {
        setPreparedShare(cached)
        return
      }
    } catch {}

    let cancelled = false

    const promise = prepareReferralShare({
      telegram_id: user.id,
      referral_code: referralCode,
    })

    prepareInFlightRef.current = promise

    promise
      .then((prepared) => {
        if (cancelled) return

        if (prepared?.ok && prepared?.preparedInlineMessageId) {
          const share = {
            id: prepared.preparedInlineMessageId,
            fallbackText: prepared.fallbackText || "",
          }
          setPreparedShare(share)
          try { localStorage.setItem(cacheKey, JSON.stringify(share)) } catch {}
        } else {
          setPreparedShare({
            id: null,
            fallbackText: prepared?.fallbackText || "",
          })
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error("PRELOAD REFERRAL SHARE ERROR:", error)
        }
      })
      .finally(() => {
        if (prepareInFlightRef.current === promise) {
          prepareInFlightRef.current = null
        }
      })

    return () => {
      cancelled = true
    }
  }, [user?.id, referralCode])

  const copyReferralCode = async () => {
    if (!referralCode || referralCode === "--------") return

    try {
      triggerHaptic("light")
      await navigator.clipboard?.writeText(referralCode)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1400)
    } catch (error) {
      console.error("COPY REFERRAL CODE ERROR:", error)
    }
  }

  const openFallbackShare = (fallbackText) => {
    const referralLink = `https://t.me/${BOT_USERNAME}?start=ref_${encodeURIComponent(referralCode)}`
    const text = fallbackText || "Забирай бесплатный подарок каждый день!\n\nОткрывай кейсы и выигрывай NFT💙"
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(text)}`
    const tg = window.Telegram?.WebApp

    if (tg?.openTelegramLink) {
      tg.openTelegramLink(shareUrl)
      return
    }

    window.open(shareUrl, "_blank")
  }

  const inviteFriend = () => {
    if (!referralCode || referralCode === "--------") return

    triggerHaptic("light")

    const tg = window.Telegram?.WebApp

    try {
      if (tg?.shareMessage && preparedShare?.id) {
        tg.shareMessage(preparedShare.id)
        return
      }
    } catch (error) {
      console.error("PREPARED REFERRAL SHARE ERROR:", error)
    }

    openFallbackShare(preparedShare?.fallbackText)
  }

  return (
    <div className="app">
      <AccountBar title="Друзья" />
      <div className="friends-page">
        <div className="friends-hero-visual">
          <Lottie animationData={friendsAnimation} loop={motion} autoplay={motion} key={String(motion)} className="friends-hero-lottie" />
        </div>

        <div className="friends-hero-text">
          Получайте 15% от пополнений друзей, которых пригласили.
        </div>

        <button
          type="button"
          className="friends-invite-btn ready"
          onClick={inviteFriend}
          disabled={!referralCode || referralCode === "--------"}
        >
          Пригласить друга
        </button>

        <div className="friends-stats-grid">
          <div className="friends-stat-card">
            <div className="friends-stat-top">
              <div className="friends-stat-lottie-wrap">
                <Lottie animationData={zarAnimation} loop={motion} autoplay={motion} key={String(motion)} className="friends-stat-lottie" />
              </div>
              <span className="friends-stat-value">{totalEarned}</span>
            </div>
            <div className="friends-stat-label">Всего заработано</div>
          </div>

          <div className="friends-stat-card">
            <div className="friends-stat-top">
              <div className="friends-stat-lottie-wrap">
                <Lottie animationData={vivAnimation} loop={motion} autoplay={motion} key={String(motion)} className="friends-stat-lottie" />
              </div>
              <span className="friends-stat-value">{withdrawn}</span>
            </div>
            <div className="friends-stat-label">Выведено</div>
          </div>
        </div>

        <div className="friends-withdraw-card">
          <div className="friends-withdraw-top">
            <div className="friends-withdraw-title-row">
              <img src="/orbit/star.webp" alt="" className="friends-withdraw-star" draggable={false} />
              <span className="friends-withdraw-value">{available}</span>
            </div>
            <div className="friends-withdraw-label">Доступно для вывода</div>
          </div>

          <button type="button" className="friends-withdraw-btn" disabled>
            Вывести
          </button>
        </div>

        <div className="friends-referral-section">
          <div className="friends-referral-title">Реферальный промокод</div>

          <div className="friends-referral-card">
            <button type="button" className="friends-referral-code-row" onClick={copyReferralCode}>
              <span className="friends-referral-code">{referralCode}</span>
              <span className="friends-referral-edit" aria-hidden="true"><Icon name="copy" size={18} /></span>
            </button>

            <div className="friends-referral-bonus">
              <span className="friends-referral-bonus-line">При оплате с вашим промокодом</span>
              <span className="friends-referral-bonus-line">
                друг получит
                <span className="friends-referral-star-bonus">
                  +50
                  <img src="/orbit/star.webp" alt="" className="friends-referral-star" draggable={false} />
                </span>
              </span>
              <span className="friends-referral-bonus-line">и станет вашим рефералом</span>
            </div>

            <div className="friends-referral-hint">
              {copied ? "Промокод скопирован" : "Нажмите на код, чтобы скопировать"}
            </div>
          </div>
        </div>
      </div>


    </div>
  )
}

export default Giveaways
