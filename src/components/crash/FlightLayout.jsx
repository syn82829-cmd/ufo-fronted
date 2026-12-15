import { useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { useUser } from "../../context/UserContext"
import { useCrashSocket } from "../../hooks/useCrashSocket"
import { AccountBar, PageHeader } from "../ui/Chrome"
import Home from "../../pages/Home"
import CrashFlightStage from "./CrashFlightStage"
import FlightTransition from "./FlightTransition"

// Keep one scene and one subscription. Retain the mounted catalogue on a round
// trip, but don't load it just to serve a direct link to the game.
export default function FlightLayout() {
  const { pathname } = useLocation()
  const expanded = pathname !== "/"
  const [visitedHome, setVisitedHome] = useState(!expanded)
  if (!expanded && !visitedHome) setVisitedHome(true)
  const { user, refreshUser, incrementBalance, decrementBalance } = useUser()
  const game = useCrashSocket({ userId: user.id, user, refreshUser, incrementBalance, decrementBalance })

  return (
    <FlightTransition expanded={expanded}>
      <div className="scene-bar">
        <div className="home-bar" aria-hidden={expanded} inert={expanded ? "" : undefined}>
          <AccountBar textOnly />
        </div>
        <div className="game-bar" aria-hidden={!expanded} inert={expanded ? undefined : ""}>
          <PageHeader title="Rocket Crash" showDeposit disabled={!expanded} />
        </div>
      </div>
      <CrashFlightStage expanded={expanded} crashState={game.crashState} connectionStatus={game.connectionStatus} />
      <div className="flight-lower">
        {visitedHome && <div className="home-contents" aria-hidden={expanded} inert={expanded ? "" : undefined}>
          <Home />
        </div>}
        <Outlet context={game} />
      </div>
    </FlightTransition>
  )
}
