const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const sizes = [12, 16, 18, 20, 22, 24]
const links = {}
for (const size of sizes) {
 const link = process.env['EBAY_' + size]
 if (!link) continue
 const url = new URL(link)
 if (url.protocol !== 'https:' || !['www.ebay.com', 'ebay.us', 'ebay.com', 'rover.ebay.com'].includes(url.hostname) || url.username || url.password) {
  throw new Error('Check EBAY_' + size)
 }
 links[size] = url.href
}

const PUBLIC_DIR = path.join(__dirname, '..', 'public')
const read = name => fs.readFileSync(path.join(PUBLIC_DIR, name))

const nav = read('nav.html').toString()
const page = name => read(name).toString().replace('{{NAV}}', nav)

// Pages that need {{CANONICAL}} substituted with the requesting origin.
const htmlPages = {
 '/': page('index.html'),
 '/electricity-calculator': page('electricity.html'),
 '/vram-calculator': page('vram.html'),
 '/gpu-value-calculator': page('gpu.html'),
 '/hard-drive-lot-calculator': page('lot.html'),
 '/mini-pc-cost-calculator': page('mini.html'),
 '/guides/100tb-nas': page('100tb-nas.html'),
 '/guides/used-hard-drive-lots': page('used-hard-drive-lots.html'),
 '/guides/barebones-vs-prebuilt-mini-pc': page('barebones-vs-prebuilt-mini-pc.html'),
 '/about.html': page('about.html'),
 '/faq.html': page('faq.html'),
 '/methodology.html': page('methodology.html'),
 '/disclosure.html': page('disclosure.html'),
 '/privacy.html': page('privacy.html')
}
// Search engines check the initial homepage HTML. Accept token values only.
const verificationTags = [
 ['google-site-verification', process.env.GOOGLE_SITE_VERIFICATION],
 ['msvalidate.01', process.env.BING_SITE_VERIFICATION]
].filter(([, value]) => value && /^[A-Za-z0-9_-]{1,256}$/.test(value))
 .map(([name, value]) => `<meta name="${name}" content="${value}">`)
 .join('')

if (verificationTags) {
 htmlPages['/'] = htmlPages['/'].replace('</head>', verificationTags + '</head>')
}

const notFoundPage = page('404.html')

const staticAssets = {
 '/style.css': ['text/css', read('style.css')],
 '/electricity.js': ['text/javascript', read('electricity.js')],
 '/vram.js': ['text/javascript', read('vram.js')],
 '/gpu.js': ['text/javascript', read('gpu.js')],
 '/buying.js': ['text/javascript', read('buying.js')],
 '/app.js': ['text/javascript', read('app.js')],
 '/calc.js': ['text/javascript', read('calc.js')],
 '/favicon.svg': ['image/svg+xml', read('favicon.svg')],
 '/links.json': ['application/json', JSON.stringify(links)],
 '/health': ['text/plain', 'ok']
}

const sitemapPaths = Object.keys(htmlPages)

function originFor (req) {
 const proto = req.headers['x-forwarded-proto'] || 'http'
 const host = req.headers.host || 'localhost'
 return `${proto}://${host}`
}

const securityHeaders = {
 'X-Content-Type-Options': 'nosniff',
 'X-Frame-Options': 'DENY',
 'Referrer-Policy': 'strict-origin-when-cross-origin',
 'Permissions-Policy': 'geolocation=(), camera=(), microphone=()',
 'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
 'Content-Security-Policy': "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'"
}

function send (res, status, type, body, cacheControl) {
 res.writeHead(status, { ...securityHeaders, 'Content-Type': type, 'Cache-Control': cacheControl })
 res.end(body)
}

http.createServer((req, res) => {
 const route = req.url.split('?')[0]

 if (Object.hasOwn(htmlPages, route)) {
  const html = htmlPages[route].split('{{CANONICAL}}').join(originFor(req))
  return send(res, 200, 'text/html; charset=utf-8', html, 'no-cache')
 }

 if (Object.hasOwn(staticAssets, route)) {
  const [type, data] = staticAssets[route]
  return send(res, 200, type, data, type === 'application/json' || type === 'text/plain' ? 'no-cache' : 'public, max-age=300')
 }

 if (route === '/robots.txt') {
  const origin = originFor(req)
  return send(res, 200, 'text/plain', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`, 'public, max-age=300')
 }

 if (route === '/sitemap.xml') {
  const origin = originFor(req)
  const urls = sitemapPaths.map(p => ` <url><loc>${origin}${p}</loc></url>`).join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  return send(res, 200, 'application/xml', xml, 'public, max-age=300')
 }

 const notFoundHtml = notFoundPage.split('{{CANONICAL}}').join(originFor(req))
 return send(res, 404, 'text/html; charset=utf-8', notFoundHtml, 'no-cache')
}).listen(process.env.PORT || 3000, '0.0.0.0')
