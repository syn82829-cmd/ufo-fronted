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
  const game = useCrashSocket({ userId: user.id, user, refreshUser, incrementBalance, decrementBalance })
  return (
    <main className={expanded ? "flight-shell expanded" : "flight-shell compact"}>
      <div className="scene-bar">
        {expanded ? <PageHeader title="Rocket Crash" showDeposit /> : <AccountBar textOnly />}
      </div>
      <CrashFlightStage expanded={expanded} crashState={game.crashState} connectionStatus={game.connectionStatus} />
      <Outlet context={game} />
    </main>
  )
}
