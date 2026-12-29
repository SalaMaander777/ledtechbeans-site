(async () => {
  const figure = document.querySelector('.module-lab figure')
  const stage = figure.querySelector('.model')
  const controls = figure.querySelector('.parts')
  const buttons = controls.querySelectorAll('button')
  const caption = figure.querySelector('figcaption')
  const historyArticle = document.getElementById('history')
  function showHistory() {
    historyArticle.open = true
    requestAnimationFrame(() => historyArticle.scrollIntoView({behavior:'instant'}))
  }
  figure.querySelector('a[href="#history"]').addEventListener('click', showHistory)
  if (location.hash === '#history') showHistory()

  let model
  try {
    const {build} = await import('../optics.js?v=4')
    model = build(stage, matchMedia('(prefers-reduced-motion: reduce)'))
  } catch {
    // Оставляем иллюстрации при открытии с диска или без WebGL.
    const image = stage.querySelector('img')
    model = {
      choose(index) {
        image.src = index ? 'matrix-open.webp' : 'matrix-closed.webp'
        image.alt = index ? 'Детали модуля MATRIX BI-LED' : 'Модуль MATRIX BI-LED в сборе'
      }
    }
    document.querySelector('.module-intro p').textContent = 'Разрабатываем и собираем модули в Подмосковье. Выберите деталь на схеме, чтобы узнать её назначение.'
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      buttons.forEach(other => other.setAttribute('aria-pressed', other === button))
      caption.textContent = button.dataset.info
      model.choose(index)
    })
  })
  controls.hidden = false
  caption.textContent = buttons[0].dataset.info
})()
