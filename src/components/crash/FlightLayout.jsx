import { useEffect, useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { useUser } from "../../context/UserContext"
import { useCrashSocket } from "../../hooks/useCrashSocket"
import { AccountBar, PageHeader } from "../ui/Chrome"
import CrashFlightStage from "./CrashFlightStage"

// Both routes keep this scene and its subscription mounted for the entire round.
export default function FlightLayout() {
  const { pathname } = useLocation()
  const expanded = pathname === "/crash"
  const { user, refreshUser, incrementBalance, decrementBalance } = useUser()
  const [info, setInfo] = useState(false)
  useEffect(() => { setInfo(false) }, [expanded])
  const game = useCrashSocket({ userId: user.id, user, refreshUser, incrementBalance, decrementBalance })
  return (
    <main className={expanded ? "flight-shell expanded" : "flight-shell compact"}>
      <div className="scene-bar">
        {expanded ? <PageHeader title="Rocket Crash" expanded={info} onInfo={() => setInfo(!info)} /> : <AccountBar />}
        {expanded && info && (
          <section className="info-popup">
            <h2>Правила полёта</h2>
            <p>Ставки принимаются до старта. Во время полёта нажмите «Забрать», чтобы отправить запрос. Выплата возможна, только если сервер принял его до завершения полёта. Иначе ставка теряется.</p>
            <button type="button" className="link" onClick={() => setInfo(false)}>Понятно</button>
          </section>
        )}
      </div>
      <CrashFlightStage expanded={expanded} crashState={game.crashState} connectionStatus={game.connectionStatus} />
      <Outlet context={game} />
    </main>
  )
}
