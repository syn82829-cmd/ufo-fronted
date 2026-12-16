import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { getFreeCaseState, openCaseRequest, openFreeCase, sellInventoryItem } from "../api"
import { useUser } from "../context/UserContext"
import { CatalogStatus, useCatalog } from "../context/Catalog"
import { confirmedDrop, pickDemo } from "../utils/catalog"
import { triggerHaptic } from "../utils/haptics"
import { formatStars } from "../utils/crashHelpers"
import { DepositContext, PageHeader } from "../components/ui/Chrome"
import { Star } from "../components/ui/Icons"
import CaseRoulette from "../components/case/CaseRoulette"
import CaseDropsGrid from "../components/case/CaseDropsGrid"
import CaseResult from "../components/case/CaseResultModal"

export default function CasePage() {
  const { id } = useParams()
  const { data } = useCatalog()
  const item = data?.[id]
  if (!item) return (
    <main className="app">
      <PageHeader title="Кейс" showDeposit />
      {data ? <p className="notice">Кейс недоступен</p> : <CatalogStatus />}
    </main>
  )
  return <CaseView item={item} />
}

function CaseView({ item }) {
  const { user, refreshUser, patchUser, isUserLoading } = useUser()
  const { reload } = useCatalog()
  const deposit = useContext(DepositContext)
  const navigate = useNavigate()
  const location = useLocation()
  const cover = useRef(null)
  const locked = useRef(false)
  const [error, setError] = useState("")
  const [phase, setPhase] = useState("idle")
  const [winner, setWinner] = useState(null)
  const [invite, setInvite] = useState(null)
  const [demoPreference, setDemo] = useState(() => {
    try { return !item.free && localStorage.getItem("ufo_demo_mode") === "true" }
    catch { return false }
  })
  const subscription = item.type === "subscription"
  const guest = !isUserLoading && user.id === "—"
  const demo = !item.free && (guest || demoPreference)
  const busy = phase !== "idle"
  const paid = !item.free && !demo
  const needsStars = paid && !isUserLoading && user.balance < item.price
  const showResult = phase === "result" || phase === "selling"

  useLayoutEffect(() => {
    const origin = location.state?.origin
    const node = cover.current
    if (!origin || !node?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const rect = node.getBoundingClientRect()
    const dx = origin.x - rect.left - rect.width / 2
    const dy = origin.y - rect.top - rect.height / 2
    const anim = node.animate([
      { transform: "translate(" + dx + "px," + dy + "px) scale(" + origin.width / rect.width + ")" },
      { transform: "none" },
    ], { duration: 440, easing: "cubic-bezier(.16,.76,.25,1)" })
    return () => anim.cancel()
  }, [location.key])

  const readInvite = useCallback(async () => {
    if (!item.free || subscription || isUserLoading) return
    if (user.id === "—") return setInvite({ unavailable: true })
    setInvite(null)
    try { setInvite(await getFreeCaseState({ telegram_id: user.id, caseId: item.id })) }
    catch { setInvite({ unavailable: true }) }
  }, [item.free, subscription, item.id, user.id, isUserLoading])
  useEffect(() => { readInvite() }, [readInvite])

  const switchMode = () => {
    if (busy || item.free || guest) return
    triggerHaptic()
    setError("")
    setDemo(!demo)
    try { localStorage.setItem("ufo_demo_mode", String(!demo)) } catch { /* Optional preference */ }
  }

  const open = async () => {
    if (subscription || locked.current || busy || (!demo && isUserLoading) || (item.free && !invite?.canOpen)) return
    if (needsStars) return deposit()
    locked.current = true
    triggerHaptic("medium")
    setError("")
    setPhase("preparing")
    window.scrollTo(0, 0)
    try {
      let result
      if (demo) {
        result = pickDemo(item.drops)
      } else {
        const params = { telegram_id: user.id, caseId: item.id }
        const data = item.free
          ? await openFreeCase(params)
          : await openCaseRequest({ ...params, catalogVersion: item.version })
        result = confirmedDrop(data.drop, item.drops)
        if (Number.isFinite(data.balance)) patchUser({ balance: data.balance })
        refreshUser()
      }
      setWinner(result)
      setPhase("spinning")
    } catch (err) {
      triggerHaptic("error")
      if (!demo) refreshUser()
      locked.current = false
      setError(err.message === "catalog_changed"
        ? "Условия изменились. Обновите каталог перед открытием."
        : "Нет подтверждения открытия. Проверьте инвентарь перед повтором.")
      setPhase("idle")
    }
  }

  const finish = useCallback(() => {
    setPhase("result")
    locked.current = false
    triggerHaptic("success")
  }, [])

  const close = () => {
    if (locked.current) return
    triggerHaptic()
    setWinner(null)
    setPhase("idle")
    setError("")
    if (item.free) readInvite()
  }

  const sell = async () => {
    if (locked.current || demo || !winner?.inventoryId || phase !== "result") return
    locked.current = true
    setPhase("selling")
    try {
      const result = await sellInventoryItem({ telegram_id: user.id, inventoryItemId: winner.inventoryId })
      if (Number.isFinite(result.balance)) patchUser({ balance: result.balance })
      await refreshUser()
      locked.current = false
      close()
      triggerHaptic("success")
    } catch {
      locked.current = false
      setError("Нет подтверждения продажи. Проверьте инвентарь и баланс.")
      setPhase("result")
      refreshUser()
      triggerHaptic("error")
    }
  }

  return (
    <main className={'vault' + (busy ? ' theatre' : '') + ((phase === "spinning" || phase === "preparing") ? ' opening-phase' : '') + (showResult ? ' result-phase' : '')} style={{ "--tone": item.tone }}>
      <PageHeader title={item.name} disabled={busy} showDeposit />
      <div className="vault-sky" aria-hidden="true"><div className="constellation" /><i /><i /></div>
      {!busy ? (
        <>
          <div className="vault-case">
            <div className="platform"><i /><i /></div>
            <img className="vault-cover" ref={cover} src={item.image} alt={item.name} />
          </div>
          {subscription ? (
            <>
              <CaseDropsGrid drops={item.drops} preview />
              <section className="case-controls">
                <p>Подпишитесь на наш канал в Telegram. Содержимое кейса доступно для просмотра; выдача приза пока не предусмотрена.</p>
                <button type="button" className="action violet" onClick={() => {
                  triggerHaptic()
                  const tg = window.Telegram?.WebApp
                  if (tg?.openTelegramLink) tg.openTelegramLink(item.channelUrl)
                  else window.open(item.channelUrl, "_blank", "noopener,noreferrer")
                }}>Подписаться на канал</button>
              </section>
            </>
          ) : item.free && !invite?.canOpen ? (
            <section className="invite-state">
              {!invite ? <p>Проверяем условия…</p>
                : invite.unavailable ? <><p>Бесплатный кейс пока недоступен.</p>
                  <button className="link" onClick={readInvite}>Проверить ещё раз</button></>
                : <><p>Приглашено друзей {invite.invitesCount || 0} из {item.invitesRequired}</p>
                  <p>{invite.channelSubscribed ? "Подписка подтверждена" : "Подпишитесь на канал в разделе наград."}</p>
                  <button className="link" onClick={readInvite}>Обновить</button></>}
              <button className="action" type="button" onClick={() => navigate("/bonus")}>К наградам</button>
            </section>
          ) : (
            <>
              <CaseDropsGrid drops={item.drops} headerAction={!item.free && (
                <button className="mode-toggle case-demo-toggle" type="button" role="switch"
                  aria-label="Демо-режим" aria-checked={demo} disabled={busy || guest} onClick={switchMode}>
                  <span />Демо-режим
                </button>
              )} />
              <section className="case-controls">
                {!item.free && <div className="case-cost"><span>Цена кейса</span>
                  <strong><Star />{formatStars(item.price)}</strong>
                </div>}
                {error ? <div role="alert" className="notice">
                  <p>{error}</p>
                  <button className="link" type="button" onClick={() => navigate("/profile")}>Инвентарь</button>
                  <button className="link" type="button" onClick={reload}>Обновить каталог</button>
                </div> : (
                  <button type="button" className="action violet" onClick={open} disabled={!demo && isUserLoading}>
                    {demo ? "Открыть в демо" : needsStars ? "Пополнить баланс" : item.free ? "Открыть бесплатно" : "Открыть за " + formatStars(item.price) + " Stars"}
                  </button>
                )}
                {demo && <p>Без списания Stars</p>}
              </section>
            </>
          )}
        </>
      ) : showResult ? (
        <CaseResult drop={winner} demo={demo} selling={phase === "selling"} error={error} close={close} sell={sell} />
      ) : winner ? (
        <CaseRoulette winner={winner} drops={item.drops} onFinish={finish} />
      ) : <div className="notice" role="status">Ждём подтверждения…</div>}
    </main>
  )
}
