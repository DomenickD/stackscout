const { setTimeout: delay } = require('node:timers/promises')

function ebaySource(mode, env, { request = fetch, sleep = delay, clock = Date.now } = {}) {
 if (!['sandbox', 'production'].includes(mode)) throw Error('Choose sandbox or production explicitly')
 const sandbox = mode === 'sandbox'
 if (!sandbox && env.EBAY_BROWSE_ENABLED !== 'true') throw Error('Production Browse access is disabled')
 const prefix = sandbox ? 'EBAY_SANDBOX_' : 'EBAY_'
 const id = env[prefix + 'CLIENT_ID']
 const secret = env[prefix + 'CLIENT_SECRET']
 if (!id || !secret) throw Error('Missing ' + mode + ' application credentials')
 const campaign = sandbox ? '' : env.EBAY_CAMPAIGN_ID || ''
 if (campaign && !/^\d{10}$/.test(campaign)) throw Error('Invalid EPN campaign ID')
 const origin = sandbox ? 'https://api.sandbox.ebay.com' : 'https://api.ebay.com'
 let token
 let refreshAt = 0
 let blockedUntil = 0

 // Never log request headers, raw error bodies or access tokens.
 async function json(path, options) {
  for (let attempt = 0; attempt < 2; attempt++) {
   if (clock() < blockedUntil) throw Error('eBay cooldown active')
   if (attempt) await sleep(1000)
   let response
   try {
    response = await request(origin + path, {
     ...options, redirect: 'error', signal: AbortSignal.timeout(10000)
    })
   } catch {
    if (!attempt) continue
    throw Error('eBay request timed out or failed')
   }
   if (response.status === 204) return { total: 0 }
   if (response.ok) {
    try { return await response.json() } catch { throw Error('Invalid eBay JSON') }
   }
   await response.body?.cancel()
   const retry = response.headers.get('retry-after')
   if (response.status === 429 || (response.status >= 500 && retry)) {
    const until = /^\d+$/.test(retry) ? clock() + Number(retry) * 1000 : Date.parse(retry)
    blockedUntil = Math.max(clock() + 60000, until || 0)
   } else if (response.status >= 500 && !attempt) continue
   if ([401, 403].includes(response.status)) {
    refreshAt = 0
    blockedUntil = clock() + 60000
   }
   throw Error('eBay HTTP ' + response.status)
  }
 }

 async function search(product) {
  if (!token || clock() >= refreshAt) {
   const result = await json('/identity/v1/oauth2/token', {
    method: 'POST',
    headers: {
     Authorization: 'Basic ' + Buffer.from(id + ':' + secret).toString('base64'),
     'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'https://api.ebay.com/oauth/api_scope' })
   })
   if (typeof result?.access_token !== 'string' || !result.access_token ||
       !Number.isFinite(result.expires_in) || result.expires_in <= 0) throw Error('Invalid token response')
   token = result.access_token
   refreshAt = clock() + (result.expires_in - 60) * 1000
  }
  const params = new URLSearchParams({
   q: product.model + ' ' + product.size + product.unit + (product.category === 'hdd' ? ' SATA' : ''),
   category_ids: product.categoryId, limit: '50',
   filter: 'buyingOptions:{FIXED_PRICE},itemLocationCountry:US,deliveryCountry:US'
  })
  const headers = { Authorization: 'Bearer ' + token, 'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US' }
  if (campaign) headers['X-EBAY-C-ENDUSERCTX'] = 'affiliateCampaignId=' + campaign
  await sleep(500)
  const data = await json('/buy/browse/v1/item_summary/search?' + params, { headers })
  if (data?.total === 0) return []
  if (!Array.isArray(data?.itemSummaries)) throw Error('Malformed Browse result')
  return data.itemSummaries.slice(0, 50)
 }
 return { mode, search, sandbox, campaign }
}

module.exports = { ebaySource }
