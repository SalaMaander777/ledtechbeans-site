(() => {
  const list = document.querySelector('#surfaces')
  const controls = document.querySelector('.prep-controls')
  const [prev, next] = controls.querySelectorAll('button')
  const status = controls.querySelector('span')
  const cards = [...list.children]
  let current = -1
  function update() {
    const step = cards[1].offsetLeft - cards[0].offsetLeft
    const index = Math.max(0, Math.min(cards.length - 1, Math.round(list.scrollLeft / step)))
    if (index === current) return
    current = index
    prev.disabled = index === 0
    next.disabled = index === cards.length - 1
    status.textContent = (index + 1) + ' из ' + cards.length
  }
  function show(index) {
    list.scrollTo({left: cards[index].offsetLeft - cards[0].offsetLeft})
  }
  prev.onclick = () => show(current - 1)
  next.onclick = () => show(current + 1)
  list.addEventListener('scroll', update)
  new ResizeObserver(update).observe(list)
  controls.hidden = false
  update()
})()
