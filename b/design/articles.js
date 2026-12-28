(() => {
  const root = document.querySelector('.reading')
  const keywords = root.querySelector('.keywords')
  const search = root.querySelector('input[type=search]')
  const rows = [...root.querySelectorAll('.reading-list li')]
  const cover = root.querySelector('.cover')
  function display(row) {
    const index = String(rows.indexOf(row))
    if (cover.dataset.photo === index) return
    cover.dataset.photo = index
    const image = cover.querySelector('img')
    if (row) image.src = row.dataset.cover
    cover.classList.remove('changed')
    requestAnimationFrame(() => requestAnimationFrame(() => cover.classList.add('changed')))
  }
  function refresh() {
    const query = search.value.trim().toLowerCase()
    keywords.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', query === button.dataset.query.toLowerCase())
    })
    display(rows.find(row => !row.hidden))
  }
  keywords.hidden = false
  keywords.onclick = event => {
    const button = event.target.closest('button')
    if (!button) return
    search.value = button.dataset.query
    search.dispatchEvent(new Event('input'))
  }
  search.addEventListener('input', refresh)
  rows.forEach(row => {
    row.addEventListener('pointerenter', () => display(row))
    row.addEventListener('focusin', () => display(row))
  })
  refresh()
})()
