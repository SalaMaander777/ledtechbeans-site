// Локальный сервер на порту 8000. Каждый запуск открывает новый процесс.
const {chromium, webkit} = require('playwright')
const assert = require('node:assert/strict')

async function measure(mode) {
  const safari = mode === 'webkit'
  assert(['metal','swiftshader','webkit','default'].includes(mode))
  const browser = await (safari ? webkit : chromium).launch({
    executablePath: safari ? process.env.WEBKIT_PATH : process.env.CHROMIUM_PATH,
    args: safari || mode === 'default' ? [] : ['--enable-gpu', '--use-angle=' + mode]
  })
  try {
    const page = await browser.newPage({
      viewport:{width:390,height:844}, deviceScaleFactor:3, isMobile:true, hasTouch:true
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    // Проверяем именно команды рендереру, включая промежуточное положение.
    await page.addInitScript(() => {
      const post = Worker.prototype.postMessage
      Worker.prototype.postMessage = function(message, ...rest) {
        if (message?.frame?.progress !== undefined) window.lastSpread = message.frame.progress
        return post.call(this, message, ...rest)
      }
    })
    await page.goto('http://127.0.0.1:8000/b/')
    const results = await page.evaluate(async () => {
      const model = document.querySelector('.model')
      async function sample(count, move) {
        let previous = performance.now(), max = 0, slow = 0, ready, open
        for (let i = 0; i < count; i++) {
          await new Promise(requestAnimationFrame)
          const now = performance.now()
          const delta = now - previous
          previous = now
          max = Math.max(max, delta)
          if (delta > 34) slow++
          if (model.classList.contains('optics-ready')) ready ??= i
          if (model.classList.contains('optics-open')) open ??= i
          move(i)
        }
        return {maxMs: Math.round(max), slow, ready, open}
      }
      const start = performance.now()
      let t = start, intro = 0
      while (t - start < 2000) {
        await new Promise(requestAnimationFrame)
        const now = performance.now()
        intro = Math.max(intro, now - t)
        t = now
      }
      const jump = top => scrollTo({top, behavior:'instant'})
      const approach = await sample(157, i => { if (i < 65) jump((i+1)*19) })
      const stops = []
      const reverse = await sample(150, i => {
        if (i === 0 || i === 100) jump(0)
        if (i === 49 || i === 99 || i === 149) stops.push(window.lastSpread)
        if (i === 50) jump(1235)
      })
      jump(885)
      await sample(45, () => {})
      const middle = window.lastSpread
      jump(0)
      await sample(45, () => {})
      // Запрашиваем контекст только после замера, чтобы не прогреть WebGL.
      const gl = document.createElement('canvas').getContext('webgl2')
      const info = gl?.getExtension('WEBGL_debug_renderer_info')
      const gpu = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
      return {gpu, stops, middle, introMs:Math.round(intro), approach, reverse, y:scrollY}
    })
    console.log(mode, results)
    assert.deepEqual(results.stops, [0,1,0])
    assert.ok(results.middle > .4 && results.middle < .5)
    assert.equal(results.y, 0)
    assert.equal(typeof results.approach.open, 'number')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

async function main() {
  const modes = process.argv.slice(2)
  for (const mode of modes.length ? modes : ['default']) await measure(mode)
}
main().catch(error => { console.error(error); process.exitCode = 1 })
