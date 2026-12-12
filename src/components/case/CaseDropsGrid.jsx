import { useState } from "react"
import { actualDropPercent, displayDrop, formatDetailedPercent, priceDisplayShares, shortDrop, priceRarity } from "../../utils/catalog"
import { formatStars } from "../../utils/crashHelpers"
import { useMotion } from "../../hooks/useMotion"
import { triggerHaptic } from "../../utils/haptics"
import Art from "../ui/Art"
import { Star } from "../ui/Icons"

export default function CaseDropsGrid({ drops, free }) {
  const [selected, setSelected] = useState(null)
  const motion = useMotion()
  const total = drops.reduce((sum, d) => sum + (Number(d.chance) || 0), 0)
  const priceShares = priceDisplayShares(drops)
  return (
    <section className="contents">
      <div className="contents-heading"><h2>Внутри кейса</h2><span className="price-index-heading">Индекс по стоимости<small>не вероятность</small></span></div>
      <div className="prizes">
        {drops.map((d, index) => {
          const active = selected === d.id
          return (
            <button type="button" className={'prize' + (d.png === 'star' ? ' gold' : '')} key={d.id}
              aria-pressed={active} onClick={() => { triggerHaptic(); setSelected(active ? null : d.id) }}>
              <Art image={'/drops/' + d.png + '.webp'} url={active ? d.lottie : null} active={active && motion} />
              <strong>{active ? displayDrop(d) : shortDrop(d)}</strong>
              <small className="prize-value-index"
                title="Условный индекс по стоимости предмета среди дропов этого кейса. Это не шанс выпадения.">
                {formatDetailedPercent(priceShares[index])}<span> по цене</span>
              </small>
              <small className="prize-actual-odds"
                title="Фактическая вероятность из действующего серверного каталога.">
                Шанс: {formatDetailedPercent(actualDropPercent(d, total))}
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
