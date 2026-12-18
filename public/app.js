// Homepage calculator UI. Pure math lives in calc.js (loaded before this file).
const calc = window.StackScoutCalc
const by = id => document.getElementById(id)
const sizes = calc.SIZES
const prices = calc.DEFAULT_PRICES

for (let i = 1; i <= 12; i++) by('bays').add(new Option(i + (i === 1 ? ' bay' : ' bays'), i, false, i === 4))
if (new URLSearchParams(location.search).get('example') === '100tb') {
 by('goal').value = '100'
 by('bays').value = '8'
 by('raid').value = '2'
}

for (const s of sizes) {
 by('rows').insertAdjacentHTML('beforeend', `<div class="grid drive" id="r${s}"><strong>${s} TB</strong><label>$ <input aria-label="${s} TB price" id="p${s}" type="number" min="0.01" max="99999" step=".01" value="${prices[s]}"></label><span><em>Drives</em><b></b></span><span><em>Usable TB</em><b></b></span><span><em>Total cost</em><b></b><small></small></span><a href="https://www.ebay.com/sch/i.html?_nkw=${s}TB+NAS+SATA+CMR+HDD" target="_blank" rel="noopener sponsored" aria-label="Search eBay for ${s} TB drives">eBay &#8599;</a></div>`)
}

const usd = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

function update () {
 const target = by('goal').valueAsNumber
 const bays = +by('bays').value
 const parity = +by('raid').value
 const valid = by('goal').validity.valid && calc.isValidTarget(target)
 const options = []
 for (const s of sizes) {
  const row = by('r' + s)
  const input = by('p' + s)
  const price = input.validity.valid ? input.valueAsNumber : NaN
  const evalResult = calc.evaluateOption(s, { target: valid ? target : 0, bays, parity, price })
  row.classList.remove('win')
  const fields = [
   valid ? evalResult.count + (evalResult.fits ? '' : ' · too many') : '—',
   evalResult.fits ? evalResult.capacity : '—',
   evalResult.fits && evalResult.priced ? usd(evalResult.total) : '—'
  ]
  row.querySelectorAll('b').forEach((el, i) => { el.textContent = fields[i] })
  row.querySelector('small').textContent = evalResult.eligible ? usd(evalResult.costPerTB) + '/TB' : ''
  if (evalResult.eligible) options.push(evalResult)
 }
 const best = calc.pickCheapest(options)
 if (best) by('r' + best.size).classList.add('win')
 const anyDefault = sizes.some(s => by('p' + s).dataset.edited !== 'yes')
 by('result').innerHTML = !valid
  ? `Enter a whole number from ${calc.MIN_TARGET_TB} to ${calc.MAX_TARGET_TB} TB.`
  : !best
   ? 'No priced configuration fits. Check prices, increase bays or lower your target.'
   : `<b>${best.count} × ${best.size} TB for ${usd(best.total)}</b>${anyDefault ? 'Includes example prices' : 'Lowest entered cost'} · ${best.capacity} TB usable · ${usd(best.costPerTB)} per usable TB · ${bays - best.count} free ${bays - best.count === 1 ? 'bay' : 'bays'}`
}

document.querySelector('form').addEventListener('submit', e => e.preventDefault())
document.addEventListener('input', e => { e.target.dataset.edited = 'yes'; update() })
by('reset').onclick = () => {
 for (const s of sizes) { by('p' + s).value = prices[s]; delete by('p' + s).dataset.edited }
 update()
}
update()

fetch('/links.json').then(r => r.json()).then(links => {
 if (Object.keys(links).length) by('notice').textContent = 'We may earn a commission when you buy through eBay links on this page. Commissions do not affect rankings.'
 for (const s of sizes) if (links[s]) by('r' + s).querySelector('a').href = links[s]
}).catch(() => {})
