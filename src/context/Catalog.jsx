import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { getCaseCatalog } from "../api"
import { mergeCatalog } from "../utils/catalog"

const Catalog = createContext(null)

export function CatalogProvider({ children }) {
  const [cheap, setCheap] = useState(false)
  const [free, setFree] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  const reload = useCallback(() => {
    setFailed(false)
    setData(null)
    setAttempt(n => n + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 12000)
    getCaseCatalog(controller.signal)
      .then(mergeCatalog)
      .then(next => { if (!cancelled) setData(next) })
      .catch(() => { if (!cancelled) setFailed(true) })
      .finally(() => clearTimeout(timeout))
    return () => {
      cancelled = true
      clearTimeout(timeout)
      controller.abort()
    }
  }, [attempt])
  return <Catalog.Provider value={{ data, failed, reload, cheap, setCheap, free, setFree }}>{children}</Catalog.Provider>
}

export const useCatalog = () => useContext(Catalog)

export function CatalogStatus() {
  const { failed, reload } = useCatalog()
  return failed
    ? <div className="notice" role="alert">Кейсы временно недоступны.
        <button type="button" className="link" onClick={reload}>Обновить</button>
      </div>
    : <div className="loading-grid" role="status" aria-label="Загружаем кейсы"><i /><i /><i /><i /></div>
}
