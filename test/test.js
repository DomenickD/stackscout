// Test suite for StackScout. Run with `npm test` / `node test/test.js`
// (no dependencies).
//
// Two modes:
//  - Local/CI (default): unit-tests calc.js directly, then spawns its own
//    server.js on an ephemeral port and runs integration tests against it.
//    This is what GitHub Actions and `npm test` use -- no production
//    server required.
//  - Production monitor: `node test/test.js <SITE_URL> [--log]` (or
//    SITE_URL env var) skips spawning a server and runs a smaller set of
//    checks against the given URL instead. Used by scripts/monitor.sh.
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const path = require('node:path')
const fs = require('node:fs')
const calc = require('../public/calc.js')

const ROOT_DIR = path.join(__dirname, '..')
const SERVER_PATH = path.join(ROOT_DIR, 'src', 'server.js')
const HEALTH_LOG = path.join(ROOT_DIR, 'health.log')

const target = (process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null) || process.env.SITE_URL

async function waitForHealth (base, timeoutMs = 8000) {
 const deadline = Date.now() + timeoutMs
 while (Date.now() < deadline) {
  try {
   const r = await fetch(base + '/health')
   if (r.status === 200) return
  } catch { /* server not up yet */ }
  await new Promise(r => setTimeout(r, 100))
 }
 throw new Error('Server did not become healthy in time')
}

if (!target) require('./deals.test.js')

// ---------- calc.js unit tests (always run, no server needed) ----------

test('no-parity storage calculation uses full combined capacity', () => {
 assert.equal(calc.driveCount(48, 16, 0), 3)
 assert.equal(calc.usableCapacity(3, 16, 0), 48)
})

test('RAID 5 enforces a 3-drive minimum even for a tiny target', () => {
 assert.equal(calc.driveCount(1, 24, 1), 3)
 assert.equal(calc.driveCount(48, 24, 1), 3)
 assert.equal(calc.usableCapacity(3, 24, 1), 48)
})

test('RAID 6 enforces a 4-drive minimum even for a tiny target', () => {
 assert.equal(calc.driveCount(1, 24, 2), 4)
 assert.equal(calc.usableCapacity(4, 24, 2), 48)
})

test('insufficient drive bays marks the option as not fitting', () => {
 const option = calc.evaluateOption(16, { target: 48, bays: 2, parity: 1, price: 160 })
 assert.equal(option.count, 4)
 assert.equal(option.fits, false)
 assert.equal(option.eligible, false)
})

test('invalid prices are rejected and excluded from eligibility', () => {
 assert.equal(calc.isValidPrice(0), false)
 assert.equal(calc.isValidPrice(-5), false)
 assert.equal(calc.isValidPrice(NaN), false)
 assert.equal(calc.isValidPrice(199.99), true)
 const option = calc.evaluateOption(16, { target: 48, bays: 6, parity: 1, price: 0 })
 assert.equal(option.priced, false)
 assert.equal(option.eligible, false)
})

test('invalid capacity (storage target) values are rejected', () => {
 assert.equal(calc.isValidTarget(0), false)
 assert.equal(calc.isValidTarget(289), false)
 assert.equal(calc.isValidTarget(NaN), false)
 assert.equal(calc.isValidTarget(1), true)
 assert.equal(calc.isValidTarget(288), true)
})

test('cheapest configuration selection picks lowest total, then fewest drives', () => {
 const options = [
  { total: 640, count: 4, eligible: true, label: 'four-16s' },
  { total: 630, count: 3, eligible: true, label: 'three-24s' },
  { total: 10, count: 1, eligible: false, label: 'too-cheap-but-ineligible' }
 ]
 assert.equal(calc.pickCheapest(options).label, 'three-24s')

 const tied = [
  { total: 500, count: 4, eligible: true, label: 'more-drives' },
  { total: 500, count: 3, eligible: true, label: 'fewer-drives' }
 ]
 assert.equal(calc.pickCheapest(tied).label, 'fewer-drives')

 assert.equal(calc.pickCheapest([{ total: 1, count: 1, eligible: false }]), null)
})

