(() => {
  const filters = document.querySelector('.work-filters')
  const { car, service } = filters.elements
  const empty = document.querySelector('.no-works')
  const url = new URL(location.href)
  const normalize = text => text.toLowerCase().replace(/ё/g, 'е').replace(/[\s-]+/g, '')
  const cards = Array.from(document.querySelectorAll('.portfolio .project'), project => ({
    project,
    names: normalize(project.querySelector('h3').textContent + project.dataset.aliases),
    types: Array.from(project.querySelectorAll('[data-service]'), link => link.dataset.service)
  }))

  function update() {
    const terms = car.value.trim().split(/\s+/).map(normalize)
    const selected = service.selectedOptions[0].dataset.name || ''
    let count = 0
    for (const { project, names, types } of cards) {
      const matches = terms.every(term => names.includes(term))
      project.hidden = !matches || (service.value !== '' && !types.includes(service.value))
      project.dataset.quote = selected
      if (!project.hidden) count++
    }
    empty.hidden = count !== 0
    empty.querySelector('button').dataset.quote = selected
    filters.querySelector('output').textContent = `Найдено: ${count}`
    filters.querySelector('button').disabled = !car.value && !service.value
    document.querySelector('#viewer .arrows').hidden = count < 2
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
