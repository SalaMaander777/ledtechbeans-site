{
  const demo = document.querySelector('.drl-demo')
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  if (motion.matches) {
    demo.classList.add('is-loading')
    // Запускаем один раз, когда готовы обе фотографии.
    Promise.all([...demo.querySelectorAll('img')].map(image => image.decode()))
      .then(() => {
        if (!motion.matches) return
        demo.classList.add('is-lit')
        motion.addEventListener('change', () => demo.classList.remove('is-lit'), {once:true})
      })
      .catch(() => { /* Оставляем белые ДХО, если кадр поворота не загрузился. */ })
      .finally(() => demo.classList.remove('is-loading'))
  }
}
