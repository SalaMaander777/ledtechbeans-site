(async () => {
  const figure = document.querySelector('.module-lab figure')
  const stage = figure.querySelector('.model')
  const historyArticle = document.getElementById('history')
  function showHistory() {
    historyArticle.open = true
    requestAnimationFrame(() => historyArticle.scrollIntoView({behavior:'instant'}))
  }
  figure.querySelector('a[href="#history"]').addEventListener('click', showHistory)
  if (location.hash === '#history') showHistory()

  stage.classList.add('optics-loading')
  try {
    const {build} = await import('../optics.js?v=5')
    build(stage, matchMedia('(prefers-reduced-motion: reduce)'))
  } catch {
    // При открытии с диска или без WebGL остаётся подписанная схема из HTML.
  } finally {
    stage.classList.remove('optics-loading')
  }
})()
