import { memo } from "react"
import { useNavigate } from "react-router-dom"
import { triggerHaptic } from "../utils/haptics"
import { formatStars } from "../utils/crashHelpers"
import { Star } from "./ui/Icons"

function CaseCard({ item, index }) {
  const navigate = useNavigate()
  const priority = index < 2
  return (
    <button className="cover" type="button" style={{ "--tone": item.tone, "--glint-delay": -(index * 5 % 14) * .64 + "s" }}
      onClick={event => {
        triggerHaptic()
        const rect = event.currentTarget.querySelector(".cover-img").getBoundingClientRect()
        navigate("/case/" + item.id, { state: {
          fromHome: true, origin: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, width: rect.width },
        } })
      }}>
      <span className="cover-art">
        <span className="cover-orbit" />
        <img className="cover-img" src={item.image} alt="" draggable={false}
          loading={priority ? "eager" : "lazy"} decoding="async" fetchpriority={priority ? "high" : "auto"} />
      </span>
      <strong>{item.name}</strong>
      <span className="cover-price">{item.free ? "Бесплатно" : <><Star />{formatStars(item.price)}</>}</span>
    </button>
  )
}

export default memo(CaseCard)
