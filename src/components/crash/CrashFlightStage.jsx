import { memo, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useCrashDisplay } from "../../hooks/useCrashDisplay"
import { useMotion } from "../../hooks/useMotion"
import { crashFlightPose } from "../../utils/crashPresentation"
import { triggerHaptic } from "../../utils/haptics"
import { Icon } from "../ui/Icons"
import Art from "../ui/Art"

const CRASH_BURST_SEGMENT = [0, 72]
const phases = { waiting: "До старта", flying: "В полёте", crashed: "Раунд завершён" }

function CrashFlightStage({ crashState, expanded, connectionStatus }) {
  const navigate = useNavigate()
  const scene = useRef(null)
  const [visible, setVisible] = useState(true)
  const motion = useMotion()
  const connected = connectionStatus === "online" && Boolean(crashState?.roundId)
  const status = connected ? crashState.status : "offline"
  const { displayCountdown, displayMultiplier, showStartText } = useCrashDisplay(connected ? crashState : null)
  const flying = status === "flying"
  const crashed = status === "crashed"
  const pose = crashFlightPose(displayMultiplier)
  const active = motion && visible
  const label = phases[status] || (connectionStatus === "connecting" ? "Подключение" : "Нет связи")
  const value = !connected ? "—" : status === "waiting"
    ? showStartText ? "Старт" : (displayCountdown ?? crashState.countdown ?? 5)
    : "×" + Number(crashed ? crashState.multiplier : displayMultiplier).toFixed(2)

  useEffect(() => {
    if (!window.IntersectionObserver) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(scene.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={scene} className={'flight-scene phase-' + status + (active ? '' : ' still')}
      style={{ "--progress": pose.progress, "--angle": pose.rotate + "deg" }}>
      <div className="sky" aria-hidden="true">
        <div className="constellation" />
        <div className="streaks" />
        <div className="horizon" />
        <div className="moon"><Art url="/animations/moon.json" active={expanded && active && connected} loop /></div>
        <div className="craft">
          {flying && <div className="plume"><i /><i /><i /></div>}
          <Art className="rocket" url={active && flying ? "/animations/ufo.json" : null}
            image="/orbit/rocket.webp" active={active && flying} loop />
          {crashed && <Art className="burst" url="/animations/boom.json" active={active}
            initialSegment={CRASH_BURST_SEGMENT} />}
        </div>
      </div>
      <div className="flight-readout">
        {!expanded && <h1>Rocket Crash</h1>}
        <div className="phase-label"><i />{label}</div>
        <div className={'multiplier' + (value === 'Старт' ? ' start' : '')}
          style={{ "--digits": String(value).length }}>{value}</div>
      </div>
      {!expanded && (
        <button className="flight-link" type="button" aria-label="Открыть Rocket Crash"
          onClick={() => { triggerHaptic(); navigate("/crash", { state: { fromHome: true } }) }}>
          <span className="action">{flying ? "Смотреть" : "Играть"}<Icon name="right" size={18} /></span>
        </button>
      )}
    </section>
  )
}
export default memo(CrashFlightStage)
