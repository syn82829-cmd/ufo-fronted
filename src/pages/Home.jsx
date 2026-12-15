import { memo } from "react"
import { CatalogStatus, useCatalog } from "../context/Catalog"
import { triggerHaptic } from "../utils/haptics"
import { Icon } from "../components/ui/Icons"
import CaseCard from "../components/CaseCard"
import DailyGiftCard from "../components/DailyGiftCard"
import LiveDrops from "../components/LiveDrops"

function Home() {
  const { data, cheap, setCheap, free, setFree } = useCatalog()
  const visible = Object.values(data || {})
    .filter(item => !free || item.free)
    .sort((a, b) => cheap ? a.price - b.price : b.price - a.price)

  return (
    <>
      <div className="daily-gift-slot"><DailyGiftCard /></div>
      <section className="shelf">
        <div className="shelf-head">
          <h2>Кейсы</h2>
          <div className="sort">
            <button type="button" aria-label="По цене" aria-pressed={cheap}
              onClick={() => { triggerHaptic(); if (!free) setCheap(!cheap); setFree(false) }}>
              {cheap ? "Дешевле" : "Дороже"}<Icon name={cheap ? "up" : "down"} size={15} />
            </button>
            <button type="button" aria-pressed={free} onClick={() => { triggerHaptic(); setFree(!free) }}>Бесплатно</button>
          </div>
        </div>
        {data ? <div className="catalog">
          {visible.map((item, index) => <CaseCard key={item.id} item={item} index={index} />)}
        </div> : <CatalogStatus />}
        <LiveDrops />
      </section>
    </>
  )
}

export default memo(Home)
