// Prices are integer US cents. Compare current asking prices, never historical discounts.
const MAX_AGE = 15 * 60 * 1000

function rank(offers, now, { category, condition } = {}) {
 const groups = new Map()
 const seen = new Set()
 for (const item of offers) {
  if (item.observed > now || now - item.observed >= MAX_AGE || item.ends <= now ||
      (category && item.category !== category) || (condition && item.condition !== condition) ||
      seen.has(item.id)) continue
  seen.add(item.id)
  const key = [item.category, item.model, item.size, item.condition].join('/')
  if (!groups.has(key)) groups.set(key, new Map())
  const sellers = groups.get(key)
  const prior = sellers.get(item.seller)
  if (!prior || prior.total > item.total) sellers.set(item.seller, item)
 }
 const rows = []
 for (const sellers of groups.values()) {
  const sorted = [...sellers.values()].sort((a, b) => a.total - b.total || a.id.localeCompare(b.id))
  for (const item of sorted) {
   const peers = sorted.filter(peer => peer !== item)
   const mid = Math.floor(peers.length / 2)
   const median = peers.length < 3 ? null : (peers[mid].total + peers[peers.length % 2 ? mid : mid - 1].total) / 2
   const { seller, ends, observed, ...offer } = item
   rows.push({
    ...offer, observedAt: new Date(observed).toISOString(),
    validUntil: new Date(Math.min(ends, observed + MAX_AGE)).toISOString(),
    centsPerUnit: item.total / item.size, peerCount: peers.length, peerMedianCents: median,
    belowMedianPct: median === null ? null : Math.round((median - item.total) * 1000 / median) / 10,
    candidate: median !== null && item.total * 10 <= median * 9
   })
  }
 }
 return rows.sort((a, b) => a.category.localeCompare(b.category) ||
  a.centsPerUnit - b.centsPerUnit || a.total - b.total || a.id.localeCompare(b.id))
}

module.exports = { rank, MAX_AGE }
