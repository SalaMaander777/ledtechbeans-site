const drawing = document.querySelector('.paint-drawing')
const slider = drawing.querySelector('input')
function updateDrawing() {
  drawing.style.setProperty('--split', slider.value + '%')
  slider.setAttribute('aria-valuetext', 'Эскиз ' + slider.value + '%, окрашенная маска ' + (100 - slider.value) + '%')
}
slider.addEventListener('input', updateDrawing)
updateDrawing()
slider.parentElement.hidden = false