test('price reset functionality restores the documented default prices', () => {
 assert.deepEqual(calc.DEFAULT_PRICES, { 12: 115, 16: 160, 18: 175, 20: 195, 22: 205, 24: 210 })
 assert.deepEqual(calc.SIZES, [12, 16, 18, 20, 22, 24])
})

test('NAS recommendations exclude invalid amounts and show usable unit cost', () => {
 assert.equal(calc.isValidTarget(1.5), false)
 for (const price of [0.009, 1.001, 100000, Infinity]) assert.equal(calc.isValidPrice(price), false)
 assert.equal(calc.isValidPrice(19.99), true)
 const option = calc.evaluateOption(24, { target: 48, bays: 4, parity: 1, price: 210 })
 assert.equal(option.costPerTB, 630 / 48)
})

test('electricity uses a 365-day year and handles idle and invalid inputs', () => {
 const cost = calc.electricity(50, 24, 0.16)
 assert.equal(cost.annualKWh, 438)
 assert.equal(cost.annual, 70.08)
 assert.equal(cost.monthly, 5.84)
 assert.equal(calc.electricity(100, 0, 1).annual, 0)
 assert.equal(calc.electricity(100, 12, 0).annual, 0)
 for (const args of [[NaN, 24, 1], [-1, 1, 1], [1, 25, 1], [1, 1, -1]]) {
  assert.equal(calc.electricity(...args), null)
 }
})

const model = { billions: 14.7, bits: 4.5, layers: 48, heads: 8, dimension: 128,
 tokens: 8192, sequences: 1, cacheBits: 16, reserve: 2 }

test('14B example accounts for weights, KV cache and runtime in binary GiB', () => {
 const estimate = calc.inferenceMemory(model)
 assert.equal(estimate.weights, 8268750000 / 1073741824)
 assert.equal(estimate.cache, 1.5)
 assert.equal(estimate.total, estimate.weights + 3.5)
 assert.equal(estimate.minimum, 12)
})

test('concurrent requests share weights, doubling context doubles only the cache', () => {
 const single = calc.inferenceMemory(model)
 for (const change of [{ sequences: 2 }, { tokens: 16384 }]) {
  const estimate = calc.inferenceMemory({ ...model, ...change })
  assert.equal(estimate.total, single.total + 1.5)
  assert.equal(estimate.minimum, 13)
 }
 assert.equal(calc.inferenceMemory({ ...model, cacheBits: 8 }).cache, 0.75)
 assert.equal(calc.inferenceMemory({ ...model, reserve: 0 }).total, single.total - 2)
})

test('invalid model dimensions and memory assumptions produce no recommendation', () => {
 for (const change of [{ billions: NaN }, { bits: 0 }, { dimension: 0 }, { layers: 513 },
  { heads: 1.5 }, { tokens: -1 }, { sequences: 0 }, { reserve: Infinity }, { cacheBits: 3 }]) {
  assert.equal(calc.inferenceMemory({ ...model, ...change }), null)
 }
})

const offers = [{ memory: 12, price: 300 }, { memory: 16, price: 400 }, { memory: 24, price: 480 }]

test('GPU comparison distinguishes minimum outlay from unit value and accepts VRAM targets', () => {
 const result = calc.compareGPUs(offers, calc.inferenceMemory(model).minimum)
 assert.equal(result.cheapest.index, 0)
 assert.equal(result.value.index, 2)
 assert.equal(result.value.unit, 20)
 assert.equal(calc.compareGPUs(offers, 16).cheapest.index, 1)
 assert.equal(calc.compareGPUs(offers, 25).value, undefined)
})

