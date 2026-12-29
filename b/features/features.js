(() => {
  const feature = document.querySelector('.feature')
  if (!feature) return
  const copy = feature.querySelector('[data-copy]')
  if (copy) {
    const label = copy.textContent
    let reset
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy)
        copy.textContent = 'Координаты скопированы'
      } catch {
        copy.textContent = 'Не удалось скопировать'
      }
      clearTimeout(reset)
      reset = setTimeout(() => { copy.textContent = label }, 2500)
    }
  }

  if (feature.classList.contains('shipping')) {
    const progress = feature.querySelector('progress')
    function updateProgress() {
      progress.value = feature.querySelectorAll(':checked').length
      feature.querySelector('output').textContent = `Готово ${progress.value} из ${progress.max}`
    }
    feature.onchange = updateProgress
    updateProgress()
  }

  if (feature.classList.contains('kit')) {
    const kit = feature.querySelector('select')
    function chooseKit() {
      feature.querySelector('a').hidden = kit.selectedIndex !== 0
      feature.querySelector('button').hidden = kit.selectedIndex !== 1
    }
    kit.onchange = chooseKit
    chooseKit()
  }

  const tour = feature.querySelector('.studio-tour')
  if (tour) {
    const stops = [
      ['studio', 'Вход в студию'],
      ['team', 'Команда LEDTECHBEAMS'],
      ['light', 'Фара на верстаке'],
      ['modules', 'Комплект модулей']
    ]
    let current = 0
    tour.querySelectorAll('button').forEach((button, index) => {
      button.onclick = () => {
        current = (current + (index ? 1 : -1) + stops.length) % stops.length
        const [file, caption] = stops[current]
        const image = tour.querySelector('img')
        image.src = `../assets/${file}.webp`
        image.alt = caption
        tour.querySelector('span').textContent = caption
      }
    })
  }

  const search = feature.querySelector('input[type=search]')
  if (search) {
    const list = feature.querySelector('ul')
    search.oninput = () => {
      const query = search.value.toLowerCase().trim()
      for (const article of list.children) {
        article.hidden = !(article.textContent + ' ' + (article.dataset.tags || '')).toLowerCase().includes(query)
      }
      feature.querySelector('p').hidden = !!list.querySelector('li:not([hidden])')
    }
    search.oninput()
  }

  const message = feature.querySelector('textarea')
  if (message) {
    const telegram = feature.querySelector('.message-link')
    const destination = telegram.href
    let suffix = ''
    function updateLink() {
      telegram.href = destination + '?text=' + encodeURIComponent(message.value)
    }
    feature.onchange = event => {
      if (event.target.type !== 'checkbox') return
      const topics = Array.from(feature.querySelectorAll(':checked'), field => field.value)
      if (suffix) message.value = message.value.replace(suffix, '')
      suffix = topics.length ? '\nМеня интересуют ' + topics.join(', ') + '.' : ''
      message.value += suffix
      updateLink()
    }
    message.oninput = updateLink
    updateLink()
  }
  const damage = document.querySelector('.repair-photos select')
  if (damage) {
    const tips = feature.querySelectorAll('.photo-guide p')
    const showTip = () => tips.forEach((tip, i) => tip.hidden = i !== damage.selectedIndex)
    damage.onchange = showTip
    showTip()
  }

  const photo = feature.querySelector('.magnifier')
  if (photo) {
    const lens = photo.querySelector('div')
    const range = feature.querySelector('input')
    function magnify(x, y) {
      const height = 0.38 * photo.clientWidth / photo.clientHeight
      lens.style.left = x + '%'
      lens.style.top = y + '%'
      // Лупа занимает 38% ширины, фотография увеличена вдвое.
      const offsetX = (2 * x - 19) / (2 - 0.38)
      const offsetY = (2 * y - 50 * height) / (2 - height)
      lens.style.backgroundPosition = `${offsetX}% ${offsetY}%`
    }
    range.oninput = () => magnify(range.valueAsNumber, 47)
    function point(event) {
      const rect = photo.getBoundingClientRect()
      range.value = 100 * (event.clientX - rect.left) / rect.width
      magnify(range.valueAsNumber, 100 * (event.clientY - rect.top) / rect.height)
    }
    photo.onpointerdown = point
    photo.onpointermove = point
  }
})()

// Переносим выбор с эскиза в редактируемый комментарий, сохраняя текст посетителя.
;(() => {
  const field = document.querySelector('.workshop [data-preference]')
  if (!field) return
  const note = document.querySelector('#note')
  let previous = ''
  let changed = false
  field.addEventListener('change', () => { changed = true })
  for (const button of document.querySelectorAll('main [data-quote]')) {
    button.addEventListener('click', () => {
      if (!changed) return
      const selected = field.querySelector(':checked')
      const value = selected.value === 'off' ? '' : field.dataset.preference + selected.closest('label, option').textContent.trim()
      const rest = previous && note.value.startsWith(previous) ? note.value.slice(previous.length).trimStart() : note.value
      const next = [value, rest].filter(Boolean).join('\n')
      if (next.length > note.maxLength) return
      note.value = next
      previous = value
      changed = false
    })
  }
})()
