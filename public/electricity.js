const form = document.querySelector('form')
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const usd = value => currency.format(value)

function update () {
 const { watts, hours, rate } = form.elements
 const estimate = window.StackScoutCalc.electricity(watts.valueAsNumber, hours.valueAsNumber, rate.valueAsNumber)
 const result = document.getElementById('result')
 const delta = document.getElementById('delta')
 if (!estimate) {
  result.textContent = 'Enter 0–100,000 watts, 0–24 hours and a rate from $0 to $100 per kWh.'
  delta.textContent = ''
  return
 }
 const headline = document.createElement('b')
 headline.textContent = usd(estimate.monthly) + ' per month'
 result.replaceChildren(headline, usd(estimate.daily) + ' per day · ' + usd(estimate.annual) +
  ' per year · ' + estimate.annualKWh.toLocaleString('en-US') + ' kWh per year')
 const extra = window.StackScoutCalc.electricity(10, hours.valueAsNumber, rate.valueAsNumber)
 delta.textContent = 'At your rate and schedule, an extra 10 W adds ' + usd(extra.annual) + ' per year.'
}

form.addEventListener('submit', event => event.preventDefault())
form.addEventListener('input', update)
update()
