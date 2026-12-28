(() => {
  const controls = document.querySelector('.landmark-controls')
  const view = document.querySelector('.landmark-view')
  const buttons = controls.querySelectorAll('button')
  const captions = document.querySelectorAll('.arrival-guide span')
  let current = 0
  function show(index) {
    current = (index + buttons.length) % buttons.length
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === current)
      view.children[i].hidden = captions[i].hidden = i !== current
    })
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => show(index))
  })
  controls.hidden = false

  let start
  view.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType === 'touch') start = event
  })
  view.addEventListener('pointercancel', () => { start = null })
  view.addEventListener('pointerup', event => {
    if (!start || start.pointerId !== event.pointerId) return
    const dx = event.clientX - start.clientX
    const dy = event.clientY - start.clientY
    start = null
    if (Math.abs(dx) > Math.max(40, Math.abs(dy))) show(current - Math.sign(dx))
  })
})()
