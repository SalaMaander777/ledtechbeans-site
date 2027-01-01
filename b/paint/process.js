(() => {
  const palette = document.querySelector('.paint-sample .swatches')
  const drawing = document.querySelector('.paint-drawing')
  const caption = drawing.closest('figure').querySelector('figcaption span')

  function showShade() {
    caption.textContent = palette.querySelector(':checked').closest('label').textContent.trim()
  }
  palette.addEventListener('change', showShade)
  showShade()

  // Без наблюдателя и при уменьшенном движении сразу видна готовая маска.
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  drawing.classList.add('waiting-for-paint')
  whenSceneVisible(drawing, () => drawing.classList.remove('waiting-for-paint'))
})()
