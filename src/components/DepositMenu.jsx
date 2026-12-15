import { useTelegramBack } from "../hooks/useTelegramBack"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { createStarsInvoice } from "../api"
import { useUser } from "../context/UserContext"
import { triggerHaptic } from "../utils/haptics"
import { MIN_STARS, MAX_STARS, BONUS_TIERS, getBonusPercent, getCreditAmount } from "../utils/starsDepositPresentation"

const PRESETS = [...BONUS_TIERS].reverse()
const formatStars = (value) => new Intl.NumberFormat("ru-RU").format(Number(value) || 0)
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

function DepositMenu({ isOpen, onClose }) {
  const { user, refreshUser } = useUser()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const overlayRef = useRef(null)
  const inputRef = useRef(null)
  const isEditingRef = useRef(false)
  const keyboardVisibleRef = useRef(false)
  const backdropDownRef = useRef(null)
  const actionLockRef = useRef(false)
  const closeTimerRef = useRef(null)
  const initialViewportHeightRef = useRef(0)

  const [isLoading, setIsLoading] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState("idle")
  const [errorText, setErrorText] = useState("")
  const [amount, setAmount] = useState(String(MIN_STARS))
  const [activeTab, setActiveTab] = useState("stars")
  const [isEditing, setIsEditing] = useState(false)
  const [keyboardVisible, setKeyboardVisible] = useState(false)

  // Keep the modal at body level, outside the scrolling home page. Never
  // position:fixed the body itself: WKWebView jumps when focusing an input
  // inside a fixed body, and the synthetic tap can hit the backdrop.
  useLayoutEffect(() => {
    if (!isOpen) return undefined

    const html = document.documentElement
    const body = document.body
    const oldHtmlOverflow = html.style.overflow
    const oldBodyOverflow = body.style.overflow
    html.classList.add("ufo-deposit-open")
    html.style.overflow = "hidden"
    body.style.overflow = "hidden"

    const viewport = window.visualViewport
    initialViewportHeightRef.current = Math.max(
      window.innerHeight,
      viewport?.height || 0
    )

    const syncViewport = () => {
      const currentHeight = Math.round(viewport?.height || window.innerHeight)
      const top = Math.max(0, Math.round(viewport?.offsetTop || 0))
      const keyboard = initialViewportHeightRef.current - currentHeight - top > 135
      keyboardVisibleRef.current = keyboard
      setKeyboardVisible((current) => current === keyboard ? current : keyboard)

      const overlay = overlayRef.current
      if (overlay) {
        overlay.style.setProperty("--deposit-visible-height", currentHeight + "px")
        overlay.style.setProperty("--deposit-visible-top", top + "px")
      }
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape" && !actionLockRef.current) {
        if (document.activeElement === inputRef.current) {
          inputRef.current.blur()
        } else {
          onCloseRef.current()
        }
      }
    }

    syncViewport()
    viewport?.addEventListener("resize", syncViewport)
    viewport?.addEventListener("scroll", syncViewport)
    window.addEventListener("resize", syncViewport)
    document.addEventListener("keydown", onKeyDown)

    return () => {
      viewport?.removeEventListener("resize", syncViewport)
      viewport?.removeEventListener("scroll", syncViewport)
      window.removeEventListener("resize", syncViewport)
      document.removeEventListener("keydown", onKeyDown)
      html.classList.remove("ufo-deposit-open")
      html.style.overflow = oldHtmlOverflow
      body.style.overflow = oldBodyOverflow
      keyboardVisibleRef.current = false
      isEditingRef.current = false
      backdropDownRef.current = null
    }
  }, [isOpen])

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
  }, [])

  const dismissKeyboard = () => {
    inputRef.current?.blur()
    isEditingRef.current = false
    setIsEditing(false)
  }

  const closeSheet = () => {
    if (actionLockRef.current || isLoading) return
    dismissKeyboard()
    setPaymentStatus("idle")
    setErrorText("")
    onCloseRef.current()
  }

  useTelegramBack(isOpen, () => {
    if (actionLockRef.current || isLoading) return
    if (document.activeElement === inputRef.current) dismissKeyboard()
    else closeSheet()
  }, 2)

  if (!isOpen) return null

  const numericAmount = Math.max(0, Math.floor(Number(amount || 0)))
  const bonusPercent = getBonusPercent(numericAmount)
  const creditAmount = getCreditAmount(numericAmount)
  const canDeposit = user.id !== "—" && numericAmount >= MIN_STARS &&
    numericAmount <= MAX_STARS &&
    activeTab === "stars" &&
    !isLoading
  const editing = isEditing || keyboardVisible

  // Close on an intentional backdrop pointer gesture only. In iOS Telegram,
  // keyboard opening/resize can dispatch clicks to the shifted backdrop; a
  // synthetic click without an originating pointer-down must NEVER close it.
  const onBackdropPointerDown = (event) => {
    backdropDownRef.current = {
      pointerId: event.pointerId,
      backdrop: event.target === event.currentTarget,
      wasEditing: isEditingRef.current || keyboardVisibleRef.current,
    }
  }
  const onBackdropPointerUp = (event) => {
    const gesture = backdropDownRef.current
    backdropDownRef.current = null
    if (!gesture || !gesture.backdrop || gesture.pointerId !== event.pointerId ||
        event.target !== event.currentTarget) return
    if (gesture.wasEditing || isEditingRef.current || keyboardVisibleRef.current) {
      dismissKeyboard()
      return
    }
    closeSheet()
  }

  const handleOptionClick = (value) => {
    if (isLoading) return
    triggerHaptic("light")
    dismissKeyboard()
    setPaymentStatus("idle")
    setErrorText("")
    setAmount(String(value))
  }

  const handleChange = (event) => {
    setPaymentStatus("idle")
    setErrorText("")
    const digits = event.target.value.replace(/\D/g, "").slice(0, 7)
    setAmount(digits ? String(Math.min(MAX_STARS, Number(digits))) : "")
  }

  const handleMax = () => {
    if (editing) {
      dismissKeyboard()
      return
    }
    handleOptionClick(MAX_STARS)
  }

  const refreshUserAfterPayment = async () => {
    for (const delay of [0, 700, 1400, 2400]) {
      if (delay) await wait(delay)
      await refreshUser().catch(() => {})
    }
  }

  const handleMainAction = async () => {
    if (!canDeposit || !user?.id || actionLockRef.current) return
    actionLockRef.current = true
    dismissKeyboard()
    setPaymentStatus("creating")
    setErrorText("")
    setIsLoading(true)
    triggerHaptic("medium")

    try {
      const result = await createStarsInvoice({
        telegram_id: user.id,
        amount: numericAmount,
      })
      // Do not open an invoice advertising different bonus terms from the
      // value calculated and shown in the sheet.
      if (
        Number(result?.paidAmount) !== numericAmount ||
        Number(result?.bonusPercent) !== bonusPercent ||
        Number(result?.creditAmount) !== creditAmount
      ) {
        throw new Error("Условия пополнения на сервере изменились. Попробуйте позже.")
      }

      const tg = window.Telegram?.WebApp
      if (!tg?.openInvoice || !result?.invoiceLink) {
        throw new Error("Оплата через Telegram сейчас недоступна.")
      }
      setPaymentStatus("invoice")
      tg.openInvoice(result.invoiceLink, async (status) => {
        if (status === "paid") {
          triggerHaptic("success")
          setPaymentStatus("refreshing")
          await refreshUserAfterPayment()
          setAmount(String(MIN_STARS))
          setPaymentStatus("done")
          closeTimerRef.current = window.setTimeout(() => {
            actionLockRef.current = false
            setIsLoading(false)
            setPaymentStatus("idle")
            onCloseRef.current()
          }, 450)
          return
        }

        actionLockRef.current = false
        setIsLoading(false)
        if (status === "failed") {
          triggerHaptic("error")
          setPaymentStatus("failed")
          setErrorText("Telegram не подтвердил платёж.")
        } else {
          setPaymentStatus("idle")
        }
      })
    } catch (error) {
      actionLockRef.current = false
      setIsLoading(false)
      setPaymentStatus("failed")
      setErrorText(error?.message || "Не удалось создать счёт.")
      triggerHaptic("error")
    }
  }

  const mainButtonText = (() => {
    if (user.id === "—") return "Откройте приложение в Telegram"
    if (paymentStatus === "creating") return "Готовим оплату…"
    if (paymentStatus === "invoice") return "Подтвердите в Telegram…"
    if (paymentStatus === "refreshing") return "Обновляем баланс…"
    if (paymentStatus === "done") return "Баланс обновлён"
    if (paymentStatus === "failed") return "Попробовать ещё раз"
    return "Пополнить"
  })()

  return createPortal(
    <div
      className="deposit-overlay deposit-overlay--stable"
      ref={overlayRef}
      onPointerDown={onBackdropPointerDown}
      onPointerUp={onBackdropPointerUp}
      onPointerCancel={() => { backdropDownRef.current = null }}
    >
      <div
        className={"deposit-sheet deposit-sheet--stable" + (editing ? " deposit-sheet--keyboard" : "")}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deposit-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="deposit-handle" aria-hidden="true" />
        <div className="deposit-header-row">
          <div className="deposit-title" id="deposit-dialog-title">Пополнить баланс</div>
          <button type="button" className="deposit-x-btn" aria-label="Закрыть"
            disabled={isLoading} onClick={closeSheet}>×</button>
        </div>

        <div className="deposit-tabs">
          <button type="button" className={"deposit-tab" + (activeTab === "stars" ? " active" : "")}
            onClick={() => { triggerHaptic("light"); setActiveTab("stars") }}>Stars</button>
          <button type="button" className={"deposit-tab" + (activeTab === "gifts" ? " active" : "")}
            onClick={() => { dismissKeyboard(); triggerHaptic("light"); setActiveTab("gifts") }}>Подарки</button>
        </div>

        {activeTab === "stars" ? (
          <>
            <div className="deposit-label">Сумма пополнения</div>
            <div className="deposit-input-wrap">
              <img src="/orbit/star.webp" className="deposit-input-icon" alt="" />
              <input ref={inputRef} type="text" inputMode="numeric"
                pattern="[0-9]*" enterKeyHint="done"
                className="deposit-input"
                aria-label="Сумма пополнения в Stars"
                value={amount} onChange={handleChange}
                onFocus={() => { isEditingRef.current = true; setIsEditing(true) }}
                onBlur={() => { isEditingRef.current = false; setIsEditing(false) }}
                onKeyDown={(event) => { if (event.key === "Enter") dismissKeyboard() }}
                placeholder="От 15" disabled={isLoading}
              />
              <button type="button" className="deposit-max-btn"
                onClick={handleMax} disabled={isLoading}>
                {editing ? "Готово" : "Макс"}
              </button>
            </div>

            <div className="deposit-receive-line" aria-live="polite">
              <span>На баланс поступит</span>
              <strong>{formatStars(creditAmount)}</strong>
              <img src="/orbit/star.webp" className="deposit-receive-star" alt="" />
              {bonusPercent > 0 && (
                <span className="deposit-current-bonus">+{bonusPercent}%</span>
              )}
            </div>

            <div className="deposit-options-scroll" aria-label="Быстрое пополнение">
              {PRESETS.map((option) => (
                <button key={option.minAmount} type="button"
                  className={"deposit-option" + (numericAmount === option.minAmount ? " active" : "")}
                  onClick={() => handleOptionClick(option.minAmount)}
                  aria-pressed={numericAmount === option.minAmount}
                  disabled={isLoading}>
                  <span className="deposit-option-bonus">+{option.percent}%</span>
                  <span>{formatStars(option.minAmount)}</span>
                  <img src="/orbit/star.webp" className="deposit-star" alt="" />
                </button>
              ))}
            </div>

            {numericAmount > 0 && numericAmount < MIN_STARS && (
              <div className="deposit-input-error" role="status">Минимум — 15 Stars.</div>
            )}
            {errorText && <div className="deposit-status-text deposit-error" role="alert">{errorText}</div>}
            {paymentStatus === "refreshing" && (
              <div className="deposit-status-text">Платёж принят, проверяем баланс…</div>
            )}
            <button type="button" className="deposit-close"
              onClick={handleMainAction} disabled={!canDeposit} aria-busy={isLoading}>
              {mainButtonText}
            </button>
          </>
        ) : (
          <div className="deposit-gifts-placeholder">
            <div className="deposit-gifts-title">Подарки скоро будут доступны</div>
            <div className="deposit-gifts-text">Сейчас можно пополнить баланс через Stars.</div>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}

export default DepositMenu
