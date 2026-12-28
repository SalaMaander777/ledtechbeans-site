(() => {
  const links = [...document.querySelectorAll('.journal a[href^="archive/"]')]
  if (!links.length) return
  for (const pair of document.querySelectorAll('.comparison-pair')) {
    if (pair.children.length !== 2) continue
    const slider = document.createElement('input')
    slider.type = 'range'
    slider.setAttribute('aria-label', 'Сравнить два снимка')
    slider.oninput = () => pair.style.setProperty('--cut', slider.value + '%')
    pair.append(slider)
  }
  const modal = document.createElement('dialog')
  if (!modal.showModal) return
  modal.className = 'photo-view'
  modal.setAttribute('aria-label', 'Просмотр фотографий')
  modal.innerHTML = '<button class="dismiss" aria-label="Закрыть">×</button><img alt=""><nav><button aria-label="Предыдущее фото">←</button><output></output><button aria-label="Следующее фото">→</button></nav>'
  document.body.append(modal)
  const picture = modal.querySelector('img')
  const [close, prev, next] = modal.querySelectorAll('button')
  let index = 0
  function display(position) {
    index = (position + links.length) % links.length
    picture.src = links[index].href
    picture.alt = links[index].querySelector('img').alt
    modal.querySelector('output').textContent = (index + 1) + ' / ' + links.length
    if (!modal.open) modal.showModal()
  }
  links.forEach((link, number) => {
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      display(number)
    }
  })
  close.onclick = () => modal.close()
  next.onclick = () => display(index + 1)
  prev.onclick = () => display(index - 1)
  modal.onkeydown = event => {
    if (event.key === 'ArrowRight') next.click()
    if (event.key === 'ArrowLeft') prev.click()
  }
  let touch
  picture.ontouchstart = event => { touch = event.touches.length === 1 ? event.touches[0] : null }
  picture.ontouchend = event => {
    if (!touch || event.touches.length) return
    const dx = event.changedTouches[0].clientX - touch.clientX
    const dy = event.changedTouches[0].clientY - touch.clientY
    if (Math.abs(dx) > Math.max(55, Math.abs(dy))) display(index - Math.sign(dx))
  }
})()
