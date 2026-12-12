import { useLayoutEffect, useMemo, useRef } from "react"
import { shortDrop, pickDemo } from "../../utils/catalog"
import { centeredReelOffset, makeReelKeyframes, reelTravelProgress } from "../../utils/rouletteMotion"

const winnerIndex = 24
const duration = 3550

export default function CaseRoulette({ winner, drops, demo, onFinish }) {
  const view = useRef(null)
  const track = useRef(null)
  const reel = useMemo(() => Array.from({ length: winnerIndex + 4 },
    (_, index) => index === winnerIndex ? winner : pickDemo(drops)), [winner, drops])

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
    <section className="opening" role="status" style={{ "--duration": duration + "ms" }}>
      <h2>Открытие кейса</h2>
      <div className="reel" ref={view} aria-hidden="true">
        <div className="reel-track" ref={track}>
          {reel.map((drop, index) => (
            <div className="reel-slot" key={index}>
              <div className="reel-card">
                {drop.png && <img src={"/drops/" + drop.png + ".webp"} alt="" />}
                <b>{shortDrop(drop)}</b>
              </div>
            </div>
          ))}
        </div>
        <div className="focus-frame" />
      </div>
      <div className="opening-progress" />
      <p>{demo ? "Демо без списания Stars" : "Подарок в инвентаре"}</p>
    </section>
  )
}
