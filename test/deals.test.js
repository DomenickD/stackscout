const { test } = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { catalog, normalize } = require('../src/deals/catalog')
const { rank, MAX_AGE } = require('../src/deals/rank')
const { createEngine } = require('../src/deals/engine')
const { ebaySource } = require('../src/deals/ebay')
const { example, demo } = require('./deal-fixtures')
const now = Date.UTC(2026, 11, 15)
const [drive, , gpu] = catalog
const parse = (item, product = drive) => normalize(item, product, now, demo)
const offer = (...args) => parse(example(drive, ...args))

test('deal prices include fixed shipping and retain cents without exposing seller identity', () => {
 const item = example(drive, 1, 119.99, 5.25)
 const [row] = rank([parse(item)], now)
 assert.equal(row.total, 12524)
 assert.equal(row.centsPerUnit, 12524 / 16)
 assert.equal(row.condition, 'Used')
 assert.equal(row.candidate, false)
 assert.equal(row.peerMedianCents, null)
 assert.equal(row.seller, undefined)
 assert.equal(parse(example(gpu, 2, 300), gpu).size, 12)
})

test('interface speeds and PCIe lane counts are distinct from capacity and lot size', () => {
 const disk = example(drive, 1, 150)
 const card = example(gpu, 2, 300)
 assert.equal(parse({ ...disk, title: disk.title + ' 6Gb/s' }).size, 16)
 assert.equal(parse({ ...card, title: card.title + ' PCIe 4.0 x16' }, gpu).size, 12)
 for (const qty of ['2x16TB', '2×16TB', '2 x 16TB']) {
  assert.equal(parse({ ...disk, title: disk.title.replace('16TB', qty) }), null)
 }
})

test('exclude unknown shipping, auctions, foreign currencies, variants and misleading titles', () => {
 const item = example(drive, 1, 100)
 for (const override of [
  { shippingOptions: [] }, { shippingOptions: [{ shippingCostType: 'CALCULATED', shippingCost: item.price }] },
  { price: { currency: 'CAD', value: '5' } }, { price: { currency: 'USD', value: '1.222' } },
  { buyingOptions: ['AUCTION', 'FIXED_PRICE'] }, { conditionId: '7000' }, { seller: {} },
  { itemLocation: { country: 'CA' } }, { itemGroupHref: 'group' }, { itemId: item.itemId + '1' },
  { itemEndDate: 'invalid' }, { itemEndDate: new Date(now).toISOString() }, { categories: [] }
 ]) assert.equal(parse({ ...item, ...override }), null)
 for (const prefix of ['lot of 2', '2x', 'for parts', 'SAS', '16TB', 'untested', 'caddy']) {
  assert.equal(parse({ ...item, title: prefix + ' ' + item.title }), null, prefix)
 }
 for (const title of ['RTX 3060 Ti 12GB', 'RTX 3060 8GB', 'RTX 3060 12GB fan', 'RTX3060 12GB laptop',
  'RTX 3060 12GB or RTX 3090', 'RTX 3060 12GB box only']) {
  assert.equal(parse({ ...example(gpu, 1, 30), title }, gpu), null, title)
 }
})

test('only use item-specific HTTPS links and require a campaign to select affiliate URLs', () => {
 const item = example(drive, 1, 100)
 const regular = item.itemWebUrl.replace('sandbox.', '')
 const tagged = regular + '?example=tracked'
 const raw = { ...item, itemWebUrl: regular, itemAffiliateWebUrl: tagged }
 for (const bad of ['http://www.ebay.com/itm/900000000001', regular + '0',
  regular.replace('ebay.com', 'ebay.com.example'), regular.replace('www.', 'somebody@www.')]) {
  assert.equal(normalize({ ...raw, itemWebUrl: bad }, drive, now), null)
 }
 assert.equal(normalize(raw, drive, now).url, regular)
 assert.equal(normalize(raw, drive, now, { campaign: 'test' }).url, tagged)
 assert.equal(normalize({ ...raw, itemAffiliateWebUrl: 'bad' }, drive, now, { campaign: 'test' }).affiliate, false)
})

test('compare with three other sellers of the same model and condition, with a 10% cutoff', () => {
 const peers = [offer(2, 95), offer(3, 100), offer(4, 105)]
 const best = offer(1, 85, 5)
 const duplicate = { ...offer(6, 130), seller: best.seller }
 const rows = rank([duplicate, best, ...peers, peers[0], offer(5, 50, 0, '1000')], now, { condition: 'Used' })
 assert.equal(rows.length, 4)
 assert.equal(rows[0].peerMedianCents, 10000)
 assert.equal(rows[0].belowMedianPct, 10)
 assert.equal(rows[0].candidate, true)
 assert.equal(rank([offer(1, 85.01, 5), ...peers], now)[0].candidate, false)
 assert.equal(rank([best, ...peers.slice(0, 2)], now)[0].candidate, false)
 assert.equal(rank([best, ...peers, offer(7, 110)], now)[0].peerMedianCents, 10250)
})

