const by = id => document.getElementById(id)
const cards = by('cards')
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const usd = n => money.format(n)

function addCard(name = '', memory = '', price = '') {
 const row = by('card').content.firstElementChild.cloneNode(true)
 const inputs = row.querySelectorAll('input')
 inputs[0].value = name
 inputs[1].value = memory
 inputs[2].value = price
 row.querySelector('button').onclick = () => {
  row.remove()
  update()
  by('add').focus()
 }
 cards.append(row)
 return inputs[0]
}

function update() {
 const rows = Array.from(cards.children)
 const offers = rows.map((row, index) => {
  const [name, memory, price] = row.querySelectorAll('input')
  const label = name.value.trim() || 'GPU ' + (index + 1)
  for (const input of [name, memory, price]) {
   const labelText = input === name ? 'GPU name' : input.parentElement.firstChild.textContent
   input.setAttribute('aria-label', labelText + ' for offer ' + (index + 1))
  }
  const remove = row.querySelector('button')
  remove.disabled = rows.length === 1
  remove.setAttribute('aria-label', 'Remove offer ' + (index + 1))
  return { label, memory: memory.valueAsNumber, price: price.valueAsNumber }
 })
 by('add').disabled = rows.length >= 10
 const comparison = window.StackScoutCalc.compareGPUs(offers, by('minimum').valueAsNumber)
 rows.forEach((row, i) => {
  const card = comparison?.rows[i]
  row.classList.toggle('win', comparison?.value?.index === i)
  row.querySelector('.score').textContent = !comparison ? '—'
   : !card ? 'Check price and VRAM'
   : !card.fits ? 'Below minimum'
   : usd(card.unit) + '/GB' + (comparison.value === card ? ' · Best value' : '')
 })
 const result = by('result')
 if (!comparison || !comparison.value) {
  result.textContent = !comparison ? 'Enter a whole number from 0 to 1,024 GB.'
   : 'No complete offer meets this target. Check prices and memory or add another GPU.'
  return
 }
 const { value, cheapest } = comparison
 const headline = document.createElement('b')
 headline.textContent = 'Best price per GB · ' + offers[value.index].label + ' at ' + usd(value.unit) + '/GB'
 const summary = 'Lowest purchase price · ' + offers[cheapest.index].label + ' at ' + usd(cheapest.price)
 result.replaceChildren(headline, summary)
}

function reset() {
 cards.replaceChildren()
 addCard('Card A', 12, 300)
 addCard('Card B', 16, 400)
 addCard('Card C', 24, 480)
 const target = new URLSearchParams(location.hash.slice(1)).get('min')
 by('minimum').value = /^\d{1,4}$/.test(target) && Number(target) <= 1024 ? target : 12
 update()
}

by('add').onclick = () => {
 const input = addCard()
 update()
 input.focus()
}
by('reset').onclick = reset
cards.addEventListener('input', update)
by('minimum').addEventListener('input', update)
reset()
