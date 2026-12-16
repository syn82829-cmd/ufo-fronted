import { useState } from "react"
import { displayDrop, shortDrop } from "../../utils/catalog"
import { formatStars } from "../../utils/crashHelpers"
import { useMotion } from "../../hooks/useMotion"
import { triggerHaptic } from "../../utils/haptics"
import Art from "../ui/Art"
import { Star } from "../ui/Icons"

export default function CaseDropsGrid({ drops, headerAction, preview = false }) {
  const [selected, setSelected] = useState(null)
  const motion = useMotion()
  return (
    <section className="contents">
      <div className={"contents-heading" + (headerAction ? " has-demo-toggle" : "")}>
        <h2>{preview ? "Содержимое кейса" : "Возможный выигрыш"}</h2>
        {headerAction}
      </div>
      <div className="prizes">
        {drops.map(d => {
          const active = selected === d.id
          return (
            <button type="button" className={'prize' + (d.png === 'star' ? ' gold' : '')} key={d.id}
              aria-pressed={active} onClick={() => { triggerHaptic(); setSelected(active ? null : d.id) }}>
              <Art image={'/drops/' + d.png + '.webp'} url={active ? d.lottie : null} active={active && motion} />
              <strong>{active ? displayDrop(d) : shortDrop(d)}</strong>
              <span className="prize-value"><Star />{formatStars(d.priceStars)}
                {d.priceGems && <span>{d.priceGems} TON</span>}</span>
              {!preview && d.chance === 0 && <span className="prize-value">Недоступен для выпадения</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
