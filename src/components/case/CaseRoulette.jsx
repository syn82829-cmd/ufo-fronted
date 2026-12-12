import { useLayoutEffect, useMemo, useRef } from "react"
import { shortDrop } from "../../utils/catalog"
import { makeDisplayReel, REEL_WINNER_INDEX, REEL_DURATION_MS } from "../../utils/reelPresentation"
import { centeredReelOffset, makeReelKeyframes, reelTravelProgress } from "../../utils/rouletteMotion"

const winnerIndex = REEL_WINNER_INDEX
const duration = REEL_DURATION_MS

export default function CaseRoulette({ winner, drops, onFinish }) {
  const view = useRef(null)
  const track = useRef(null)
  const reel = useMemo(() => makeDisplayReel(drops, winner), [winner, drops])

  useLayoutEffect(() => {
    const node = track.current
    const slot = node.children[winnerIndex]
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || !node.animate
    let animation
    let frame
    const slots = Array.from(node.children)
    const emphasize = (center) => {
      for (let i = 0; i < slots.length; i++) {
        const card = slots[i].firstElementChild
        const delta = Math.abs(center - i)
        if (delta > 1.5 && !card.style.transform) continue
        card.style.transform = delta > 1.5 ? "" :
          "scale(" + (0.83 + 0.17 * Math.max(0, 1 - delta * delta)) + ")"
      }
    }
    function position() {
      const elapsed = animation?.currentTime || 0
      animation?.cancel()
      cancelAnimationFrame(frame)
      const distance = centeredReelOffset({
        winnerLeft: slot.offsetLeft,
        winnerWidth: slot.offsetWidth,
        viewportWidth: view.current.clientWidth,
        reelWidth: node.scrollWidth,
        devicePixelRatio: window.devicePixelRatio,
      })
      const frames = makeReelKeyframes(distance)
      node.style.transform = frames.at(-1).transform
      if (!reduced) {
        animation = node.animate(frames, { duration, fill: "both", easing: "linear" })
        animation.currentTime = elapsed
        const step = slot.getBoundingClientRect().width
        const highlight = () => {
          const fraction = (animation.currentTime || 0) / duration
          emphasize(winnerIndex - (1 - reelTravelProgress(fraction)) * distance / step)
          if (fraction < 1) frame = requestAnimationFrame(highlight)
        }
        highlight()
      } else {
        emphasize(winnerIndex)
      }
    }
    position()
    window.addEventListener("resize", position)
    const timer = setTimeout(onFinish, reduced ? 180 : duration + 420)
    return () => {
      animation?.cancel()
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      window.removeEventListener("resize", position)
    }
  }, [onFinish])

  return (
    <section className="opening" role="status">
      <h2>Открытие кейса</h2>
      <div className="reel" ref={view} aria-hidden="true" data-display-only="true">
        <div className="reel-track" ref={track}>
          {reel.map((drop, index) => (
            <div className="reel-slot" key={index}>
              <div className="reel-card">
                {drop.png && <img src={"/drops/" + drop.png + ".webp"} alt="" loading="eager" decoding="async" draggable={false} />}
                <b>{shortDrop(drop)}</b>
              </div>
            </div>
          ))}
        </div>
        <div className="focus-frame" />
      </div>
    </section>
  )
}
