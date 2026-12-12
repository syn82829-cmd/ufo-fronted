import { useParams, useNavigate } from "react-router-dom"
import { useLayoutEffect, useMemo, useRef, useState, useEffect } from "react"
import Lottie from "lottie-react"

import { cases } from "../data/cases"
import {
  openCaseRequest,
  openFreeCase,
  sellInventoryItem,
  getFreeCaseState,
  checkBonusChannel,
} from "../api"
import { useUser } from "../context/UserContext"
import { triggerHaptic } from "../utils/haptics"
import useCaseAnimations from "../hooks/useCaseAnimations"
import CaseHeader from "../components/case/CaseHeader"
import CaseRoulette from "../components/case/CaseRoulette"
import { centeredReelOffset, makeReelKeyframes } from "../utils/rouletteMotion"
import { buildDropLightTones } from "../utils/dropLightTones"
import CaseDropsGrid from "../components/case/CaseDropsGrid"
import CaseResultModal from "../components/case/CaseResultModal"
import CaseInfoBlock from "../components/case/CaseInfoBlock"

const pngSrcByDrop = (drop) => `/drops/${drop?.png}.webp`

const formatStars = (value) => {
  if (value == null || value === "") return "0"
  return String(value).replace(/[.\s]/g, "")
}

function CasePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, refreshUser } = useUser()
  const caseData = cases[id]

  const [activeDrop, setActiveDrop] = useState(null)
  const [phase, setPhase] = useState("idle") // idle | preparing | spinning | result
  const [resultId, setResultId] = useState(null)
  const [resultInventoryItemId, setResultInventoryItemId] = useState(null)
  const [reelItems, setReelItems] = useState([])
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [freeCaseState, setFreeCaseState] = useState(null)
  const [isFreeCaseLoading, setIsFreeCaseLoading] = useState(false)
  const [isCheckingFreeCaseChannel, setIsCheckingFreeCaseChannel] = useState(false)
  const [caseInviteAnim, setCaseInviteAnim] = useState(null)
  const [demoMode, setDemoMode] = useState(() => {
    try {
      return localStorage.getItem("ufo_demo_mode") === "true"
    } catch {
      return false
    }
  })

  const wrapRef = useRef(null)
  const reelRef = useRef(null)
  const imgRef = useRef(null)
  const lineRef = useRef(null)

  const pendingRef = useRef(null)
  const spinStartedRef = useRef(false)
  const openLockRef = useRef(false)
  const preloadPromiseRef = useRef(null)
  const preloadKeyRef = useRef("")

  useEffect(() => {
    try {
      localStorage.setItem("ufo_demo_mode", String(demoMode))
    } catch {
      // ignore
    }
  }, [demoMode])

  const isInviteCase = caseData?.type === "invite"

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    document.body.scrollTop = 0
    document.documentElement.scrollTop = 0

    const root = document.getElementById("root")
    if (root) {
      root.scrollTop = 0
    }

    const app = document.querySelector(".app")
    if (app) {
      app.scrollTop = 0
    }

    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      document.body.scrollTop = 0
      document.documentElement.scrollTop = 0

      if (root) {
        root.scrollTop = 0
      }

      if (app) {
        app.scrollTop = 0
      }
    })
  }, [id])

  const animationsById = useCaseAnimations(caseData?.drops || [])

  const dropMap = useMemo(() => {
    return Object.fromEntries(((caseData?.drops) || []).map((drop) => [drop.id, drop]))
  }, [caseData?.drops])

  const dropLightTones = useMemo(() => buildDropLightTones(caseData?.drops || []), [caseData?.drops])

  const safeDrops = useMemo(() => {
    return ((caseData?.drops) || []).filter((drop) => {
      if (!drop) return false
      if (!drop.chance || drop.chance <= 0) return false
      if (!drop.png || drop.png === "placeholder") return false
      return true
    })
  }, [caseData?.drops])

  const resultDrop = useMemo(() => {
    return resultId ? dropMap[resultId] || null : null
  }, [dropMap, resultId])

  const casePrice = Number(caseData?.price || 0)
  const telegramId = user?.id
  const userBalance = Number(user?.balance || 0)
  const missingStars = Math.max(casePrice - userBalance, 0)

  const hasEnoughBalance = userBalance >= casePrice
  const canOpenPaidCase = demoMode || hasEnoughBalance
  const canOpenInviteCase = Boolean(freeCaseState?.canOpen)
  const canOpenCase = isInviteCase ? canOpenInviteCase : canOpenPaidCase

  const isPreparingOrSpinning = phase === "preparing" || phase === "spinning"
  const isSpinning = isPreparingOrSpinning
  const isInfoLayout = caseData?.specialLayout === "info"

  const navigateWithHaptic = (...args) => {
    triggerHaptic("light")
    navigate(...args)
  }

  const preloadAllPng = async () => {
    const uniq = Array.from(new Set(safeDrops.map((drop) => pngSrcByDrop(drop))))
    await Promise.all(
      uniq.map(
        (src) =>
          new Promise((resolve) => {
            const img = new Image()
            img.onload = resolve
            img.onerror = resolve
            img.src = src
          })
      )
    )
  }

  useEffect(() => {
    if (!safeDrops.length) return

    const key = safeDrops.map((drop) => `${drop.id}:${drop.png}`).join("|")
    if (preloadKeyRef.current === key && preloadPromiseRef.current) return

    preloadKeyRef.current = key
    preloadPromiseRef.current = preloadAllPng()
  }, [safeDrops])

  useEffect(() => {
    if (resultDrop?.id) {
      triggerHaptic("success")
    }
  }, [resultDrop?.id])

  useEffect(() => {
    let cancelled = false

    async function loadInviteAnim() {
      if (!isInviteCase || !caseData?.inviteLottie) {
        setCaseInviteAnim(null)
        return
      }

      try {
        const res = await fetch(caseData.inviteLottie)
        if (!res.ok) {
          throw new Error(`Failed to load invite lottie: ${res.status}`)
        }

        const data = await res.json()

        if (!cancelled) {
          setCaseInviteAnim(data)
        }
      } catch (err) {
        console.error("INVITE LOTTIE LOAD ERROR:", err)
        if (!cancelled) {
          setCaseInviteAnim(null)
        }
      }
    }

    loadInviteAnim()

    return () => {
      cancelled = true
    }
  }, [isInviteCase, caseData?.inviteLottie])

  useEffect(() => {
    async function loadFreeCaseState() {
      if (!isInviteCase) {
        setFreeCaseState(null)
        setIsFreeCaseLoading(false)
        return
      }

      if (!telegramId || telegramId === "—") {
        setFreeCaseState(null)
        setIsFreeCaseLoading(false)
        return
      }

      try {
        setIsFreeCaseLoading(true)
        const data = await getFreeCaseState({
          telegram_id: telegramId,
          caseId: caseData.id,
        })
        setFreeCaseState(data)
      } catch (err) {
        console.error("FREE CASE STATE LOAD ERROR:", err)
        setFreeCaseState(null)
      } finally {
        setIsFreeCaseLoading(false)
      }
    }

    if (caseData?.id) {
      loadFreeCaseState()
    }
  }, [isInviteCase, telegramId, caseData?.id])

  const handleOpenChannel = () => {
    triggerHaptic("light")

    const tg = window.Telegram?.WebApp

    if (tg?.openTelegramLink) {
      tg.openTelegramLink("https://t.me/ufomochannel")
      return
    }

    window.open("https://t.me/ufomochannel", "_blank")
  }

  const handleCheckFreeCaseChannel = async () => {
    if (!telegramId || isCheckingFreeCaseChannel || !isInviteCase) return

    try {
      triggerHaptic("light")
      setIsCheckingFreeCaseChannel(true)

      const result = await checkBonusChannel(telegramId)

      setFreeCaseState((prev) => {
        const invitesCount = Number(prev?.invitesCount || 0)
        const invitesRequired = Number(prev?.invitesRequired || caseData?.invitesRequired || 0)
        const nextChannelSubscribed = Boolean(result?.channelSubscribed)

        return {
          ...(prev || {}),
          invitesCount,
          invitesRequired,
          channelSubscribed: nextChannelSubscribed,
          canOpen: nextChannelSubscribed && invitesCount >= invitesRequired,
        }
      })
    } catch (err) {
      console.error("FREE CASE CHANNEL CHECK ERROR:", err)
    } finally {
      setIsCheckingFreeCaseChannel(false)
    }
  }

  const nextFrame = () =>
    new Promise((resolve) => {
      requestAnimationFrame(() => resolve())
    })

  const waitForRouletteImages = async (timeoutMs = 1800) => {
    const startedAt = performance.now()

    while (performance.now() - startedAt < timeoutMs) {
      await nextFrame()
      await nextFrame()

      const reel = reelRef.current
      if (!reel) continue

      const imgs = Array.from(reel.querySelectorAll(".roulette-png"))
      if (!imgs.length) continue

      const allReady = imgs.every((img) => img.complete && img.naturalWidth > 0)
      if (allReady) return true
    }

    return false
  }

  const handleClick = (dropId) => {
    triggerHaptic("light")

    if (activeDrop === dropId) {
      setActiveDrop(null)
      setTimeout(() => setActiveDrop(dropId), 10)
    } else {
      setActiveDrop(dropId)
    }
  }

  const pickWeighted = () => {
    const totalWeight = safeDrops.reduce((sum, drop) => sum + (drop.chance || 0), 0)
    if (!totalWeight) return null

    let roll = Math.random() * totalWeight

    for (const drop of safeDrops) {
      roll -= drop.chance || 0
      if (roll <= 0) return drop.id
    }

    return safeDrops[safeDrops.length - 1]?.id || null
  }

  const randDropId = () => {
    return safeDrops[Math.floor(Math.random() * safeDrops.length)]?.id || null
  }

  const buildSpinItems = (winnerId) => {
    const containerWidth =
      wrapRef.current?.getBoundingClientRect().width ||
      imgRef.current?.getBoundingClientRect().width ||
      320

    const approxStep = 124
    const visible = Math.ceil(containerWidth / approxStep)

    // Fewer offscreen cards means less layout and paint work in WebViews.
    const winIndex = 42 + Math.floor(Math.random() * 7)
    const totalItems = winIndex + visible + 12

    const items = new Array(totalItems)
    for (let i = 0; i < totalItems; i++) {
      if (i === winIndex) {
        items[i] = winnerId
      } else {
        items[i] = randDropId()
      }
    }

    const otherDrops = safeDrops.filter((drop) => drop.id !== winnerId)
    const otherDropId = () =>
      otherDrops[Math.floor(Math.random() * otherDrops.length)]?.id || winnerId

    if (items[winIndex - 1] === winnerId) items[winIndex - 1] = otherDropId()
    if (items[winIndex + 1] === winnerId) items[winIndex + 1] = otherDropId()

    pendingRef.current = {
      winner: winnerId,
      winIndex,
      durationMs: 5400,
    }

    return items
  }

  const resetResultState = () => {
    setResultId(null)
    setResultInventoryItemId(null)
    setReelItems([])
    pendingRef.current = null
    spinStartedRef.current = false
    setPhase("idle")
    openLockRef.current = false

    if (reelRef.current) {
      reelRef.current.style.transition = "none"
      reelRef.current.style.transform = "translate3d(0px,0,0)"
    }
  }

  const openCase = async () => {
    if (!canOpenCase) return
    if (openLockRef.current) return
    if (phase === "preparing" || phase === "spinning") return
    if (!safeDrops.length) return

    openLockRef.current = true

    try {
      triggerHaptic("medium")

      setResultId(null)
      setResultInventoryItemId(null)
      setReelItems([])
      pendingRef.current = null
      spinStartedRef.current = false
      setPhase("preparing")

      if (preloadPromiseRef.current) {
        await preloadPromiseRef.current
      } else {
        await preloadAllPng()
      }

      let winnerId = null
      let inventoryItemId = null

      if (demoMode && !isInviteCase) {
        winnerId = pickWeighted()
      } else {
        if (!telegramId) {
          throw new Error("Telegram user not ready")
        }

        const data = isInviteCase
          ? await openFreeCase({
              telegram_id: telegramId,
              caseId: caseData.id,
            })
          : await openCaseRequest({
              telegram_id: telegramId,
              caseId: caseData.id,
            })

        winnerId = data?.drop?.dropId || null
        inventoryItemId = data?.drop?.id || null

        await refreshUser()
      }

      if (!winnerId) {
        openLockRef.current = false
        setPhase("idle")
        return
      }

      setResultInventoryItemId(inventoryItemId)

      const items = buildSpinItems(winnerId)
      setReelItems(items)

      await nextFrame()
      await nextFrame()
      await waitForRouletteImages()

      setPhase("spinning")
    } catch (err) {
      triggerHaptic("error")
      console.error("OPEN CASE ERROR:", err)

      if (!demoMode || isInviteCase) {
        await refreshUser().catch(() => {})
      }

      openLockRef.current = false
      setPhase("idle")
    }
  }

  useLayoutEffect(() => {
    if (phase !== "spinning" || !reelRef.current || !wrapRef.current) return undefined
    if (!pendingRef.current || !reelItems.length || spinStartedRef.current) return undefined

    const reel = reelRef.current
    const wrap = wrapRef.current
    const { winner, winIndex, durationMs } = pendingRef.current
    let frameOne = 0
    let frameTwo = 0
    let fallbackTimer = 0
    let settlingTimer = 0
    let revealTimer = 0
    let animation = null
    let finalOffset = 0
    let finished = false
    let disposed = false

    const finish = () => {
      if (finished || disposed) return
      finished = true
      window.clearTimeout(fallbackTimer)
      window.clearTimeout(settlingTimer)
      reel.removeEventListener("transitionend", handleTransitionEnd)

      // Commit the precise destination before cancelling the filled animation.
      reel.style.transition = "none"
      reel.style.transform = "translate3d(-" + finalOffset + "px, 0, 0)"
      animation?.cancel()
      reel.style.willChange = "auto"
      wrap.classList.remove("roulette-window--settling")
      wrap.classList.add("roulette-window--arrived")

      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
      revealTimer = window.setTimeout(() => {
        if (disposed) return
        setResultId(winner)
        setPhase("result")
      }, reducedMotion ? 100 : 280)
    }

    const handleTransitionEnd = (event) => {
      if (event.target === reel && event.propertyName === "transform") finish()
    }

    const start = () => {
      if (disposed || !reel.isConnected) return

      const winnerItem = reel.querySelectorAll(".roulette-item")[winIndex]
      if (!winnerItem) {
        finish()
        return
      }

      const viewportWidth = wrap.getBoundingClientRect().width || 320
      const reelWidth = reel.scrollWidth
      finalOffset = centeredReelOffset({
        winnerLeft: winnerItem.offsetLeft,
        winnerWidth: winnerItem.offsetWidth,
        viewportWidth,
        reelWidth,
        devicePixelRatio: window.devicePixelRatio || 1,
      })

      reel.style.transition = "none"
      reel.style.transform = "translate3d(0, 0, 0)"
      void reel.offsetWidth
      spinStartedRef.current = true

      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
      if (reducedMotion) {
        reel.style.transform = "translate3d(-" + finalOffset + "px, 0, 0)"
        fallbackTimer = window.setTimeout(finish, 100)
        return
      }

      reel.style.willChange = "transform"
      if (typeof reel.animate === "function") {
        // Keyframes approximate a continuous velocity curve on the compositor.
        animation = reel.animate(makeReelKeyframes(finalOffset), {
          duration: durationMs,
          easing: "linear",
          fill: "forwards",
        })
        animation.onfinish = finish
      } else {
        // Older WebViews still get a predictable eased, GPU-composited fallback.
        reel.addEventListener("transitionend", handleTransitionEnd)
        reel.style.transition =
          "transform " + durationMs + "ms cubic-bezier(0.16, 0.72, 0.17, 1)"
        reel.style.transform = "translate3d(-" + finalOffset + "px, 0, 0)"
      }

      settlingTimer = window.setTimeout(() => {
        if (!disposed) wrap.classList.add("roulette-window--settling")
      }, Math.max(0, durationMs - 850))

      // Backgrounded Telegram WebViews may not dispatch an animation event.
      fallbackTimer = window.setTimeout(finish, durationMs + 500)
    }

    frameOne = requestAnimationFrame(() => {
      frameTwo = requestAnimationFrame(start)
    })

    return () => {
      disposed = true
      cancelAnimationFrame(frameOne)
      cancelAnimationFrame(frameTwo)
      window.clearTimeout(fallbackTimer)
      window.clearTimeout(settlingTimer)
      window.clearTimeout(revealTimer)
      reel.removeEventListener("transitionend", handleTransitionEnd)
      animation?.cancel()
      reel.style.willChange = "auto"
      wrap.classList.remove("roulette-window--settling", "roulette-window--arrived")
    }
  }, [phase, reelItems])

  useEffect(() => {
    if (phase === "idle" || phase === "result") {
      openLockRef.current = false
    }
  }, [phase])

  const sellItem = () => {
    triggerHaptic("light")
    resetResultState()
  }

  const openAgain = async () => {
    if (openLockRef.current) return

    try {
      triggerHaptic("medium")
      openLockRef.current = true

      if (!demoMode && telegramId && resultInventoryItemId) {
        await sellInventoryItem({
          telegram_id: telegramId,
          inventoryItemId: resultInventoryItemId,
        })

        await refreshUser()
      }

      triggerHaptic("success")
    } catch (err) {
      triggerHaptic("error")
      console.error("SELL ITEM ERROR:", err)
      await refreshUser().catch(() => {})
    } finally {
      resetResultState()
    }
  }

  const openButtonText =
    phase === "preparing"
      ? "Загрузка…"
      : phase === "spinning"
        ? "Крутится…"
        : "Открыть кейс"

  const invitesRequired = Number(freeCaseState?.invitesRequired || caseData?.invitesRequired || 0)
  const invitesCount = Number(freeCaseState?.invitesCount || 0)
  const channelDone = Boolean(freeCaseState?.channelSubscribed)
  const invitesDone = invitesCount >= invitesRequired && invitesRequired > 0
  const showInviteOpenButton = !isFreeCaseLoading && canOpenInviteCase && !isPreparingOrSpinning

  if (!caseData) {
    return <div className="app">Case config missing</div>
  }

  return (
    <div className={`app casepage-app ${isPreparingOrSpinning ? "casepage-app--cinematic" : ""}`}>
      <CaseHeader
        caseData={caseData}
        isSpinning={isSpinning}
        imgRef={imgRef}
        navigate={navigateWithHaptic}
        onOpenSettings={() => {
          triggerHaptic("light")
          setIsSettingsOpen((prev) => !prev)
        }}
      />

      {isSettingsOpen && !resultDrop && !isInviteCase && (
        <div className="case-settings-panel">
          <div className="case-settings-row">
            <div className="case-settings-copy">
              <div className="case-settings-title">Демо-режим</div>
              <div className="case-settings-text">
                Открытие кейсов без списания Stars
              </div>
            </div>

            <button
              type="button"
              className={`case-settings-toggle ${demoMode ? "active" : ""}`}
              onClick={() => {
                triggerHaptic("light")
                setDemoMode((prev) => !prev)
              }}
            >
              <span className="case-settings-toggle-thumb" />
            </button>
          </div>
        </div>
      )}

      {!resultDrop && (
        <div className="casepage-action-stack">
          {isInviteCase ? (
            isPreparingOrSpinning ? (
              <button type="button" className="casepage-open-btn" disabled>
                {openButtonText}
              </button>
            ) : showInviteOpenButton ? (
              <button
                type="button"
                className="casepage-open-btn"
                onClick={openCase}
              >
                Открыть кейс
              </button>
            ) : (
              <div className="case-invite-block">
                <div className="case-invite-title">
                  Выполните условия:
                </div>

                <div className={`case-invite-row ${invitesDone ? "done" : ""}`}>
                  <div className={`case-invite-check ${invitesDone ? "done" : ""}`}>
                    {invitesDone ? "✓" : ""}
                  </div>

                  <div className="case-invite-main">
                    <div className="case-invite-text">
                      Пригласить {invitesRequired} друзей
                    </div>
                    <div className="case-invite-progress">
                      {invitesCount}/{invitesRequired}
                    </div>
                  </div>
                </div>

                <div className={`case-invite-row ${channelDone ? "done" : ""}`}>
                  <button
                    type="button"
                    className={`case-invite-check ${channelDone ? "done" : ""}`}
                    onClick={handleCheckFreeCaseChannel}
                    disabled={isCheckingFreeCaseChannel}
                  >
                    {channelDone ? "✓" : ""}
                  </button>

                  <div className="case-invite-main">
                    <div className="case-invite-text">
                      Подписаться на{" "}
                      <button
                        type="button"
                        className="case-invite-link"
                        onClick={handleOpenChannel}
                      >
                        канал
                      </button>
                    </div>
                    <div className="case-invite-progress">
                      {channelDone ? "1/1" : "0/1"}
                    </div>
                  </div>
                </div>

                <div className="case-invite-right">
                  {caseInviteAnim && (
                    <Lottie
                      animationData={caseInviteAnim}
                      loop
                      autoplay
                      className="case-invite-lottie"
                    />
                  )}
                </div>
              </div>
            )
          ) : isPreparingOrSpinning ? (
            <button type="button" className="casepage-open-btn" disabled>
              {openButtonText}
            </button>
          ) : canOpenPaidCase ? (
            <button
              type="button"
              className="casepage-open-btn"
              onClick={openCase}
            >
              {openButtonText}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="casepage-balance-warning-btn"
                disabled
              >
                <span>Недостаточно</span>
                <img
                  src="/ui/star.PNG"
                  className="casepage-balance-warning-icon"
                  alt=""
                  draggable={false}
                />
                <span>{formatStars(missingStars)}</span>
              </button>

              <button
                type="button"
                className="casepage-topup-btn"
                onClick={() => {
                  triggerHaptic("light")
                  navigate("/profile")
                }}
              >
                Пополнить баланс
              </button>
            </>
          )}
        </div>
      )}

      <CaseRoulette
        isSpinning={isSpinning}
        phase={phase}
        wrapRef={wrapRef}
        lineRef={lineRef}
        reelRef={reelRef}
        reelItems={reelItems}
        dropMap={dropMap}
        dropLightTones={dropLightTones}
        pngSrcByDrop={pngSrcByDrop}
      />

      {!isInfoLayout && !isSpinning && (
        <div className="case-drops-heading">
          Возможный выигрыш
        </div>
      )}

      {!isSpinning &&
        (isInfoLayout ? (
          <CaseInfoBlock caseData={caseData} />
        ) : (
          <CaseDropsGrid
            drops={caseData.drops}
            dropLightTones={dropLightTones}
            activeDrop={activeDrop}
            animationsById={animationsById}
            handleClick={handleClick}
          />
        ))}

      <CaseResultModal
        resultDrop={resultDrop}
        lightTone={dropLightTones[resultDrop?.id] || "ice"}
        pngSrcByDrop={pngSrcByDrop}
        sellItem={sellItem}
        openAgain={openAgain}
      />
    </div>
  )
}

export default CasePage
