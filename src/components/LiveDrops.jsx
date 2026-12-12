import { memo, useEffect, useState } from "react"
import { socket } from "../socket"

function LiveDrops() {
  const [drops, setDrops] = useState([])
  useEffect(() => {
    const update = items => setDrops(Array.isArray(items) ? items.filter(d => d && !d.fake).slice(0, 7) : [])
    const clear = () => setDrops([])
    socket.on("live:drops", update)
    socket.on("disconnect", clear)
    socket.emit("live:drops:get")
    return () => {
      socket.off("live:drops", update)
      socket.off("disconnect", clear)
    }
  }, [])

  if (!drops.length) return null
  return (
    <section className="recent-drops">
      <h3>Последние подарки</h3>
      <div>{drops.map((drop, i) => <img src={drop.image} alt={drop.name} loading="lazy" key={i} />)}</div>
    </section>
  )
}
export default memo(LiveDrops)
