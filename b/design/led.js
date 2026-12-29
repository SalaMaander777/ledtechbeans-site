{
  const demo = document.querySelector('.drl-demo')
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  if (motion.matches) {
    demo.classList.add('is-loading')
    // Запускаем один раз, после загрузки общего кадра Audi.
    demo.querySelector('img').decode()
      .then(() => {
        if (!motion.matches) return
        demo.classList.add('is-lit')
        motion.addEventListener('change', () => demo.classList.remove('is-lit'), {once:true})
      })
      .catch(() => { /* Оставляем описание услуги. */ })
      .finally(() => demo.classList.remove('is-loading'))
  }
}
