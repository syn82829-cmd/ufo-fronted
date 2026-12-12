// The moving strip is a *visual catalogue preview*, not a draw. Its contents
// have no relationship to the odds of receiving a prize. Only the exact
// server-confirmed winner (or a real-weighted demo winner) ends at the marker.
export const REEL_WINNER_INDEX = 45
export const REEL_DURATION_MS = 5400

function shuffle(items, random) {
  const values = [...items]
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(Math.max(0, random()) * (i + 1)))
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}

export function makeDisplayReel(drops, winner, random = Math.random, winnerIndex = REEL_WINNER_INDEX) {
  if (!winner) return []
  const pool = (drops || []).filter(d => d && d.id && d.png)
  if (!pool.length) return [winner]

  const total = winnerIndex + 8
  const result = []
  let bag = []
  const take = (avoidId) => {
    if (!bag.length) bag = shuffle(pool, random)
    if (avoidId && bag[0]?.id === avoidId) {
      let other = bag.findIndex(d => d.id !== avoidId)
      if (other < 0 && pool.some(d => d.id !== avoidId)) {
        // The remainder of this bag is one item; begin another diverse cycle.
        bag = shuffle(pool, random)
        other = bag.findIndex(d => d.id !== avoidId)
      }
      if (other > 0) [bag[0], bag[other]] = [bag[other], bag[0]]
    }
    return bag.shift()
  }
  for (let i = 0; i < total; i++) {
    if (i === winnerIndex) {
      result.push(winner)
      continue
    }
    const avoidId = i === winnerIndex - 1 || i === winnerIndex + 1
      ? winner.id : result.at(-1)?.id
    result.push(take(avoidId))
  }
  return result
}
