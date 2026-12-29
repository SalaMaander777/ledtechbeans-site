{
  const scene = document.querySelector('.defog-lamp')
  const film = scene.querySelector('video')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

  function showStill() {
    delete scene.dataset.stage
    film.pause()
    film.remove()
  }

  if (reducedMotion.matches) {
    showStill()
  } else {
    // Если автозапуск запрещён, оставляем кадр с включённой линзой.
    scene.dataset.stage = 'wet'
    film.addEventListener('timeupdate', () => {
      if (!film.isConnected) return
      if (film.currentTime >= 3.65) delete scene.dataset.stage
      else if (film.currentTime >= 1.95) scene.dataset.stage = 'drying'
    })
    film.addEventListener('error', showStill, {once:true})
    reducedMotion.addEventListener('change', showStill, {once:true})
    film.play().catch(showStill)
  }
}
