(() => {
  const filters = document.querySelector('.work-filters')
  const { car, service } = filters.elements
  const empty = document.querySelector('.no-works')
  const url = new URL(location.href)
  const normalize = text => text.toLowerCase().replace(/ё/g, 'е').replace(/[\s-]+/g, '')
  const cards = Array.from(document.querySelectorAll('.portfolio .project, .archive-work'), project => ({
    project,
    names: normalize(project.querySelector('h3').textContent + project.dataset.aliases + project.querySelector('p').textContent),
    types: Array.from(project.querySelectorAll('[data-service]'), link => link.dataset.service)
  }))

  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < 0.55) continue
      entry.target.classList.add('illuminated')
      entrance.unobserve(entry.target)
    }
  }, { threshold: 0.55 })
  for (const { project } of cards) {
    const photo = project.querySelector('.project-photo')
    if (!photo) continue
    entrance.observe(photo)
    const toggle = document.createElement('button')
    toggle.className = 'beam-toggle'
    toggle.textContent = photo.dataset.caption
    photo.after(toggle)
    const originalLabel = photo.getAttribute('aria-label')
    const images = Array.from(photo.querySelectorAll('figure'), (figure, index) => {
      const image = new Image()
      image.alt = ''
      image.className = 'beam-image'
      figure.querySelector('figcaption').before(image)
      return image
    })
    toggle.onclick = async () => {
      if (!images[0].src) {
        toggle.disabled = true
        toggle.textContent = 'Загружаем снимки…'
        images[0].src = photo.dataset.detail + '-before.jpg'
        images[1].src = photo.dataset.detail + '-after.jpg'
        try {
          await Promise.all(images.map(image => image.decode()))
        } catch {
          images.forEach(image => image.removeAttribute('src'))
          toggle.textContent = 'Загрузить ещё раз'
          return
        } finally {
          toggle.disabled = false
        }
      }
      const detail = project.classList.toggle('show-detail')
      toggle.textContent = detail ? 'К исходной паре' : photo.dataset.caption
      photo.setAttribute('aria-label', detail ? photo.dataset.caption + ' — до и после' : originalLabel)
    }
  }

  function update() {
    const terms = car.value.trim().split(/\s+/).map(normalize)
    const selected = service.selectedOptions[0].dataset.name || ''
    let count = 0
    let comparisons = 0
    for (const { project, names, types } of cards) {
      const matches = terms.every(term => names.includes(term))
      project.hidden = !matches || (service.value !== '' && !types.includes(service.value))
      project.dataset.quote = selected
      if (!project.hidden) {
        count++
        if (project.classList.contains("project")) comparisons++
      }
    }
    document.querySelector('#archive').hidden = comparisons === count
    document.querySelector('a[href="#archive"]').hidden = comparisons === count
    empty.hidden = count !== 0
    empty.querySelector('button').dataset.quote = selected
    filters.querySelector('output').textContent = `Найдено: ${count}`
    filters.querySelector('button').disabled = !car.value && !service.value
    document.querySelector('#viewer .arrows').hidden = comparisons < 2
    for (const field of [car, service]) {
      if (field.value) url.searchParams.set(field.name, field.value)
      else url.searchParams.delete(field.name)
    }
    if (location.href !== url.href) history.replaceState(null, '', url)
  }

  car.value = url.searchParams.get('car') || ''
  service.value = url.searchParams.get('service') || ''
  if (service.selectedIndex < 0) service.selectedIndex = 0
  filters.hidden = false
  filters.oninput = update
  filters.onsubmit = event => event.preventDefault()
  filters.onreset = () => requestAnimationFrame(update)
  window.addEventListener('pageshow', update)
  update()
})()
