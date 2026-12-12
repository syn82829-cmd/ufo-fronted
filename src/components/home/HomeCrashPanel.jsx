import { memo, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import Lottie from "lottie-react"

import { triggerHaptic } from "../../utils/haptics"
import { socket } from "../../socket"
import { getCrashState } from "../../api"
import { useUser } from "../../context/UserContext"
import { useCrashDisplay } from "../../hooks/useCrashDisplay"

function HomeCrashPanel() {
  const navigate = useNavigate()
  const { user } = useUser()
  const ufoRef = useRef()

  const [ufoAnim, setUfoAnim] = useState(null)
  const [crashState, setCrashState] = useState(null)
  const [connectionStatus, setConnectionStatus] = useState("connecting")
  const lastCrashUpdateAtRef = useRef(0)

  useEffect(() => {
    let cancelled = false

    async function loadUfoAnim() {
      try {
        const res = await fetch("/animations/ufo.json")
        if (!res.ok) throw new Error(`Failed to load /animations/ufo.json: ${res.status}`)
        const data = await res.json()

        if (!cancelled) {
          setUfoAnim(data)
        }
      } catch (err) {
        console.error("UFO LOTTIE LOAD ERROR:", err)
      }
    }

    loadUfoAnim()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (ufoAnim && ufoRef.current) {
      ufoRef.current.goToAndStop(0, true)
    }
  }, [ufoAnim])

  useEffect(() => {
    let cancelled = false
    const handleCrashState = (stateData) => {
      if (!stateData || cancelled) return
      lastCrashUpdateAtRef.current = Date.now()
      setConnectionStatus("online")
      setCrashState(stateData)
    }

    const handleUnavailable = () => setConnectionStatus("offline")
    const handleDisconnect = () => setConnectionStatus("reconnecting")
    const handleConnectError = () => {
      if (Date.now() - lastCrashUpdateAtRef.current > 4500) {
        setConnectionStatus("offline")
      }
    }

    const pollState = async () => {
      if (!user?.id || user.id === "—") return
      try {
        const state = await getCrashState(user.id)
        handleCrashState(state)
      } catch (error) {
        if (!cancelled && Date.now() - lastCrashUpdateAtRef.current > 4500) {
          setConnectionStatus("offline")
        }
      }
    }

    socket.on("crash:state", handleCrashState)
    socket.on("crash:unavailable", handleUnavailable)
    socket.on("disconnect", handleDisconnect)
    socket.on("connect_error", handleConnectError)
    socket.on("connect", pollState)
    pollState()

    const interval = window.setInterval(() => {
      if (Date.now() - lastCrashUpdateAtRef.current > 4500) {
        setConnectionStatus("offline")
      }
      if (!socket.connected || Date.now() - lastCrashUpdateAtRef.current > 3000) {
        pollState()
      }
    }, 3000)

    return () => {
      cancelled = true
      window.clearInterval(interval)
      socket.off("crash:state", handleCrashState)
      socket.off("crash:unavailable", handleUnavailable)
      socket.off("disconnect", handleDisconnect)
      socket.off("connect_error", handleConnectError)
      socket.off("connect", pollState)
    }
  }, [user?.id])

  const { displayCountdown, displayMultiplier } = useCrashDisplay(crashState)

  const status = crashState?.status || "waiting"
  const multiplier = Number(displayMultiplier || crashState?.multiplier || 1)
  const countdown = displayCountdown ?? crashState?.countdown ?? 5

  const isWaiting = status === "waiting"
  const isFlying = status === "flying"
  const isCrashed = status === "crashed"

  const showStart = isWaiting && countdown === 0
  const showCountdown = isWaiting && countdown > 0

  const crashMainValue = connectionStatus !== "online"
    ? "—"
    : isFlying
    ? `x${multiplier.toFixed(2)}`
    : showCountdown
      ? String(countdown)
      : showStart
        ? "Start!"
        : isCrashed
          ? `x${multiplier.toFixed(2)}`
          : "5"

  const crashSubText = connectionStatus !== "online"
    ? (connectionStatus === "connecting" ? "Подключение…" : "Нет соединения с игрой")
    : showCountdown
    ? "Ожидание игроков"
    : showStart
      ? "Start!"
      : ""

  const crashMainClass = isCrashed
    ? "multiplier crashed"
    : isFlying
      ? "multiplier flying"
      : "multiplier waiting"

  return (
    <div
      className="crash-panel"
      onClick={() => {
        triggerHaptic("light")
        navigate("/crash")
      }}
    >
      <div className="home-crash-orbits" aria-hidden="true">
        <span className="home-crash-orbit home-crash-orbit--outer" />
        <span className="home-crash-orbit home-crash-orbit--inner" />
        <span className="home-crash-orbit-light" />
      </div>
      <div className="crash-title">Rocket Crash</div>

      <div className={crashMainClass}>
        {crashMainValue}
      </div>

      {!!crashSubText && (
        <div className="home-crash-subtext">
          {crashSubText}
        </div>
      )}

      <button
        className="launch-btn"
        type="button"
        aria-label="Играть в Rocket Crash"
        onClick={(event) => {
          event.stopPropagation()
          triggerHaptic("light")
          navigate("/crash")
        }}
      >
        Играть
      </button>

      {ufoAnim && (
        <div className="ufo-lottie" aria-hidden="true">
          <Lottie
            lottieRef={ufoRef}
            animationData={ufoAnim}
            autoplay={false}
            loop={false}
          />
        </div>
      )}
    </div>
  )
}

export default memo(HomeCrashPanel)