test('GPU ties favor lower outlay per equal unit cost and more memory at equal price', () => {
 assert.equal(calc.compareGPUs(offers.slice(0, 2).reverse(), 0).value.memory, 12)
 assert.equal(calc.compareGPUs([...offers, { memory: 32, price: 300 }], 0).cheapest.memory, 32)
})

test('invalid GPU offers cannot win and invalid minimums are rejected', () => {
 for (const minimum of [NaN, -1, 1.5, 1025]) assert.equal(calc.compareGPUs(offers, minimum), null)
 const invalid = [{ memory: 0, price: 1 }, { memory: 1.2, price: 2 },
  { memory: 24, price: 0.001 }, { memory: 32, price: NaN }]
 assert.equal(calc.compareGPUs(invalid, 0).value, undefined)
 assert.equal(calc.compareGPUs(invalid.concat(offers), 0).cheapest.price, 300)
})

const lot = { count: 10, size: 16, failed: 2, bid: 900, fees: 50, single: 135 }
const pc = { kit: 280, ram: 75, ssd: 65, os: 0, extras: 10, complete: 460 }

test('drive lot accounts for fixed costs and crosses break-even at three failures', () => {
 const r = calc.driveLot(lot)
 assert.deepEqual([r.total, r.capacity, r.perDrive, r.perTB, r.savings, r.maxBid, r.limit],
  [950, 128, 118.75, 950 / 128, 130, 1030, 2])
 assert.equal(r.scenarios.find(s => s.losses === 3).savings, -5)
 assert.deepEqual(r.scenarios.map(s => s.losses), [0, 1, 2, 3, 10])
})

test('drive lot handles zero working drives, excessive fees and exact ties', () => {
 const r = calc.driveLot({ ...lot, failed: 10 })
 assert.deepEqual([r.capacity, r.perTB, r.perDrive, r.maxBid, r.savings], [0, null, null, null, -950])
 assert.equal(calc.driveLot({ ...lot, fees: 1080 }).maxBid, null)
 assert.equal(calc.driveLot({ ...lot, bid: 1030 }).savings, 0)
 assert.equal(calc.driveLot({ ...lot, count: 1, failed: 0, size: 0.5, fees: 0 }).perTB, 1800)
})

test('invalid lot assumptions are rejected', () => {
 for (const change of [{count:0}, {count:1001}, {size:NaN}, {failed:-1}, {failed:0.2},
  {failed:11}, {bid:0}, {single:0}, {fees:-1}, {bid:1.001}]) {
  assert.equal(calc.driveLot({ ...lot, ...change }), null)
 }
})

test('mini PC compares equivalent delivered totals, upgrades and reused parts', () => {
 assert.deepEqual(calc.miniPC(pc), {built:430, parts:150, complete:460, savings:30, budget:180})
 assert.equal(calc.miniPC({ ...pc, os:50 }).savings, -20)
 assert.equal(calc.miniPC({ ...pc, ram:0, ssd:0, extras:0 }).savings, 180)
 assert.equal(calc.miniPC({ ...pc, kit:0.1, ram:0.2, ssd:0, extras:0, complete:0.3 }).savings, 0)
})

test('mini PC requires real base prices and nonnegative cent amounts', () => {
 for (const change of [{kit:0}, {complete:Infinity}, {ram:NaN}, {ssd:-1}, {os:1.234}, {extras:null}]) {
  assert.equal(calc.miniPC({ ...pc, ...change }), null)
 }
})

const guides = ["/guides/100tb-nas","/guides/used-hard-drive-lots","/guides/barebones-vs-prebuilt-mini-pc"]
const retailerLinks = new Set([
 "https://www.newegg.com/p/pl?d=NAS+Hard+Drives",
 "https://www.bhphotovideo.com/c/buy/internal-hard-drives/ci/6525/cp/42179%2B6525",
 "https://www.newegg.com/Mini-PC-Mini-Barebones/Category/ID-3"
])

