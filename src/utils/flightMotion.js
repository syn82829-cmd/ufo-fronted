export const FLIGHT_DURATION = 450
export const FLIGHT_EASING = "cubic-bezier(.22,.74,.24,1)"

// FLIP around the element centre. The lower panel contains different content
// on each route, so translate its top edge without stretching the controls.
export function flightTransform(first, last, parentY = 0, panel = false) {
  if (!first.width || !last.width || !first.height || !last.height) return null
  const dx = first.left - last.left + (panel ? 0 : (first.width - last.width) / 2)
  const dy = first.top - last.top - parentY + (panel ? 0 : (first.height - last.height) / 2)
  const sx = panel ? 1 : first.width / last.width
  const sy = panel ? 1 : first.height / last.height
  if (!dx && !dy && sx === 1 && sy === 1) return null
  return `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`
}