test('exclude expired and stale observations even when a previously valid peer disappears', () => {
 const items = [offer(1, 60), offer(2, 100), offer(3, 105), { ...offer(4, 110), ends: now + 100 }]
 assert.equal(rank(items, now)[0].candidate, true)
 assert.equal(rank(items, now + 100)[0].candidate, false)
 assert.equal(rank(items, now + MAX_AGE).length, 0)
})

test('simultaneous readers share refresh, partial outages drop only failed model results', async () => {
 let time = now
 let calls = 0
 const discover = createEngine({ ...demo, async search(product) {
  calls++
  if (time > now && product === drive) throw Error('Unavailable')
  return demo.search(product)
 } }, () => time)
 const [all, gpus] = await Promise.all([discover(), discover({ category: 'gpu' })])
 assert.equal(calls, catalog.length)
 assert.equal(gpus.listings.length, 10)
 assert.equal(all.listings.length, 20)
 time += MAX_AGE / 2
 const partial = await discover()
 assert.equal(partial.listings.length, 15)
 assert.equal(partial.searches[0].error, 'Unavailable')
 await discover()
 assert.equal(calls, catalog.length * 2)
})

const fake = { EBAY_SANDBOX_CLIENT_ID: 'example', EBAY_SANDBOX_CLIENT_SECRET: 'fixture' }
const token = () => Response.json({ access_token: 'test', expires_in: 7200 })
const sleep = async () => {}

test('separate sandbox and production configuration, disabled by default', () => {
 assert.throws(() => ebaySource('production', fake), /disabled/)
 assert.throws(() => ebaySource('production', { ...fake, EBAY_BROWSE_ENABLED: 'true' }), /Missing/)
 assert.throws(() => ebaySource('sandbox', {}), /Missing/)
 assert.throws(() => ebaySource('oops', fake), /explicitly/)
})

test('mock Browse reuses application token, uses fixed origin and retries a transient failure once', async () => {
 const calls = []
 const responses = [token(), new Response(null, { status: 503 }), Response.json({ itemSummaries: [example(drive, 1, 100)] }), new Response(null, { status: 204 })]
 const source = ebaySource('sandbox', fake, { sleep, request: async (url, options) => {
  calls.push({ url, options })
  return responses.shift()
 } })
 assert.equal((await source.search(drive)).length, 1)
 assert.deepEqual(await source.search(gpu), [])
 assert.equal(calls.length, 4)
 assert.equal(calls[0].url, 'https://api.sandbox.ebay.com/identity/v1/oauth2/token')
 assert.equal(new URL(calls[1].url).searchParams.get('category_ids'), drive.categoryId)
 assert.equal(calls[1].options.headers.Authorization, 'Bearer test')
 assert.ok(calls.every(call => call.options.redirect === 'error'))
})

test('rate limit stops subsequent requests and does not surface response bodies', async () => {
 let calls = 0
 const source = ebaySource('sandbox', fake, { sleep, request: async () => {
  if (++calls === 1) return token()
  return new Response('private diagnostic', { status: 429, headers: { 'retry-after': '120' } })
 } })
 await assert.rejects(source.search(gpu), { message: 'eBay HTTP 429' })
 await assert.rejects(source.search(drive), /cooldown/)
 assert.equal(calls, 2)
})

test('default CLI mode is synthetic and omits links and identifiers', () => {
 const output = execFileSync(process.execPath, [require.resolve('../scripts/discover.js'), 'demo', '--json', '--category=hdd', '--condition=Used'], { encoding: 'utf8' })
 const result = JSON.parse(output)
 assert.equal(result.source, 'synthetic')
 assert.equal(result.listings.length, 8)
 assert.equal(result.searches.length, 2)
 assert.ok(result.listings.every(item => item.category === 'hdd' && item.condition === 'Used'))
 assert.doesNotMatch(output, /https:|seller|"id":/)
})

test('offline preview never includes a link or accepts a live source', async () => {
 const { preview } = require('../scripts/deal-preview')
 const report = await createEngine(demo)()
 const html = preview(report)
 assert.match(html, /SYNTHETIC DEMO/)
 assert.match(html, /32 samples · 20 distinct offers · 4 flagged/)
 assert.doesNotMatch(html, /https?:|href=|<script/)
 assert.throws(() => preview({ ...report, source: 'production' }), /restricted/)
})

test('prod adapter passes the campaign only to Browse and accepts empty results', async () => {
 const calls = []
 const source = ebaySource('production', {
  EBAY_BROWSE_ENABLED: 'true', EBAY_CLIENT_ID: 'example', EBAY_CLIENT_SECRET: 'fixture',
  EBAY_CAMPAIGN_ID: '0000000000'
 }, { sleep, request: async (url, options) => {
  calls.push({ url, headers: options.headers })
  return calls.length === 1 ? token() : Response.json({ total: 0 })
 } })
 assert.deepEqual(await source.search(drive), [])
 assert.equal(calls[0].headers['X-EBAY-C-ENDUSERCTX'], undefined)
 assert.equal(calls[1].headers['X-EBAY-C-ENDUSERCTX'], 'affiliateCampaignId=0000000000')
 assert.equal(new URL(calls[1].url).origin, 'https://api.ebay.com')
})
