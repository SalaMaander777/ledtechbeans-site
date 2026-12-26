(() => {
  const figure = document.querySelector('.paired figure')
  const frame = figure.querySelector('.scan-source')
  const range = figure.querySelector('input')
  figure.querySelector('label').hidden = false
  const sync = () => figure.style.setProperty('--position', range.value)
  range.addEventListener('input', sync)
  sync()
  // Крайние положения центра рамки на фотографии Santa Fe — 28% и 44%.
  function move(event) {
    const box = frame.getBoundingClientRect()
    range.value = ((event.clientX - box.left) / box.width - .28) * 625
    sync()
  }
  frame.querySelector('img').draggable = false
  frame.addEventListener('pointerdown', event => {
    frame.setPointerCapture(event.pointerId)
    move(event)
  })
  frame.addEventListener('pointermove', event => {
    if (frame.hasPointerCapture(event.pointerId)) move(event)
  })
})()
