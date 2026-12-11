import { memo } from "react"
import Lottie from "lottie-react"

import { useCrashDisplay } from "../../hooks/useCrashDisplay"
import { crashFlightPose } from "../../utils/crashPresentation"

// Keep high-frequency flight updates inside this component. The bet controls,
// history, balances and player list must not repaint at every animation tick.
function CrashFlightStage({ crashState, isConnected, ufoAnim, moonAnim, boomAnim }) {
  const { displayMultiplier, displayCountdown, showStartText } = useCrashDisplay(crashState)
  const status = crashState?.status || "waiting"
  const multiplier = Number(displayMultiplier || 1)
  const isWaiting = status === "waiting"
  const isFlying = status === "flying"
  const isCrashed = status === "crashed"
  const pose = crashFlightPose(multiplier)
  const flightSceneStyle = {
    "--rocket-x": pose.x + "px",
    "--rocket-y": pose.y + "px",
    "--rocket-rotate": pose.rotate + "deg",
    "--rocket-scale": pose.scale,
    "--moon-x": pose.moonX + "px",
    "--moon-y": pose.moonY + "px",
    "--flight-intensity": pose.progress.toFixed(3),
  }

  const showUfo = isConnected && (isWaiting || isFlying)
  const showMoon = isConnected && (isWaiting || isFlying || isCrashed) && moonAnim
  const showCrashScene = showUfo || showMoon
  const showBoom = isConnected && isCrashed && boomAnim
  const showCrashText = isConnected && isCrashed && !boomAnim
  const stagePhase = !isConnected ? "offline" : status
  const showCountdown = isConnected && isWaiting && displayCountdown !== null && displayCountdown > 0

  return (
<div className={"crash-flight-zone crash-flight-zone--" + stagePhase}>
          <div className="crash-stage-aura" aria-hidden="true" />
          <div className="crash-stage-orbit crash-stage-orbit--outer" aria-hidden="true" />
          <div className="crash-stage-orbit crash-stage-orbit--inner" aria-hidden="true" />
          <div className="crash-stage-floor" aria-hidden="true" />
          <div className="crash-stage-stars" aria-hidden="true">
            <i /><i /><i /><i /><i />
          </div>
          <div className="crash-stage-status">
            <span className="crash-stage-status-dot" aria-hidden="true" />
            <span>{
              !isConnected ? "НЕТ СВЯЗИ"
                : isWaiting ? "ПОДГОТОВКА"
                : isFlying ? "ПОЛЁТ • LIVE" : "РАУНД ЗАВЕРШЁН"
            }</span>
          </div>

          <div className={"crash-multiplier" + (isCrashed ? " crashed" : "")}
            aria-label={"Множитель " + (isConnected ? multiplier.toFixed(2) : "1.00")}>
            x{isConnected ? multiplier.toFixed(2) : "1.00"}
          </div>

          {showCrashScene && (
            <div className="crash-flight-scene" style={flightSceneStyle}>
              {showMoon && (
                <div className="crash-moon-lottie"><Lottie animationData={moonAnim} loop autoplay /></div>
              )}
              {showUfo && ufoAnim && (
                <>
                  {isFlying && <div className="crash-flight-trail" />}
                  <div className={"crash-ufo-lottie" + (isFlying ? " flying" : " parked")}>
                    <Lottie animationData={ufoAnim} loop autoplay />
                  </div>
                </>
              )}
            </div>
          )}

          {showBoom && (
            <div className="crash-boom-lottie" style={flightSceneStyle}>
              <Lottie animationData={boomAnim} loop={false} autoplay initialSegment={[0, 72]} />
            </div>
          )}

          {showCrashText && <div className="crash-center-text crash-word">Crash!</div>}
          {showCountdown && <div className="crash-center-text crash-countdown">{displayCountdown}</div>}
          {isWaiting && showStartText && isConnected && <div className="crash-center-text crash-countdown">Старт</div>}
        </div>
  )
}

export default memo(CrashFlightStage)