test('guide tables match the calculator results', () => {
 const rows = guides.map(route => {
  const file = path.join(ROOT_DIR, 'public', path.basename(route) + '.html')
  return Array.from(fs.readFileSync(file, 'utf8').matchAll(/<tr[^>]*>(<td>.*)<\/tr>/g),
   m => [...m[1].matchAll(/<td>([^<]*)<\/td>/g)].map(c => c[1]))
 })
 const price = (n, digits = 0) => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
 assert.deepEqual(rows[0], [18,20,22,24].map(size => {
  const p = calc.DEFAULT_PRICES[size]
  const r = calc.evaluateOption(size, {target:100, bays:8, parity:2, price:p})
  return [r.count + ' × ' + size + ' TB', r.capacity + ' TB', price(p), price(r.total)]
 }))
 assert.deepEqual(rows[1], [0,1,2,3].map(failed => {
  const r = calc.driveLot({ ...lot, failed })
  return [String(r.working), price(r.perDrive, 2), price(r.savings), price(r.maxBid)]
 }))
 assert.deepEqual(rows[2].map(row => row.slice(1)), [{}, {os:50}, {os:50, ssd:0}].map(change => {
  const r = calc.miniPC({ ...pc, ...change })
  return [price(r.parts), price(r.built), price(r.savings)]
 }))
})

// Only request known first-party paths. Never follow shopping links or redirects.
async function checkSite (base) {
 const tools = { '/': '/app.js', '/electricity-calculator': '/electricity.js',
  '/vram-calculator': '/vram.js', '/gpu-value-calculator': '/gpu.js',
  '/hard-drive-lot-calculator': '/buying.js', '/mini-pc-cost-calculator': '/buying.js' }
 const pages = [...Object.keys(tools), ...guides, '/about.html', '/faq.html', '/methodology.html', '/disclosure.html', '/privacy.html']
 const assets = [...new Set(Object.values(tools)), '/calc.js', '/style.css', '/favicon.svg']
 async function get (path) {
  const r = await fetch(base + path, { redirect: 'error', signal: AbortSignal.timeout(10000) })
  assert.equal(r.status, 200, path)
  return r.text()
 }
 const robots = await get('/robots.txt')
 assert.ok(robots.includes('Sitemap: ' + base + '/sitemap.xml'))
 assert.match(robots, /Allow: \//)
 const xml = await get('/sitemap.xml')
 const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1])
 assert.deepEqual(urls.sort(), pages.map(p => base + p).sort())
 const bodies = new Map()
 for (const path of [...pages, ...assets]) bodies.set(path, await get(path))
 for (const page of pages) {
  const html = bodies.get(page)
  assert.match(html, /<title>[^<]*RigBadger<\/title>/)
  assert.doesNotMatch(html, /{{NAV}}|{{CANONICAL}}/)
  for (const route of Object.keys(tools)) {
   assert.ok(html.includes('href="' + route + '"'), page + ' missing ' + route)
  }
  assert.ok(html.includes('rel="canonical" href="' + base + page + '"'), page)
  assert.ok(html.includes('property="og:url" content="' + base + page + '"'), page)
  assert.match(html, /<title>[^<]+<\/title>/)
  assert.match(html, /name="description" content="[^"]+"/)
  assert.ok(html.includes('href="/privacy.html"'), page + ' missing privacy link')
  if (page === '/privacy.html') {
   assert.match(html, /Rakuten Advertising/)
   assert.match(html, /opt out of a referral/)
   assert.match(html, /Global Privacy Control/)
   assert.doesNotMatch(html, /<(script|iframe)\b/i)
  }
  if (page === '/faq.html') {
   const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1]
   for (const path of [...Object.keys(tools), ...guides]) assert.ok(main.includes('href="' + path + '"'), 'FAQ missing ' + path)
  }
  if (page === '/guides/used-hard-drive-lots') assert.ok(html.includes('href="/guides/100tb-nas"'))
  if (guides.includes(page)) {
   assert.ok(bodies.get('/').includes('href="' + page + '"'))
   assert.match(html, /Illustrative USD prices/)
   assert.match(html, /earns no commission/)
   assert.match(html, /href="https:\/\/www.newegg.com\//)
  }
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
   const url = new URL(ref, base + page)
   if (guides.includes(page) && url.origin !== base) assert.ok(retailerLinks.has(ref), ref)
   if (url.hostname === 'www.ebay.com') {
    assert.equal(url.protocol, 'https:')
    assert.equal(url.pathname, '/sch/i.html')
    assert.ok(url.searchParams.get('_nkw'))
   }
   if (url.origin !== base) continue
   assert.ok(bodies.has(url.pathname), page + ' links to ' + ref)
   if (url.hash) assert.ok(bodies.get(url.pathname).includes('id="' + url.hash.slice(1) + '"'), ref)
  }
 }
 for (const [route, script] of Object.entries(tools)) {
  assert.ok(bodies.get(route).includes('src="' + script), route)
  assert.ok(bodies.get(route).includes('src="/calc.js'))
 }
 if (process.env.CHECK_RELEASE === '1') {
  for (const asset of assets) {
   const local = fs.readFileSync(path.join(ROOT_DIR, 'public', asset), 'utf8')
   assert.ok(local.replaceAll('\r\n', '\n') === bodies.get(asset).replaceAll('\r\n', '\n'), asset + ' differs from release')
  }
  assert.match(bodies.get('/'), /name="google-site-verification"/)
 }
 if (target) report('Homepage verification tags present', 'Google', bodies.get('/').includes('google-site-verification'), 'Bing', bodies.get('/').includes('msvalidate.01'))
}

