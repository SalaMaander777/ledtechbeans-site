(() => {
  const zoom = document.querySelector('.facade button')
  zoom.hidden = false
  zoom.onclick = () => {
    const enlarged = zoom.getAttribute('aria-pressed') !== 'true'
    zoom.setAttribute('aria-pressed', enlarged)
    zoom.querySelector('span').textContent = enlarged ? 'Фасад' : 'Вход'
  }
})()
