const glassOutline = new Path2D('M18 131 Q13 97 54 82 Q151 46 277 74 L826 172 Q915 184 979 188 Q998 189 972 212 Q840 335 766 351 Q542 404 175 374 Q97 368 75 330 Q26 254 18 131Z')
const lamp = document.querySelector('.defog-lamp')
const photo = lamp.querySelector('img')
const motion = matchMedia('(prefers-reduced-motion: no-preference)')

function clearGlass() {
  if (!motion.matches || !photo.naturalWidth) return
  const canvas = lamp.querySelector('canvas')
  const scale = lamp.clientWidth < 500 ? 1 : 1.5
  canvas.width = 1000 * scale
  canvas.height = 500 * scale
  const ctx = canvas.getContext('2d')
  // Paint the mist and beads once. Only the soft clearing mask changes.
  const fog = canvas.cloneNode()
  const layer = fog.getContext('2d')
  layer.scale(scale, scale)
  layer.clip(glassOutline)
  layer.filter = 'blur(10px)'
  layer.drawImage(photo, 0, 0, 1000, 500)
  layer.filter = 'none'
  const mist = layer.createLinearGradient(0, 50, 0, 380)
  mist.addColorStop(0, '#c7dfefa8')
  mist.addColorStop(1, '#7799b780')
  layer.fillStyle = mist
  layer.fillRect(0, 0, 1000, 500)

  const bead = document.createElement('canvas')
  bead.width = bead.height = 48
  const drop = bead.getContext('2d')
  const tint = drop.createRadialGradient(24, 34, 1, 24, 25, 20)
  tint.addColorStop(0, '#f2fcffed')
  tint.addColorStop(.6, '#85b4dd66')
  tint.addColorStop(1, '#0c2139bb')
  drop.fillStyle = tint
  drop.beginPath()
  drop.arc(24, 24, 20, 0, 2 * Math.PI)
  drop.fill()
  drop.fillStyle = 'white'
  drop.beginPath()
  drop.ellipse(17, 13, 5, 2.5, -.5, 0, 2 * Math.PI)
  drop.fill()
  for (let i = 0; i < 3900; i++) {
    const size = 1 + 14 * Math.random() ** 6
    layer.globalAlpha = .32 + .66 * Math.random()
    layer.drawImage(bead, Math.random()*980, 50 + Math.random()*330, size, size*(1 + Math.random()*.45))
  }

  lamp.classList.add('defog-active')
  ctx.scale(scale, scale)
  const start = performance.now()
  function reveal(now) {
    const progress = Math.max(0, (now - start - 600) / 2400)
    if (progress >= 1 || !motion.matches) {
      canvas.remove()
      return
    }
    ctx.globalCompositeOperation = 'copy'
    ctx.drawImage(fog, 0, 0, 1000, 500)
    if (progress > 0) {
      const radius = progress * 960
      const fade = ctx.createRadialGradient(325, 220, Math.max(0, radius - 270), 325, 220, radius)
      fade.addColorStop(0, 'black')
      fade.addColorStop(1, 'transparent')
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = fade
      ctx.fillRect(0, 0, 1000, 500)
    }
    requestAnimationFrame(reveal)
  }
  reveal(start)
}
if (photo.complete) clearGlass()
else photo.addEventListener('load', clearGlass, {once:true})
