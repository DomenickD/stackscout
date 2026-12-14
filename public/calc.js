// Shared NAS storage calculator logic. Loaded as a plain <script> in the
// browser (attaches to window.StackScoutCalc) and via require() in tests
// (module.exports) -- no build step, no dependency.
(function (root) {
 const DEFAULT_PRICES = { 12: 115, 16: 160, 18: 175, 20: 195, 22: 205, 24: 210 }
 const SIZES = Object.keys(DEFAULT_PRICES).map(Number)
 const MIN_TARGET_TB = 1
 const MAX_TARGET_TB = 288

 function isValidTarget(target) {
  return Number.isFinite(target) && target >= MIN_TARGET_TB && target <= MAX_TARGET_TB
 }

 function isValidPrice(price) {
  return Number.isFinite(price) && price > 0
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
  return { size, count, capacity, total, fits, priced, eligible: fits && priced }
 }

 // From a list of evaluated options, pick the cheapest eligible one.
 // Ties favor fewer drives.
 function pickCheapest(options) {
  const eligible = options.filter(o => o.eligible)
  eligible.sort((a, b) => a.total - b.total || a.count - b.count)
  return eligible[0] || null
 }

 const api = {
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
