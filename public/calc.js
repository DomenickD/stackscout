// Shared calculator logic. Loaded as a plain <script> in the
// browser (attaches to window.StackScoutCalc) and via require() in tests
// (module.exports) -- no build step, no dependency.
(function (root) {
 const DEFAULT_PRICES = { 12: 115, 16: 160, 18: 175, 20: 195, 22: 205, 24: 210 }
 const SIZES = Object.keys(DEFAULT_PRICES).map(Number)
 const MIN_TARGET_TB = 1
 const MAX_TARGET_TB = 288

 function isValidTarget(target) {
  return Number.isInteger(target) && target >= MIN_TARGET_TB && target <= MAX_TARGET_TB
 }

 function isValidPrice(price) {
  return Number.isFinite(price) && price >= 0.01 && price <= 99999 &&
   Math.abs(price * 100 - Math.round(price * 100)) < 1e-8
 }

 // Minimum drives needed for `target` usable TB on `size` TB drives at
 // the given parity level (0 = none, 1 = RAID 5, 2 = RAID 6).
 function driveCount(target, size, parity) {
  const minForParity = parity ? parity + 2 : 1
  const dataDrivesNeeded = Math.ceil(target / size)
  return Math.max(minForParity, dataDrivesNeeded + parity)
 }

 function usableCapacity(count, size, parity) {
  return (count - parity) * size
 }

 // Round the per-drive price to cents before multiplying, matching how a
 // retailer would total a cart, then re-divide back to dollars.
 function totalCost(pricePerDrive, count) {
  return (Math.round(pricePerDrive * 100) * count) / 100
 }

 // Evaluate one drive size against a target/bays/parity/price combination.
 function evaluateOption(size, { target, bays, parity, price }) {
  const count = driveCount(target, size, parity)
  const capacity = usableCapacity(count, size, parity)
  const total = totalCost(price, count)
  const fits = isValidTarget(target) && count <= bays
  const priced = isValidPrice(price) && total > 0
  const costPerTB = fits && priced ? total / capacity : null
  return { size, count, capacity, total, costPerTB, fits, priced, eligible: fits && priced }
 }

 // From a list of evaluated options, pick the cheapest eligible one.
 // Ties favor fewer drives.
 function pickCheapest(options) {
  const eligible = options.filter(o => o.eligible)
  eligible.sort((a, b) => a.total - b.total || a.count - b.count)
  return eligible[0] || null
 }

 function electricity(watts, hours, rate) {
  if (![watts, hours, rate].every(Number.isFinite) ||
      watts < 0 || watts > 100000 || hours < 0 || hours > 24 || rate < 0 || rate > 100) return null
  const annualKWh = watts * hours * 365 / 1000
  const annual = annualKWh * rate
  return { annualKWh, annual, monthly: annual / 12, daily: annual / 365 }
 }

 // A full, unshared KV cache for each sequence on one GPU.
 function inferenceMemory({ billions, bits, layers, heads, dimension, tokens, sequences, cacheBits, reserve }) {
  const within = (n, min, max) => Number.isFinite(n) && n >= min && n <= max
  const count = (n, max) => Number.isInteger(n) && within(n, 1, max)
  if (!within(billions, 0.01, 2000) || !within(bits, 1, 32) ||
      !count(layers, 512) || !count(heads, 512) || !count(dimension, 1024) ||
      !count(tokens, 2097152) || !count(sequences, 256) ||
      ![8, 16, 32].includes(cacheBits) || !within(reserve, 0, 1024)) return null
  const weights = billions * 1e9 * bits / 8 / 2 ** 30
  const cache = 2 * layers * heads * dimension * tokens * sequences * (cacheBits / 8) / 2 ** 30
  const total = weights + cache + reserve
  return { weights, cache, reserve, total, minimum: Math.ceil(total) }
 }

 function compareGPUs(cards, minimum) {
  if (!Number.isInteger(minimum) || minimum < 0 || minimum > 1024) return null
  const rows = cards.map(({ price, memory }, index) => {
   if (!isValidPrice(price) || !Number.isInteger(memory) || memory < 1 || memory > 1024) return null
   return { index, price, memory, unit: price / memory, fits: memory >= minimum }
  })
  const eligible = rows.filter(row => row?.fits)
  const cheapest = eligible.slice().sort((a, b) => a.price - b.price || b.memory - a.memory)[0]
  // Cross-multiply whole cents to avoid breaking exact ties on floating-point noise.
  const value = eligible.sort((a, b) =>
   Math.round(a.price * 100) * b.memory - Math.round(b.price * 100) * a.memory || a.price - b.price)[0]
  return { rows, cheapest, value }
 }

 const cents = price => Math.round(price * 100)
 const optionalCost = price => price === 0 || isValidPrice(price)

 function driveLot({ count, size, failed, bid, fees, single }) {
  if (!Number.isInteger(count) || count < 1 || count > 1000 ||
      !Number.isFinite(size) || size < 0.01 || size > 1000 || !isValidPrice(size) ||
      !Number.isInteger(failed) || failed < 0 || failed > count ||
      !isValidPrice(bid) || !optionalCost(fees) || !isValidPrice(single)) return null
  const total = cents(bid) + cents(fees)
  function scenario(losses) {
   const working = count - losses
   const capacity = working * Math.round(size * 100) / 100
   const value = working * cents(single)
   const ceiling = value - cents(fees)
   return { losses, working, capacity, savings: (value - total) / 100,
    maxBid: ceiling > 0 ? ceiling / 100 : null,
    perDrive: working ? total / (100 * working) : null,
    perTB: working ? total / (100 * capacity) : null }
  }
  const limit = count - Math.ceil(total / cents(single))
  // Always show both extremes and the rows on either side of break-even.
  const points = new Set([0, count, failed, failed - 1, failed + 1, limit, limit + 1])
  const scenarios = [...points].filter(n => n >= 0 && n <= count).sort((a,b) => a - b).map(scenario)
  return { ...scenario(failed), total: total / 100, limit, scenarios }
 }

 function miniPC({ kit, ram, ssd, os, extras, complete }) {
  if (!isValidPrice(kit) || !isValidPrice(complete) || ![ram, ssd, os, extras].every(optionalCost)) return null
  const parts = [ram, ssd, os, extras].reduce((sum, price) => sum + cents(price), 0)
  const built = cents(kit) + parts
  return { built: built / 100, parts: parts / 100, complete,
   savings: (cents(complete) - built) / 100, budget: (cents(complete) - cents(kit)) / 100 }
 }

 const api = {
  driveLot,
  miniPC,
  inferenceMemory,
  compareGPUs,
  electricity,
  DEFAULT_PRICES,
  SIZES,
  MIN_TARGET_TB,
  MAX_TARGET_TB,
  isValidTarget,
  isValidPrice,
  driveCount,
  usableCapacity,
  totalCost,
  evaluateOption,
  pickCheapest
 }

 if (typeof module !== 'undefined' && module.exports) module.exports = api
 else root.StackScoutCalc = api
})(typeof window !== 'undefined' ? window : globalThis)
