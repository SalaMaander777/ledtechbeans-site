(() => {
  const simulator = document.querySelector('.simulator')
  const traffic = simulator.querySelector('.traffic')
  const shade = simulator.querySelector('.beam-shadow')
  const modes = simulator.querySelectorAll('.traffic-mode button')
  const play = simulator.querySelector('.play-drive')
  const position = simulator.querySelector('input')
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let following = false
  let frame = null

  function draw(progress) {
    // Координаты центров машин в процентах схемы 1,85:1. Фары находятся на x = 23%.
    const center = following ? 52 + 37 * progress : 90 - 39 * progress
    const angle = following ? 0 : Math.atan2(-32, (center - 23) * 1.85)
    traffic.style.transform = `translateX(${center - 8}%)`
    shade.style.transform = `translateY(-50%) rotate(${angle}rad)`
    const percent = Math.round(progress * 100)
    if (position.valueAsNumber !== percent) position.value = percent
  }

  function stop() {
    cancelAnimationFrame(frame)
    frame = null
    play.textContent = Number(position.value) === 100 ? 'Повторить' : 'Продолжить'
  }

  function drive(from = 0) {
    stop()
    if (reduceMotion.matches) {
      draw(0.5)
      return
    }
    const start = performance.now() - from * 4600
    play.textContent = 'Пауза'
    function tick(now) {
      const progress = Math.max(0, Math.min(1, (now - start) / 4600))
      draw(progress)
      if (progress < 1) frame = requestAnimationFrame(tick)
      else stop()
    }
    frame = requestAnimationFrame(tick)
  }

  modes.forEach((button, index) => {
    button.onclick = () => {
      following = index === 1
      simulator.classList.toggle('following', following)
      modes.forEach(mode => mode.setAttribute('aria-pressed', String(mode === button)))
      drive()
    }
  })
  position.oninput = () => {
    stop()
    draw(position.valueAsNumber / 100)
  }
  play.onclick = () => {
    if (frame !== null) stop()
    else drive(position.valueAsNumber === 100 ? 0 : position.valueAsNumber / 100)
  }
  function applyPreference() {
    stop()
    play.hidden = reduceMotion.matches
    draw(0.5)
  }
  reduceMotion.addEventListener('change', applyPreference)
  simulator.querySelector('.simulation-controls').hidden = false
  applyPreference()
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= 0.4) {
      drive()
      observer.disconnect()
    }
  }, { threshold: 0.4 })
  observer.observe(simulator)
})()
