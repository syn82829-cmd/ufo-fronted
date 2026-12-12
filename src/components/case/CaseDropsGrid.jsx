import { useState } from "react"
import { displayDrop, shortDrop, priceRarity } from "../../utils/catalog"
import { formatStars } from "../../utils/crashHelpers"
import { useMotion } from "../../hooks/useMotion"
import { triggerHaptic } from "../../utils/haptics"
import Art from "../ui/Art"
import { Star } from "../ui/Icons"

const percent = new Intl.NumberFormat("ru-RU", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function CaseDropsGrid({ drops, free }) {
  const [selected, setSelected] = useState(null)
  const motion = useMotion()
  const total = drops.reduce((sum, d) => sum + d.chance, 0)
  return (
    <section className="contents">
      <div className="contents-heading"><h2>Внутри кейса</h2>{!free && <span>Шанс выпадения</span>}</div>
      <div className="prizes">
        {drops.map(d => {
          const active = selected === d.id
          return (
            <button type="button" className={'prize' + (d.png === 'star' ? ' gold' : '')} key={d.id}
              aria-pressed={active} onClick={() => { triggerHaptic(); setSelected(active ? null : d.id) }}>
              <Art image={'/drops/' + d.png + '.webp'} url={active ? d.lottie : null} active={active && motion} />
              <strong>{active ? displayDrop(d) : shortDrop(d)}</strong>
              {!free && <small className={d.chance === 0 ? "prize-unavailable" : ""}
                title={d.chance === 0 ? "Шанс 0%. " + priceRarity(d, drops) + " по стоимости в этом кейсе" : undefined}>
                {d.chance === 0 ? "Не выпадает" : percent.format(d.chance / total)}
              </small>}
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
