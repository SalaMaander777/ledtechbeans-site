(() => {
  const root = document.querySelector('.fitment')
  const buttons = [...root.querySelectorAll('.positions button')]
  const replay = root.querySelector('.replay')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const tracks = []
  const length = 4800
  const stops = [0, 1550, 3670, length]
  function animate(selector, frames, start, duration, easing = 'ease-in-out') {
    const track = root.querySelector(selector).animate(frames, {delay:start, duration, easing, fill:'both'})
    track.pause()
    tracks.push(track)
  }
  animate('.mount', [
    {opacity:0,transform:'translate(60%, -28%) scale(1.65) rotate(30deg)'},
    {opacity:1,offset:.4},
    {opacity:1,transform:'none'}
  ], 700, 730)
  animate('.unit', [
    {opacity:0,transform:'translate(142%, -74%) scale(2.05)'},
    {opacity:1,transform:'translate(102%, -52%) scale(1.97)',offset:.27},
    {opacity:1,transform:'translate(90%, -48%) scale(1.9)',offset:.44},
    {opacity:1,transform:'none'}
  ], 1600, 1850)
  // 36 ракурсов модели из b/optics.js в сетке 6 × 6.
  animate('.unit img', Array.from({length:36}, (_, i) => ({
    transform:'translate('+(-100*(i%6)/6)+'%,'+(-100*Math.floor(i/6)/6)+'%)',
    easing:'steps(1,end)'
  })), 2280, 1070,'linear')
  animate('.ignition', [
    {opacity:0,transform:'scale(.56)'},
    {opacity:1,transform:'scale(1.35)',offset:.3},
    {opacity:.92,transform:'scale(1)'}
  ], 3890, 910)
  let timers = []
  function mark(index) {
    buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i===index)))
  }
  function select(index) {
    timers.forEach(clearTimeout)
    timers = []
    for (const track of tracks) {
      track.pause()
      track.currentTime = stops[index]
    }
    mark(index)
  }
  function play() {
    select(0)
    for (const track of tracks) track.play()
    timers = [700,1600,3890].map((time,i) => setTimeout(() => mark(i+1),time))
  }
  let manual = false
  buttons.forEach((button,i) => button.onclick = () => { manual = true; select(i) })
  replay.onclick = () => { manual = true; play() }
  function configure() {
    replay.hidden = reduced.matches
    replay.style.display = reduced.matches ? 'none' : ''
    select(reduced.matches ? 3 : 0)
    if (!reduced.matches) Promise.all([...root.querySelectorAll('img')].map(img => img.decode()))
      .then(() => { if (!manual && !reduced.matches) play() })
      .catch(() => select(3))
  }
  reduced.onchange = () => { manual = false; configure() }
  configure()

  const diagram = document.querySelector('.ray-path')
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio < .35) return
    if (!reduced.matches) diagram.classList.add('tracing')
    observer.disconnect()
  }, {threshold: .35})
  observer.observe(diagram)
})()
