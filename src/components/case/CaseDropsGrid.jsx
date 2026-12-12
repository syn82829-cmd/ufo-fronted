import { useState } from "react"
import { displayDrop, formatDetailedPercent, priceDisplayShares, shortDrop, priceRarity } from "../../utils/catalog"
import { formatStars } from "../../utils/crashHelpers"
import { useMotion } from "../../hooks/useMotion"
import { triggerHaptic } from "../../utils/haptics"
import Art from "../ui/Art"
import { Star } from "../ui/Icons"

export default function CaseDropsGrid({ drops, free }) {
  const [selected, setSelected] = useState(null)
  const motion = useMotion()
  // Temporary visual mock values. Real server odds and demo draw weights are unchanged.
  const visualShares = priceDisplayShares(drops)
  return (
    <section className="contents">
      <div className="contents-heading"><h2>Содержимое кейса</h2><span className="drop-odds-heading">Шанс выпадения</span></div>
      <div className="prizes">
        {drops.map((d, index) => {
          const active = selected === d.id
          return (
            <button type="button" className={'prize' + (d.png === 'star' ? ' gold' : '')} key={d.id}
              aria-pressed={active} onClick={() => { triggerHaptic(); setSelected(active ? null : d.id) }}>
              <Art image={'/drops/' + d.png + '.webp'} url={active ? d.lottie : null} active={active && motion} />
              <strong>{active ? displayDrop(d) : shortDrop(d)}</strong>
              <small className="prize-odds"
                title="Временный визуальный процент на основе стоимости, не реальный шанс выпадения.">
                {formatDetailedPercent(visualShares[index])}
              </small>
              {active && <>
                <span className="prize-value"><Star />{formatStars(d.priceStars)}
                  {d.priceGems && <span>{d.priceGems} TON</span>}</span>
                {d.chance === 0 && <span className="prize-rarity">Редкость: {priceRarity(d, drops)}</span>}
              </>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
