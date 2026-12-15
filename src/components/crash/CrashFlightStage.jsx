import { memo, useCallback, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useCrashDisplay } from "../../hooks/useCrashDisplay"
import { useMotion } from "../../hooks/useMotion"
import { crashFlightPose, flightProgress } from "../../utils/crashPresentation"
import { triggerHaptic } from "../../utils/haptics"
import { Icon } from "../ui/Icons"
import Art from "../ui/Art"

const CRASH_BURST_SEGMENT = [0, 72]
const phases = { waiting: "До старта", flying: "В полёте", crashed: "Раунд завершён" }

function CrashFlightStage({ crashState, expanded, connectionStatus }) {
  const navigate = useNavigate()
  const scene = useRef(null)
  const craft = useRef(null)
  const earth = useRef(null)
  const stars = useRef(null)
  const [visible, setVisible] = useState(true)
  const motion = useMotion()
  const active = motion && visible
  const connected = connectionStatus === "online" && Boolean(crashState?.roundId)
  const status = connected ? crashState.status : "offline"
  const flying = status === "flying"
  const crashed = status === "crashed"

  // The live track and the route transition own separate transforms. A new
  // socket sample cannot restart the 450 ms camera move or remount Lottie.
  const paintFlight = useCallback(multiplier => {
    const progress = flightProgress(multiplier)
    if (craft.current) craft.current.style.transform =
      `translate3d(${progress * 50}%, ${progress * -25}%, 0)`
    if (earth.current) earth.current.style.transform = `translate3d(0, ${progress * 6}%, 0)`
  }, [])
  const { displayCountdown, displayMultiplier, showStartText } = useCrashDisplay(
    connected ? crashState : null, active ? paintFlight : null, expanded
  )
  const pose = crashFlightPose(displayMultiplier)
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

  // Preserve the phase of the star trails when accelerating.
  const speed = 1 + Math.round(pose.progress * 12) / 10
  useEffect(() => {
    if (!active || !flying) return
    const animation = stars.current?.getAnimations?.()[0]
    animation?.updatePlaybackRate?.(speed)
  }, [active, flying, speed])

  return (
    <section ref={scene} className={'flight-scene phase-' + status + (active ? '' : ' still')}>
      <div className="sky" aria-hidden="true">
        <div className="sky-field">
          <div className="sky-fill" />
          <div className="constellation" />
          <div className="streaks"><i ref={stars} /></div>
          <div className="horizon-track" ref={earth}>
            <div className="horizon">
              <div className="atmosphere" style={{ opacity: flying ? pose.progress * .7 : 0 }} />
            </div>
          </div>
          {(flying || crashed) && (
            <div className="craft-track" ref={craft}>
              <div className="craft-anchor">
                <div className="craft" style={{ "--angle": pose.rotate + "deg" }}>
                  {flying && <div className="plume"><i /><i /><i /></div>}
                  {flying && <Art className="rocket" url="/animations/ufo.json" active={active} showStill loop />}
                  {crashed && <Art className="burst" url="/animations/boom.json" active={active}
                    initialSegment={CRASH_BURST_SEGMENT} />}
                </div>
              </div>
            </div>
          )}
          {crashed && active && <div className="flight-wave" />}
        </div>
      </div>
      <h1 className="flight-title" aria-hidden={expanded}>Rocket Crash</h1>
      <div className="flight-readout">
        <div className="phase-label"><i />{label}</div>
        <div className={'multiplier' + (value === 'Старт' ? ' start' : '')}
          style={{ "--digits": String(value).length }}>{value}</div>
      </div>
      <button className="flight-link" type="button" aria-label="Открыть Rocket Crash"
        disabled={expanded} aria-hidden={expanded}
        onClick={() => { triggerHaptic(); navigate("/crash", { state: { fromHome: true } }) }}>
        <span className="action">{flying ? "Смотреть" : "Играть"}<Icon name="right" size={18} /></span>
      </button>
    </section>
  )
}
export default memo(CrashFlightStage)
