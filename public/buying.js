'use strict'
const lot = document.getElementById('lot')
const fields = document.querySelectorAll('.settings input')
const result = document.getElementById('result')
const breakdown = document.getElementById('breakdown')
const rows = breakdown.querySelector('tbody')
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const money = value => value === null ? '—' : usd.format(value)

function row(values, selected) {
 const tr = rows.insertRow()
 if (selected) tr.className = 'win'
 for (const value of values) tr.insertCell().textContent = value
}

function summary(title, detail) {
 const headline = document.createElement('b')
 headline.textContent = title
 result.replaceChildren(headline, detail)
}

function render() {
 const data = Object.fromEntries(Array.from(fields, field => [field.name, field.valueAsNumber]))
 if (lot) lot.querySelector('[name=failed]').max = String(Number.isInteger(data.count) && data.count > 0 ? data.count : 1000)
 rows.replaceChildren()
 breakdown.hidden = true
 const invalid = Array.from(fields).find(field => !field.validity.valid)
 if (invalid) {
  result.textContent = invalid.labels[0].textContent + ' — ' + invalid.validationMessage
  return
 }
 const { driveLot, miniPC } = window.StackScoutCalc
 const offer = lot ? driveLot(data) : miniPC(data)
 if (!offer) {
  result.textContent = 'Check the quantities and use at most two decimal places for costs.'
  return
 }
 if (lot) {
  const title = offer.maxBid === null ? 'No positive bid breaks even' : 'Maximum break-even bid ' + money(offer.maxBid)
  const margin = offer.limit < 0 ? 'Even a perfect lot costs more.' :
   'At this bid, at least ' + (data.count - offer.limit) + ' must work to break even.'
  const unit = offer.working ? money(offer.perDrive) + ' per working drive · ' + money(offer.perTB) + ' per TB' : 'No usable drives'
  const comparison = offer.savings === 0 ? 'Same cost as singles.' :
   money(Math.abs(offer.savings)) + (offer.savings > 0 ? ' saved vs singles.' : ' more than singles.')
  summary(title, money(offer.total) + ' delivered · ' + offer.capacity + ' TB · ' + unit + '. ' + comparison + ' ' + margin)
  for (const s of offer.scenarios) row([s.losses, s.working, money(s.perDrive), money(s.savings)], s.losses === data.failed)
 } else {
  const title = offer.savings === 0 ? 'Both cost ' + money(offer.built) :
   (offer.savings > 0 ? 'Barebones kit' : 'Complete PC') + ' saves ' + money(Math.abs(offer.savings))
  const budget = offer.budget < 0 ? 'The kit alone exceeds the complete price.' :
   'Break-even parts budget ' + money(offer.budget) + '.'
  summary(title, money(offer.built) + ' assembled vs ' + money(offer.complete) + ' complete. ' + budget)
  row(['Kit', money(data.kit), money(offer.parts), money(offer.built)], offer.savings > 0)
  row(['Complete', money(offer.complete), 'Included', money(offer.complete)], offer.savings < 0)
 }
 breakdown.hidden = false
}

for (const field of fields) field.addEventListener('input', render)
document.getElementById('reset').addEventListener('click', () => {
 for (const field of fields) field.value = field.defaultValue
 render()
})
render()
