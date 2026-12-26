(() => {
  const visit = document.querySelector('.visit')
  const thumbs = [...visit.querySelectorAll('.visit-thumbs button')]
  const links = visit.querySelectorAll('figcaption a')
  const frame = visit.querySelector('.visit-slider div')
  let current = 0
  function show(index) {
    current = (index + thumbs.length) % thumbs.length
    const image = thumbs[current].querySelector('img').cloneNode()
    frame.replaceChildren(image)
    visit.querySelector('output').textContent = '0' + (current + 1) + ' / 0' + thumbs.length
    thumbs.forEach((thumb, i) => {
      thumb.setAttribute('aria-pressed', i === current)
      links[i].hidden = i !== current
    })
  }
  thumbs.forEach((thumb, i) => thumb.onclick = () => show(i))
  visit.querySelectorAll('.visit-controls button').forEach((button, i) => {
    button.onclick = () => show(current + (i ? 1 : -1))
  })
  visit.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    show(current + (event.key === 'ArrowLeft' ? -1 : 1))
    if (thumbs.includes(event.target)) thumbs[current].focus()
    if (event.target.matches('a')) links[current].focus()
  })
  let origin
  frame.onpointerdown = event => {
    if (!event.isPrimary) return
    origin = event.clientX
    frame.setPointerCapture(event.pointerId)
  }
  frame.onpointerup = event => {
    if (!event.isPrimary || !frame.hasPointerCapture(event.pointerId)) return
    const delta = event.clientX - origin
    if (Math.abs(delta) > 40) show(current + (delta < 0 ? 1 : -1))
  }
  visit.classList.add('visiting')
})()
