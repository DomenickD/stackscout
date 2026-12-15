// Only search for hardware we can identify. Expand with reviewed model/capacity pairs.
const catalog = [
 { category: 'hdd', categoryId: '56083', model: 'ST16000NM001G', size: 16, unit: 'TB' },
 { category: 'hdd', categoryId: '56083', model: 'ST18000NM000J', size: 18, unit: 'TB' },
 { category: 'gpu', categoryId: '27386', model: 'RTX 3060', size: 12, unit: 'GB' },
 { category: 'gpu', categoryId: '27386', model: 'RTX 3090', size: 24, unit: 'GB' }
]

const conditions = new Map([
 ['1000', 'New'], ['1500', 'Open box'], ['2000', 'Certified refurbished'],
 ['2010', 'Excellent refurbished'], ['2020', 'Very good refurbished'],
 ['2030', 'Good refurbished'], ['2500', 'Seller refurbished'], ['3000', 'Used']
])

function cents(money) {
 if (money?.currency !== 'USD' || typeof money.value !== 'string' ||
     !/^\d{1,6}(\.\d{1,2})?$/.test(money.value)) return null
 return Math.round(Number(money.value) * 100)
}

// A wrong match can distort every offer's peer median. Favor precision over recall.
const reject = [
 /\b(PARTS?|BROKEN|FAULTY|DEFECTIVE|REPAIR|DAMAGED|UNTESTED|ISSUES?|READ|EMPTY|ONLY|AS.IS|NOT|NON.WORKING|MODIFIED|STRIPPED)\b/,
 /\b(BUNDLE|LOT|PACK|PAIR|BULK|KIT|CHOOSE|PICK|FOR|REPLACEMENT|REPLICA|DUMMY)\b/,
 /\b(COOLER|WATER[ -]?BLOCK|HEATSINK|BACKPLATE|SHROUD|FANS?|ENCLOSURE|CADDY|TRAY|ADAPTER|SHELL|SHIELD|CHASSIS|HOUSING|SCREWS?|PCB|STICKERS?|BRACKET)\b/,
 /\b(LAPTOP|MOBILE|SAS|SSD|NVME|TI|SUPER)\b/,
 /\b\d+\s*(?:[X×](?=\d|\b)|PCS\b|PACK\b|DRIVES\b)|\bX\s*\d+\b/
]

function matches(title, product) {
 if (typeof title !== 'string' || !title || title.length > 160) return false
 const text = title.toUpperCase()
 const description = text.replace(/\bPCI[- ]?E(?:XPRESS)?\s*(?:\d+(?:\.\d+)?\s*)?X16\b/g, ' ')
 if (reject.some(pattern => pattern.test(description))) return false
 const sizes = [...text.matchAll(/(\d+(?:\.\d+)?)\s*([GT])B\b(?!\/S\b)/g)]
 if (sizes.length !== 1 || Number(sizes[0][1]) !== product.size || sizes[0][2] !== product.unit[0]) return false
 if (product.category === 'hdd') {
  return /\bSATA(?:III|3)?\b/.test(text) && text.match(/\bST\d+[A-Z0-9]+\b/g)?.join() === product.model
 }
 const models = text.match(/\bRTX\s*\d{4}\b/g) || []
 return models.length === 1 && models[0].replace(/\s/g, '') === product.model.replace(' ', '')
}

function listingURL(raw, id, sandbox) {
 if (typeof raw !== 'string' || raw.length > 2048) return null
 try {
  const url = new URL(raw)
  const host = sandbox ? 'sandbox.ebay.com' : 'ebay.com'
  if (url.protocol !== 'https:' || ![host, 'www.' + host].includes(url.hostname) ||
      url.port || url.username || url.password || !/^\/itm\/(?:[^/]+\/)?\d+\/?$/.test(url.pathname) ||
      url.pathname.split('/').filter(Boolean).pop() !== id) return null
  return url.href
 } catch { return null }
}

function normalize(item, product, now, { sandbox = false, campaign = '' } = {}) {
 if (!item || !matches(item.title, product) || !conditions.has(item.conditionId)) return null
 const id = /^v1\|(\d{9,15})\|0$/.exec(item.itemId)?.[1]
 if (!id || (item.legacyItemId && item.legacyItemId !== id) ||
     item.itemGroupHref || item.itemGroupType || item.adultOnly ||
     item.itemLocation?.country !== 'US' || !Array.isArray(item.buyingOptions) ||
     !item.buyingOptions.includes('FIXED_PRICE') || item.buyingOptions.includes('AUCTION')) return null
 if (item.categories && (!Array.isArray(item.categories) ||
     !item.categories.some(category => category?.categoryId === product.categoryId))) return null
 const seller = item.seller?.username
 if (typeof seller !== 'string' || !seller.trim()) return null
 const ends = item.itemEndDate === undefined ? Infinity : Date.parse(item.itemEndDate)
 if (!(ends > now)) return null
 const price = cents(item.price)
 if (!price || !Array.isArray(item.shippingOptions)) return null
 const rates = item.shippingOptions.filter(s => s?.shippingCostType === 'FIXED')
  .map(s => cents(s.shippingCost)).filter(n => n !== null)
 if (!rates.length) return null
 const shipping = Math.min(...rates)
 const affiliate = campaign && listingURL(item.itemAffiliateWebUrl, id, sandbox)
 const url = affiliate || listingURL(item.itemWebUrl, id, sandbox)
 if (!url) return null
 return {
  ...product, id, seller: seller.trim().toLowerCase(), condition: conditions.get(item.conditionId),
  price, shipping, total: price + shipping, url, affiliate: Boolean(affiliate), ends, observed: now
 }
}

module.exports = { catalog, conditions, normalize }
