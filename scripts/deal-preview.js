// Standalone demo for inspecting the scoring rules. Never render production listings here.
function preview(report) {
 if (report.source !== 'synthetic') throw Error('Preview is restricted to the offline demo')
 const money = n => '$' + (n / 100).toFixed(2)
 const sections = ['hdd', 'gpu'].map(category => {
  const offers = report.listings.filter(row => row.category === category)
  const rows = offers.map(row => `<tr>
  <th scope="row">${row.model} <small>${row.size} ${row.unit}</small></th>
  <td>${row.condition}</td><td>${money(row.price)}</td><td>${money(row.shipping)}</td>
  <td><b>${money(row.total)}</b></td><td>${money(row.centsPerUnit)}/${row.unit}</td>
  <td>${row.peerMedianCents == null ? '—' : money(row.peerMedianCents)}</td>
  <td>${row.candidate ? '<strong>' + row.belowMedianPct + '% below</strong>' : row.peerCount < 3 ? 'Too few peers' : '—'}</td>
  </tr>`).join('')
  return `<section><h2>${category === 'hdd' ? 'SATA hard drives' : 'Desktop graphics cards'}</h2>
  <div><table><thead><tr><th>Model</th><th>Condition</th><th>Item</th><th>Shipping</th><th>Subtotal</th><th>Unit cost</th><th>Peer median</th><th>Flag</th></tr></thead>
  <tbody>${rows}</tbody></table></div></section>`
 }).join('')
 const scanned = report.searches.reduce((sum, search) => sum + search.scanned, 0)
 const candidates = report.listings.filter(row => row.candidate).length
 return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>RigBadger · Synthetic deal preview</title>
<style>
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui;color:#14263a;background:#f4f6f8}
header{background:#101f31;color:white;padding:34px 5%}main,article{max-width:1120px;margin:auto}
aside{color:#65e5c5;font-weight:bold;letter-spacing:1px}h1{font-size:clamp(28px,4vw,44px);margin:10px 0;line-height:1.2}
p{max-width:78ch}main{padding:0 14px 24px}section{margin:22px 0;padding:16px;background:white;border:1px solid #dae1e6;border-radius:12px}
h2{margin:0 0 12px;font-size:21px}div{overflow-x:auto}table{width:100%;border-collapse:collapse;white-space:nowrap;font-variant-numeric:tabular-nums}
th,td{padding:9px 10px;text-align:right;border-bottom:1px solid #e8edf0}th:first-child,td:nth-child(2),th:nth-child(2){text-align:left}
thead,small{color:#536477}thead{background:#f4f6f8;font-size:13px}strong{color:#06624f;background:#e4f8f1;border-radius:6px;padding:4px 8px}
</style></head><body><header><article><aside>RIGBADGER / SYNTHETIC DEMO</aside><h1>Hardware price comparison</h1>
<p>All offers are made up to test the ranking rules. There are no live listings or purchase links.</p>
<b>${scanned} samples · ${report.listings.length} distinct offers · ${candidates} flagged</b></article></header>
<main><p>Each category is sorted by cost per unit, including fixed shipping before tax. A flag means the subtotal is at least 10% below the median of three or more other sellers with the same model, capacity and condition.</p>
${sections}<p>One offer per seller per group. A flag is a reason to review a listing. Historical prices, warranty, seller quality and GPU performance are outside this comparison.</p></main></body></html>`
}

module.exports = { preview }
