(() => {
  const study = document.querySelector('.study')
  const topics = [...study.querySelectorAll('input[type=checkbox]')]
  const photos = study.querySelectorAll('.bench img')
  const example = study.querySelector('.bench strong')
  const add = study.querySelector('.bench button')
  const message = study.querySelector('textarea')
  const questions = [
    example.textContent,
    'Как понять, можно ли восстановить повреждённое крепление фары?',
    'Как сохранить штатное управление дальним светом при замене линз?'
  ]
  function update() {
    const added = message.value.includes(example.textContent)
    const full = message.value.length + example.textContent.length + 1 > message.maxLength
    add.disabled = added || full
    add.textContent = added ? 'Вопрос добавлен ✓' : full ? 'Сократите текст сообщения' : 'Добавить к вопросу ＋'
  }
  function show(index) {
    photos.forEach((photo, i) => photo.hidden = i !== index)
    example.textContent = questions[index]
    update()
  }
  add.hidden = false
  add.onclick = () => {
    message.value = [message.value.trimEnd(), example.textContent].filter(Boolean).join('\n')
    message.dispatchEvent(new Event('input'))
  }
  // Сохраняем собственный текст и примеры, заменяя только неизменённую строку тем.
  let previous = ''
  study.onchange = event => {
    if (!topics.includes(event.target)) return
    const selected = topics.filter(topic => topic.checked)
    const active = event.target.checked ? event.target : selected[0] || topics[0]
    const lines = message.value.split('\n')
    const index = previous ? lines.indexOf(previous) : -1
    const line = selected.length
      ? (selected.length === 1 ? 'Меня интересует ' : 'Меня интересуют ') + selected.map(topic => topic.value).join(', ') + '.'
      : ''
    if (index >= 0) lines.splice(index, 1, ...(line ? [line] : []))
    else if (line) lines.push(line)
    const next = lines.join('\n').trimStart()
    if (next.length > message.maxLength) {
      event.target.checked = !event.target.checked
      add.textContent = 'Сократите текст сообщения'
      return
    }
    previous = line
    message.value = next
    message.dispatchEvent(new Event('input'))
    show(topics.indexOf(active))
  }
  message.addEventListener('input', update)
  show(Math.max(0, topics.findIndex(topic => topic.checked)))
})()
