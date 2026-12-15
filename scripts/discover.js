const { setTimeout: delay } = require('node:timers/promises')
const { createEngine } = require('../src/deals/engine')
const { ebaySource } = require('../src/deals/ebay')
const { catalog, conditions } = require('../src/deals/catalog')

async function main() {
 const [mode = 'demo', ...args] = process.argv.slice(2)
 const options = { cycles: 1 }
 for (const arg of args) {
  if (arg === '--json') options.json = true
  else if (/^--category=(gpu|hdd)$/.test(arg)) options.category = arg.slice(11)
  else if (arg.startsWith('--condition=') && [...conditions.values()].includes(arg.slice(12))) options.condition = arg.slice(12)
  else if (/^--cycles=[1-6]$/.test(arg)) options.cycles = Number(arg.slice(9))
  else throw Error('Unknown option. See agents/DEALS.md.')
 }
 if (mode === 'preview') {
  if (args.length) throw Error('Preview does not take arguments')
  const { demo } = require('../test/deal-fixtures')
  console.log(require('./deal-preview').preview(await createEngine(demo)()))
  return
 }
 const source = mode === 'demo' ? require('../test/deal-fixtures').demo : ebaySource(mode, process.env)
 const products = catalog.filter(product => !options.category || product.category === options.category)
 const discover = createEngine(source, Date.now, products)
 const usd = cents => '$' + (cents / 100).toFixed(2)
 for (let i = 0; i < options.cycles; i++) {
  if (i) await delay(15 * 60 * 1000)
  const result = await discover(options)
  if (mode === 'demo') {
   for (const row of result.listings) {
    delete row.url
    delete row.id
   }
  }
  if (options.json) console.log(JSON.stringify(result))
  else {
   console.log(result.source.toUpperCase(), result.checkedAt, mode === 'production'
    ? 'Private review only. Verify availability and shipping before use.'
    : 'TEST DATA ONLY — no live offers.')
   console.table(result.searches)
   console.table(result.listings.map(row => ({
    model: row.model, capacity: row.size + row.unit, condition: row.condition,
    price: usd(row.price), shipping: usd(row.shipping), subtotal: usd(row.total),
    unit: usd(row.centsPerUnit) + '/' + row.unit,
    peers: row.peerCount, median: row.peerMedianCents === null ? '—' : usd(row.peerMedianCents),
    candidate: row.candidate ? row.belowMedianPct + '% below peers' : '—'
   })))
   console.log('Prices include fixed shipping before tax. Candidates compare current offers only.')
  }
  if (result.searches.some(search => search.error)) {
   process.exitCode = 1
   break
  }
 }
}

main().catch(error => {
 console.error(error.message)
 process.exitCode = 1
})
