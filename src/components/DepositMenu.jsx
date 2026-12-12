import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"

import { createStarsInvoice } from "../api"
import { useUser } from "../context/UserContext"
import { triggerHaptic } from "../utils/haptics"

const MIN_STARS = 250
const MAX_STARS = 5000
const BONUS_TIERS = Object.freeze([
  { minAmount: 5000, percent: 30 },
  { minAmount: 2500, percent: 25 },
  { minAmount: 1000, percent: 20 },
  { minAmount: 500, percent: 18 },
  { minAmount: 250, percent: 15 },
])
const PRESETS = [...BONUS_TIERS].reverse()
const formatStars = (value) => new Intl.NumberFormat("ru-RU").format(Number(value) || 0)
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

function getBonusPercent(amount) {
  const numericAmount = Math.max(0, Math.floor(Number(amount) || 0))
  return BONUS_TIERS.find((tier) => numericAmount >= tier.minAmount)?.percent || 0
}

function getCreditAmount(amount) {
  const numericAmount = Math.max(0, Math.floor(Number(amount) || 0))
  return numericAmount + Math.floor(numericAmount * getBonusPercent(numericAmount) / 100)
}

function DepositMenu({ isOpen, onClose }) {
  const { user, refreshUser } = useUser()

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const overlayRef = useRef(null)
  const inputRef = useRef(null)
  const actionLockRef = useRef(false)
  const baselineHeightRef = useRef(0)
  const closeTimerRef = useRef(null)

  const [isLoading, setIsLoading] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState("idle")
  const [errorText, setErrorText] = useState("")
  const [amount, setAmount] = useState(String(MIN_STARS))
  const [activeTab, setActiveTab] = useState("stars")
  const [isEditing, setIsEditing] = useState(false)
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false)

  const depositOptions = useMemo(() => PRESETS, [])

  // Render in the document body: a fixed overlay within a scrolled/transformed
  // .app creates an incorrect containing block in iOS Telegram WebView.
  useLayoutEffect(() => {
    if (!isOpen) return undefined

    const html = document.documentElement
    const body = document.body
    const scrollY = window.scrollY || html.scrollTop || 0
    const previous = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyWidth: body.style.width,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
    }

    html.classList.add("ufo-deposit-open")
    html.style.overflow = "hidden"
    body.style.overflow = "hidden"
    body.style.position = "fixed"
    body.style.top = "-" + scrollY + "px"
    body.style.left = "0"
    body.style.right = "0"
    body.style.width = "100%"

    const viewport = window.visualViewport
    baselineHeightRef.current = Math.max(window.innerHeight, viewport?.height || 0)

    const syncViewport = () => {
      const height = Math.round(viewport?.height || window.innerHeight)
      const top = Math.max(0, Math.round(viewport?.offsetTop || 0))
      baselineHeightRef.current = Math.max(baselineHeightRef.current, height + top)

      const keyboard = baselineHeightRef.current - height - top > 135
      const overlay = overlayRef.current
      if (overlay) {
        overlay.style.setProperty("--deposit-visual-height", height + "px")
        overlay.style.setProperty("--deposit-visual-top", top + "px")
      }
      setIsKeyboardVisible((prev) => prev === keyboard ? prev : keyboard)
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape" && !actionLockRef.current) {
        inputRef.current?.blur()
        setIsEditing(false)
        onCloseRef.current()
      }
    }

    syncViewport()
    viewport?.addEventListener("resize", syncViewport)
    viewport?.addEventListener("scroll", syncViewport)
    window.addEventListener("resize", syncViewport)
    window.addEventListener("keydown", onKeyDown)

    return () => {
      viewport?.removeEventListener("resize", syncViewport)
      viewport?.removeEventListener("scroll", syncViewport)
      window.removeEventListener("resize", syncViewport)
      window.removeEventListener("keydown", onKeyDown)

      html.classList.remove("ufo-deposit-open")
      html.style.overflow = previous.htmlOverflow
      body.style.overflow = previous.bodyOverflow
      body.style.position = previous.bodyPosition
      body.style.top = previous.bodyTop
      body.style.left = previous.bodyLeft
      body.style.right = previous.bodyRight
      body.style.width = previous.bodyWidth
      setIsKeyboardVisible(false)
      setIsEditing(false)
      window.scrollTo(0, scrollY)
    }
  }, [isOpen])

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
  }, [])

  if (!isOpen) return null

  const numericAmount = Math.max(0, Math.floor(Number(amount || 0)))
  const bonusPercent = getBonusPercent(numericAmount)
  const bonusAmount = Math.floor(numericAmount * bonusPercent / 100)
  const creditAmount = getCreditAmount(numericAmount)
  const canDeposit = numericAmount >= MIN_STARS &&
    numericAmount <= MAX_STARS && !isLoading && activeTab === "stars"
  const keyboardCompact = isEditing || isKeyboardVisible

  const handleOptionClick = (value) => {
    if (isLoading) return
    triggerHaptic("light")
    inputRef.current?.blur()
    setIsEditing(false)
    setPaymentStatus("idle")
    setErrorText("")
    setAmount(String(value))
  }

  const handleChange = (event) => {
    setPaymentStatus("idle")
    setErrorText("")
    const digits = event.target.value.replace(/\D/g, "")
    setAmount(digits ? String(Math.min(MAX_STARS, Number(digits))) : "")
  }

  const closeSheet = () => {
    if (isLoading || actionLockRef.current) return
    inputRef.current?.blur()
    setIsEditing(false)
    setErrorText("")
    setPaymentStatus("idle")
    onClose()
  }

  const setMaxAmount = () => {
    if (keyboardCompact) {
      inputRef.current?.blur()
      setIsEditing(false)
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
    inputRef.current?.blur()
    setIsEditing(false)
    triggerHaptic("medium")
    setIsLoading(true)
    setPaymentStatus("creating")
    setErrorText("")

    try {
      const result = await createStarsInvoice({
        telegram_id: user.id,
        amount: numericAmount,
      })

      // Never show a payment request whose server-side bonus differs from
      // the currently displayed balance credit.
      if (
        Number(result?.paidAmount) !== numericAmount ||
        Number(result?.bonusPercent) !== bonusPercent ||
        Number(result?.creditAmount) !== creditAmount
      ) {
        throw new Error("Условия бонуса на сервере не совпадают. Попробуйте позже.")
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
          try {
            await refreshUserAfterPayment()
            setPaymentStatus("done")
            setAmount(String(MIN_STARS))
            closeTimerRef.current = window.setTimeout(() => {
              actionLockRef.current = false
              setIsLoading(false)
              setPaymentStatus("idle")
              onClose()
            }, 550)
          } catch {
            actionLockRef.current = false
            setIsLoading(false)
            setPaymentStatus("failed")
            setErrorText("Платёж прошёл. Обновите баланс позднее.")
          }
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
      triggerHaptic("error")
      setPaymentStatus("failed")
      setErrorText(error?.message || "Не удалось создать счёт.")
      setIsLoading(false)
    }
  }

  const mainButtonText = (() => {
    if (paymentStatus === "creating") return "Создаём счёт…"
    if (paymentStatus === "invoice") return "Подтвердите оплату в Telegram…"
    if (paymentStatus === "refreshing") return "Проверяем зачисление…"
    if (paymentStatus === "done") return "Оплата принята"
    if (paymentStatus === "failed") return "Повторить"
    return "Оплатить " + formatStars(numericAmount) + " Stars"
  })()

  return createPortal(
    <div
      className="deposit-overlay deposit-overlay--premium"
      ref={overlayRef}
      onClick={closeSheet}
    >
      <div
        className={"deposit-sheet deposit-sheet--premium" + (keyboardCompact ? " deposit-sheet--editing" : "")}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="deposit-dialog-title"
      >
        <div className="deposit-handle" aria-hidden="true" />

        <div className="deposit-header-row">
          <div className="deposit-title" id="deposit-dialog-title">Пополнение баланса</div>
          <button type="button" className="deposit-x-btn" aria-label="Закрыть пополнение"
            disabled={isLoading} onClick={closeSheet}>×</button>
        </div>

        <div className="deposit-tabs" role="tablist" aria-label="Способ пополнения">
          <button type="button" role="tab" aria-selected={activeTab === "stars"}
            className={"deposit-tab" + (activeTab === "stars" ? " active" : "")}
            onClick={() => { triggerHaptic("light"); setActiveTab("stars") }}>Stars</button>
          <button type="button" role="tab" aria-selected={activeTab === "gifts"}
            className={"deposit-tab" + (activeTab === "gifts" ? " active" : "")}
            onClick={() => { triggerHaptic("light"); inputRef.current?.blur(); setActiveTab("gifts") }}>Подарки</button>
        </div>

        {activeTab === "stars" ? (
          <>
            <div className="deposit-label">Сумма пополнения</div>
            <div className="deposit-input-wrap">
              <img src="/ui/star.PNG" className="deposit-input-icon" alt="" />
              <input ref={inputRef} type="text" inputMode="numeric"
                pattern="[0-9]*" enterKeyHint="done"
                className="deposit-input" aria-label="Сумма пополнения в Stars"
                value={amount} onChange={handleChange}
                onFocus={() => setIsEditing(true)}
                onBlur={() => setIsEditing(false)}
                placeholder="От 250" disabled={isLoading}
              />
              <button type="button" className="deposit-max-btn" onClick={setMaxAmount}
                disabled={isLoading}>{keyboardCompact ? "Готово" : "Макс"}</button>
            </div>

            <div className="deposit-receive-line" aria-live="polite">
              <span>На баланс</span>
              <strong>{formatStars(creditAmount)}</strong>
              <img src="/ui/star.PNG" className="deposit-receive-star" alt="" />
              {bonusPercent > 0 && (
                <span className="deposit-current-bonus">+{formatStars(bonusAmount)} бонус</span>
              )}
            </div>

            <div className="deposit-presets-caption">
              <span>Пакеты с бонусом</span>
              <span>Листайте →</span>
            </div>

            <div className="deposit-options-scroll" aria-label="Выберите пакет Stars">
              {depositOptions.map((option) => (
                <button key={option.minAmount} type="button"
                  className={"deposit-option" + (numericAmount === option.minAmount ? " active" : "") +
                    (option.minAmount === 5000 ? " deposit-option--max" : "")}
                  onClick={() => handleOptionClick(option.minAmount)}
                  disabled={isLoading} aria-pressed={numericAmount === option.minAmount}>
                  <span className="deposit-option-bonus">+{option.percent}%</span>
                  <span className="deposit-option-amount">{formatStars(option.minAmount)}</span>
                  <img src="/ui/star.PNG" className="deposit-star" alt="" />
                </button>
              ))}
            </div>

            {numericAmount > 0 && numericAmount < MIN_STARS && (
              <div className="deposit-amount-hint" role="status">Минимальное пополнение — {MIN_STARS} Stars.</div>
            )}
            {errorText && <div className="deposit-status-text deposit-status-text--error" role="alert">{errorText}</div>}
            {paymentStatus === "refreshing" && (
              <div className="deposit-status-text" role="status">
                Платёж принят Telegram, ожидаем обновления баланса.
              </div>
            )}

            <button type="button" className="deposit-close" onClick={handleMainAction}
              disabled={!canDeposit} aria-busy={isLoading}>
              {mainButtonText}
            </button>
            <p className="deposit-security-note">Оплата через Telegram Stars. Бонус зачисляется на внутренний баланс UFOmo.</p>
          </>
        ) : (
          <div className="deposit-gifts-placeholder">
            <div className="deposit-gifts-title">Подарки скоро будут доступны</div>
            <div className="deposit-gifts-text">Сейчас пополнение доступно через Telegram Stars.</div>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}

export default DepositMenu
