(() => {
  const bench = document.querySelector('.bench')
  const photo = bench.querySelector('figure img')
  const buttons = bench.querySelectorAll('.bench-parts button')
  const descriptions = bench.querySelectorAll('.bench-info p')
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      buttons.forEach(other => other.setAttribute('aria-pressed', other === button))
      descriptions.forEach((text, i) => { text.hidden = i !== index })
      photo.src = button.dataset.image
      photo.alt = button.dataset.alt
    })
  })
})()