// ---------- integration tests ----------

if (target) {
 // Production monitor mode.
 const base = target.replace(/\/$/, '')

 test('[prod] sitemap, metadata and internal links', () => checkSite(base))

 test('[prod] health endpoint returns ok', async () => {
  const r = await fetch(base + '/health', { signal: AbortSignal.timeout(10000) })
  assert.equal(r.status, 200)
  assert.equal(await r.text(), 'ok')
 })

 test('[prod] homepage is reachable and serves the calculator', async () => {
  const r = await fetch(base + '/', { signal: AbortSignal.timeout(10000) })
  assert.equal(r.status, 200)
  assert.match(await r.text(), /NAS drive calculator/)
 })

 test('[prod] affiliate link configuration is readable', async () => {
  const r = await fetch(base + '/links.json', { signal: AbortSignal.timeout(10000) })
  assert.equal(r.status, 200)
  const links = await r.json()
  for (const [size, href] of Object.entries(links)) {
   assert.ok(calc.SIZES.includes(Number(size)))
   const url = new URL(href)
   assert.equal(url.protocol, 'https:')
   assert.ok(['www.ebay.com', 'ebay.us', 'ebay.com', 'rover.ebay.com'].includes(url.hostname))
   assert.ok(!url.username && !url.password)
  }
  report('Site healthy.', Object.keys(links).length, 'configured affiliate links. Attribution requires manual verification.')
 })

 test('[prod] missing route returns 404', async () => {
  const r = await fetch(base + '/this-route-does-not-exist', { signal: AbortSignal.timeout(10000) })
  assert.equal(r.status, 404)
 })
} else {
 // Local/CI mode: spawn our own server.js instance.
 let child
 let base

 before(async () => {
  const port = 3100 + Math.floor(Math.random() * 2000)
  base = `http://127.0.0.1:${port}`
  child = spawn(process.execPath, [SERVER_PATH], {
   cwd: ROOT_DIR,
   env: {
    ...process.env,
    PORT: String(port),
    EBAY_16: 'https://www.ebay.com/sch/i.html?_nkw=16TB+NAS+HDD',
    EBAY_12: '',
    EBAY_18: '',
    EBAY_20: '',
    EBAY_22: '',
    EBAY_24: ''
   },
   stdio: 'ignore'
  })
  await waitForHealth(base)
 })

 after(() => { child.kill() })

 test('health endpoint returns ok', async () => {
  const r = await fetch(base + '/health')
  assert.equal(r.status, 200)
  assert.equal(await r.text(), 'ok')
 })

 test('homepage serves the calculator', async () => {
  const r = await fetch(base + '/')
  assert.equal(r.status, 200)
  assert.match(await r.text(), /NAS drive calculator/)
 })

 test('missing routes return a custom 404 page', async () => {
  const r = await fetch(base + '/this-route-does-not-exist')
  assert.equal(r.status, 404)
  assert.match(await r.text(), /404/)
 })

 test('sitemap, metadata and internal links', () => checkSite(base))

 test('source archives are not exposed', async () => {
  for (const p of ['/source.zip', '/StackScout.zip']) {
   const r = await fetch(base + p)
   assert.equal(r.status, 404)
  }
 })

 test('affiliate link configuration is exposed only for configured sizes', async () => {
  const r = await fetch(base + '/links.json')
  assert.equal(r.status, 200)
  const links = await r.json()
  assert.equal(links['16'], 'https://www.ebay.com/sch/i.html?_nkw=16TB+NAS+HDD')
  assert.ok(!links['12'])
  assert.ok(!links['24'])
 })

 test('invalid affiliate link configuration prevents the server from starting', async () => {
  const bad = spawn(process.execPath, [SERVER_PATH], {
   cwd: ROOT_DIR,
   env: { ...process.env, PORT: '0', EBAY_12: 'https://not-ebay.example.com/aff' },
   stdio: 'ignore'
  })
  const [code] = await once(bad, 'exit')
  assert.notEqual(code, 0)
 })

 test('valid search-engine verification tokens are injected into the homepage', async () => {
  const port = 3100 + Math.floor(Math.random() * 2000)
  const verifyBase = `http://127.0.0.1:${port}`
  const child2 = spawn(process.execPath, [SERVER_PATH], {
   cwd: ROOT_DIR,
   env: { ...process.env, PORT: String(port), GOOGLE_SITE_VERIFICATION: 'abcDEF123_-xyz', BING_SITE_VERIFICATION: 'bing789TOKEN' },
   stdio: 'ignore'
  })
  try {
   await waitForHealth(verifyBase)
   const html = await (await fetch(verifyBase + '/')).text()
   assert.match(html, /<meta name="google-site-verification" content="abcDEF123_-xyz">/)
   assert.match(html, /<meta name="msvalidate\.01" content="bing789TOKEN">/)
  } finally {
   child2.kill()
  }
 })

 test('malformed verification tokens are rejected, not injected', async () => {
  const port = 3100 + Math.floor(Math.random() * 2000)
  const verifyBase = `http://127.0.0.1:${port}`
  const child3 = spawn(process.execPath, [SERVER_PATH], {
   cwd: ROOT_DIR,
   env: { ...process.env, PORT: String(port), GOOGLE_SITE_VERIFICATION: '"><script>alert(1)</script>' },
   stdio: 'ignore'
  })
  try {
   await waitForHealth(verifyBase)
   const html = await (await fetch(verifyBase + '/')).text()
   assert.doesNotMatch(html, /site-verification/)
   assert.doesNotMatch(html, /<script>alert/)
  } finally {
   child3.kill()
  }
 })
}

if (process.argv.includes('--log')) {
 process.on('exit', code => {
  const line = `${new Date().toISOString()} ${code === 0 ? 'PASS' : 'FAIL'} exit=${code} target=${target || 'local'}\n`
  fs.appendFileSync(HEALTH_LOG, line)
 })
}

function report (...args) {
 console.log([new Date().toISOString(), ...args].join(' '))
}
