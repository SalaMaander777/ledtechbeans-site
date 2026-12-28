(() => {
  const frame = document.querySelector('.test-frame')
  const slider = frame.querySelector('input')
  const [warm, cool] = frame.querySelectorAll('.test-colours span')
  function compare() {
    const value = slider.valueAsNumber
    frame.style.setProperty('--cut', value + '%')
    slider.setAttribute('aria-valuetext', `4000 К — ${value}%, 5500 К — ${100 - value}%`)
    warm.classList.toggle('muted', value < 37)
    cool.classList.toggle('muted', value > 63)
  }
  slider.addEventListener('input', compare)
  compare()

  const journal = document.querySelector('.editions')
  const tools = journal.querySelector('.edition-tools')
  const search = tools.querySelector('input')
  const buttons = tools.querySelectorAll('button')
  const all = journal.querySelector('.reading-list')
  const cards = [...all.children]
  const empty = journal.querySelector('[role=status]')
  const groups = new Map()

  for (const card of cards) {
    const topic = card.dataset.topic
    if (!groups.has(topic)) {
      const heading = document.createElement('h3')
      heading.textContent = topic
      const list = all.cloneNode(false)
      all.before(heading, list)
      groups.set(topic, { heading, list })
    }
    groups.get(topic).list.append(card)
  }
  all.remove()
  tools.hidden = false

  function normalise(text) {
    return text.toLowerCase().trim().replaceAll('ё', 'е').replaceAll('š', 's')
  }
  function filter() {
    const query = normalise(search.value)
    for (const button of buttons) {
      button.setAttribute('aria-pressed', query === normalise(button.dataset.query))
    }
    for (const card of cards) {
      const text = normalise([card.textContent, card.dataset.tags, card.dataset.topic].join(' '))
      card.hidden = !text.includes(query)
    }
    for (const { heading, list } of groups.values()) {
      heading.hidden = list.hidden = !list.querySelector('li:not([hidden])')
    }
    empty.hidden = cards.some(card => !card.hidden)
  }
  function update() {
    const url = new URL(location.href)
    if (search.value.trim()) url.searchParams.set('q', search.value.trim())
    else url.searchParams.delete('q')
    history.replaceState(history.state, '', url)
    filter()
  }
  function restore() {
    search.value = new URLSearchParams(location.search).get('q') || ''
    filter()
  }
  search.addEventListener('input', update)
  for (const button of buttons) {
    button.addEventListener('click', () => {
      search.value = button.dataset.query
      update()
    })
  }
  window.addEventListener('pageshow', restore)
  restore()
})()
