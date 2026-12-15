const by = id => document.getElementById(id)
const fields = ['billions', 'layers', 'heads', 'dimension']
const presets = {
  7: [7.61, 28, 4, 128],
  14: [14.7, 48, 8, 128],
  32: [32.5, 64, 8, 128]
}
const controls = document.querySelectorAll('.settings input, .settings select')
const gib = x => x < 0.01 && x > 0 ? '<0.01 GiB' : x.toFixed(2) + ' GiB'

function update() {
 const values = {}
 for (const control of controls) {
  values[control.id] = control.type === 'number' ? control.valueAsNumber : Number(control.value)
 }
 const estimate = window.StackScoutCalc.inferenceMemory(values)
 by('breakdown').hidden = !estimate
 if (!estimate) {
  const invalid = [...controls].find(input => !input.validity.valid)
  by('result').textContent = invalid
   ? invalid.parentElement.firstChild.textContent + ' · ' + invalid.validationMessage
   : 'Check model and context values.'
  return
 }
 const { weights, cache, reserve, total, minimum } = estimate
 const headline = document.createElement('b')
 headline.textContent = gib(total) + ' estimated VRAM'
 by('result').replaceChildren(headline, 'Rounded up for comparison · ' + minimum.toLocaleString('en-US') + ' GB')
 const parts = [weights, cache, reserve]
 document.querySelectorAll('.meter span').forEach((bar, i) => { bar.style.flexGrow = parts[i] })
 document.querySelectorAll('.legend b').forEach((label, i) => { label.textContent = gib(parts[i]) })
 by('compare').hidden = minimum > 1024
 by('compare').href = '/gpu-value-calculator#min=' + minimum
 by('compare').textContent = 'Compare GPUs with ' + minimum + ' GB or more →'
}

function applyPreset() {
 const model = presets[by('model').value]
 if (model) fields.forEach((key, i) => { by(key).value = model[i] })
 else by('advanced').open = true
}

for (const control of controls) {
 control.addEventListener('input', () => {
  if (control.id === 'model') applyPreset()
  if (fields.includes(control.id)) by('model').value = 'custom'
  if (control.id === 'bits') by('precision').value = 'custom'
  if (control.id === 'precision') {
   if (control.value === 'custom') by('advanced').open = true
   else by('bits').value = control.value
  }
  update()
 })
}

function reset() {
 for (const input of controls) {
  if (input.type === 'number') input.value = input.defaultValue
  else input.selectedIndex = Math.max(0, [...input.options].findIndex(o => o.defaultSelected))
 }
 applyPreset()
 by('bits').value = by('precision').value
 by('advanced').open = false
 update()
}
by('reset').onclick = reset
reset()
