import { useMotion } from "../../hooks/useMotion"
import { displayDrop, shortDrop } from "../../utils/catalog"
import { formatStars } from "../../utils/crashHelpers"
import Art from "../ui/Art"
import { Star } from "../ui/Icons"

export default function CaseResult({ drop, demo, selling, error, close, sell }) {
  const active = useMotion()
  const full = displayDrop(drop)
  const label = shortDrop(drop)
  const title = full.startsWith(label) ? label : full
  const variant = full.slice(title.length).trim()
  const price = formatStars(drop.priceStars)
  return (
    <section className="outcome" aria-live="polite">
      <h2>{demo ? "Результат демо" : "Ваш подарок"}</h2>
      <div className="reveal">
        <div className="platform"><i /><i /></div>
        <Art url={drop.lottie} active={active} image={drop.png ? "/drops/" + drop.png + ".webp" : null} />
        <div className="sparkle" aria-hidden="true" />
      </div>
      <div className="outcome-caption">
        <h3>{title}</h3>
        {variant && <div className="variant">{variant}</div>}
        {drop.png !== "star" && drop.priceStars != null && <span className="result-cost"><Star />{price}</span>}
        <p>{demo ? "В демо предмет не попадает в инвентарь." : "Предмет добавлен в инвентарь."}</p>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <div className="outcome-actions">
        <button type="button" className="action violet" disabled={selling} onClick={close}>
          {demo ? "Вернуться к кейсу" : "Забрать"}
        </button>
        {!demo && drop.priceStars != null && !error &&
          <button type="button" className="secondary-action" disabled={selling} onClick={sell}>
            {selling ? "Подтверждаем…" : "Продать за " + price + " Stars"}
          </button>}
      </div>
    </section>
  )
}
