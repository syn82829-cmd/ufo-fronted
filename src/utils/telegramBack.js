// One Telegram listener. Sheets take precedence over the route underneath.
export function createBackStack() {
  const handlers = new Map()
  const back = () => {
    const layer = Math.max(...handlers.keys())
    handlers.get(layer)?.()
  }
  return (app, layer, handle) => {
    const button = app?.BackButton
    if (!button?.onClick || !button.offClick || !button.show || !button.hide) return
    if (!handlers.size) {
      try {
        if (app.isVersionAtLeast && !app.isVersionAtLeast("6.1")) return
        button.onClick(back)
        button.show()
      } catch {
        try { button.offClick(back) } catch { /* unsupported Telegram client */ }
        return
      }
    }
    handlers.set(layer, handle)
    return () => {
      if (handlers.get(layer) !== handle) return
      handlers.delete(layer)
      if (!handlers.size) {
        try { button.offClick(back) } catch { /* bridge is closing */ }
        try { button.hide() } catch { /* bridge is closing */ }
      }
    }
  }
}
