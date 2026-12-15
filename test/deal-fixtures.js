// Entirely synthetic Browse-shaped examples. No real eBay data or links are requested.
function example(product, number, price, shipping = 0, conditionId = '3000') {
 const id = String(900000000000 + number)
 return {
  itemId: 'v1|' + id + '|0',
  title: product.model + ' ' + product.size + product.unit + (product.category === 'hdd' ? ' SATA HDD' : ' GPU'),
  conditionId, seller: { username: 'demo-' + number }, itemLocation: { country: 'US' },
  buyingOptions: ['FIXED_PRICE'], price: { value: String(price), currency: 'USD' },
  shippingOptions: [{ shippingCostType: 'FIXED', shippingCost: { value: String(shipping), currency: 'USD' } }],
  itemWebUrl: 'https://www.sandbox.ebay.com/itm/' + id
 }
}

const demo = {
 mode: 'synthetic', sandbox: true,
 async search(product) {
  const offset = product.size * 100
  const base = product.category === 'hdd' ? product.size * 10 : product.size * 25
  const row = (n, ...args) => example(product, offset + n, ...args)
  return [
   row(1, base * 0.8, 5), row(2, base - 12, 12), row(3, base + 10), row(4, base, 20),
   row(5, base + 50, 0, '1000'), row(1, base * 0.8, 5),
   { ...row(6, 5), shippingOptions: [] }, { ...row(7, 1), buyingOptions: ['AUCTION'] }
  ]
 }
}

module.exports = { example, demo }
