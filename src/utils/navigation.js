// Hysteresis prevents the floating dock from flickering during small scroll bounces.
export function shouldShowReturnToTop(pathname, scrollY, wasScrolled = false) {
  if (pathname !== "/") return false
  if (scrollY >= 110) return true
  if (scrollY <= 28) return false
  return wasScrolled
}
