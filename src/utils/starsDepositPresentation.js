export const MIN_STARS = 250
export const MAX_STARS = 5000
export const BONUS_TIERS = Object.freeze([
  { minAmount: 5000, percent: 30 },
  { minAmount: 2500, percent: 25 },
  { minAmount: 1000, percent: 20 },
  { minAmount: 500, percent: 18 },
  { minAmount: 250, percent: 15 },
])

export function getBonusPercent(amount) {
  const numericAmount = Math.max(0, Math.floor(Number(amount) || 0))
  return BONUS_TIERS.find((tier) => numericAmount >= tier.minAmount)?.percent || 0
}

export function getCreditAmount(amount) {
  const numericAmount = Math.max(0, Math.floor(Number(amount) || 0))
  return numericAmount + Math.floor(numericAmount * getBonusPercent(numericAmount) / 100)
}

