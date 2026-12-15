const { catalog, normalize } = require('./catalog')
const { rank, MAX_AGE } = require('./rank')

// One in-memory snapshot per process. No polling, listing history or database.
function createEngine(source, clock = Date.now, products = catalog) {
 let snapshot = []
 let searches = []
 let nextRefresh = 0
 let pending

 async function refresh() {
  const offers = []
  const results = []
  for (const product of products) {
   const observed = clock()
   try {
    const items = await source.search(product)
    const accepted = items.map(item => normalize(item, product, observed, source)).filter(Boolean)
    offers.push(...accepted)
    results.push({ model: product.model, scanned: items.length, accepted: accepted.length })
   } catch (error) {
    // A failed model never inherits offers from a previous run.
    results.push({ model: product.model, error: error.message })
   }
  }
  searches = results
  snapshot = offers
  nextRefresh = clock() + (results.some(r => r.error) ? 60000 : MAX_AGE / 2)
 }

 return async function discover(filters = {}) {
  if (clock() >= nextRefresh) {
   if (!pending) pending = refresh().finally(() => { pending = null })
   await pending
  }
  const now = clock()
  snapshot = snapshot.filter(row => row.ends > now && now - row.observed < MAX_AGE)
  return {
   source: source.mode, checkedAt: new Date(now).toISOString(), searches,
   listings: rank(snapshot, now, filters)
  }
 }
}

module.exports = { createEngine }
