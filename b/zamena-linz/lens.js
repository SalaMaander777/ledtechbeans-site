const comparison = document.querySelector('.bench-light')
const frame = comparison.querySelector('.screen-light')
const range = frame.querySelector('input')
const positions = comparison.querySelectorAll('[data-position]')
const modes = comparison.querySelectorAll('.modes-light button')

function setPosition(value) {
  range.value = value
  frame.style.setProperty('--cut', range.value + '%')
  frame.classList.toggle('single', value === 0 || value === 100)
  range.setAttribute('aria-valuetext', 'До ' + value + '%, после ' + (100 - value) + '%')
  const margin = 95 / frame.clientWidth * 100
  frame.querySelector('.left-light').hidden = value < margin
  frame.querySelector('.right-light').hidden = value > 100 - margin
  const selected = value === 0 || value === 100 ? value : 50
  for (const button of positions) {
    button.setAttribute('aria-pressed', Number(button.dataset.position) === selected)
  }
}

for (const button of positions) {
  button.onclick = () => setPosition(Number(button.dataset.position))
}
for (const [index, button] of modes.entries()) {
  button.onclick = () => {
    frame.classList.toggle('high-beam', index === 1)
    for (const mode of modes) mode.setAttribute('aria-pressed', mode === button)
  }
}
new ResizeObserver(() => setPosition(range.valueAsNumber)).observe(frame)
range.oninput = () => setPosition(range.valueAsNumber)
setPosition(range.valueAsNumber)
