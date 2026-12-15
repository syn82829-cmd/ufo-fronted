import { Component, createRef } from "react"
import { flightTransform, FLIGHT_DURATION, FLIGHT_EASING } from "../../utils/flightMotion"

// Read the actual on-screen boxes, including any interrupted transition.
// The sky clips the moving scenery at the bottom of the stage in both directions.
const parts = ["sky", "sky-fill", "horizon", "craft-anchor", "phase-label", "multiplier", "flight-lower"]
const insideSky = new Set(["sky-fill", "horizon", "craft-anchor"])

function measure(root) {
  const boxes = {}
  for (const name of parts) {
    const node = root.querySelector("." + name)
    if (node) boxes[name] = { node, rect: node.getBoundingClientRect() }
  }
  return boxes
}

export default class FlightTransition extends Component {
  root = createRef()
  animations = []

  // React runs this before changing the DOM, including on browser/Telegram Back.
  getSnapshotBeforeUpdate(previous) {
    if (previous.expanded === this.props.expanded || !this.root.current?.animate ||
        document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null
    return measure(this.root.current)
  }

  cancel = () => {
    for (const animation of this.animations) animation.cancel()
    this.animations = []
  }

  componentDidUpdate(previous, _, first) {
    if (previous.expanded === this.props.expanded) return
    this.cancel()
    if (!first) return
    const last = measure(this.root.current)
    const skyDelta = first.sky.rect.top - last.sky.rect.top
    for (const name of parts) {
      const current = last[name]
      if (!current || current.node !== first[name]?.node) continue
      const transform = flightTransform(first[name].rect, current.rect,
        insideSky.has(name) ? skyDelta : 0, name === "flight-lower")
      if (!transform) continue
      this.animations.push(current.node.animate(
        [{ transform }, { transform: "translate3d(0, 0, 0) scale(1, 1)" }],
        { duration: FLIGHT_DURATION, easing: FLIGHT_EASING }
      ))
    }
  }

  componentWillUnmount() {
    this.cancel()
  }

  render() {
    const { expanded, children } = this.props
    return (
      <main className={"flight-shell " + (expanded ? "expanded" : "compact")} ref={this.root}
        style={{ "--flight-time": FLIGHT_DURATION + "ms", "--flight-ease": FLIGHT_EASING }}>
        {children}
      </main>
    )
  }
}
