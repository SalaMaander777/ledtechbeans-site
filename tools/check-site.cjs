// Проверка локальной сборки. Запустить HTTP-сервер по инструкции в README.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const base = 'http://127.0.0.1:8000/b/'

async function review(browser, width) {
  const mobile = width === 390
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 844 : 900 },
    hasTouch: mobile, reducedMotion: 'reduce'
  })
  const errors = []
  const browserRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  page.on('request', request => browserRequests.push(request.url()))
  await page.route('**/*', route => route.request().url().startsWith('http://127.0.0.1:8000/')
    ? route.continue() : route.abort())
  const find = selector => page.locator(selector)
  const press = locator => mobile ? locator.tap() : locator.click()
  const visit = path => page.goto(base + path)
  const documents = fs.readdirSync('b').filter(file =>
    file.endsWith('.html') && fs.readFileSync('b/' + file, 'utf8').includes('<main'))
  for (const file of documents) {
    await visit(file)
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await find('h1').count(), 1, file)
    assert.equal(await find('#menu a').count(), 10, file)
    assert.equal(await find('meta[name=robots]').getAttribute('content'), 'noindex,nofollow', file)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), file)
    assert.equal(await find('.again,.replay,[aria-label*="Повторить"]').count(), 0, file)
  }
  await visit('index.html')
  const services = find('.service-entry h3 a')
  assert.equal(await services.count(), 8)
  for (let i = 0; i < 8; i++) {
    const link = services.nth(i)
    const url = await link.getAttribute('href')
    await press(link)
    await page.waitForURL(base + url)
    await page.goBack()
  }
  for (const file of ['zamena-linz.html', 'works.html']) {
    await visit(file)
    for (const photo of await find('.project-photo').all()) {
      await press(photo)
      const title = await find('#project-title').innerText()
      const slider = find('#viewer input')
      await slider.press('ArrowRight')
      assert.equal(await slider.inputValue(), '51')
      assert.equal(await find('#project-title').innerText(), title)
      assert.match(await find('#viewer figure + figure img').evaluate(el => getComputedStyle(el).clipPath), /51%/)
      await page.keyboard.press('Escape')
    }
  }
  await visit('shop.html')
  const buttons = find('.kit-grid [data-add-kit]')
  await press(buttons.first())
  await press(buttons.last())
  assert.equal(await find('#cart').isVisible(), false)
  await press(find('#added [aria-controls]'))
  await find('#cart[open]').waitFor()
  await page.keyboard.press('Escape')
  await find('#cart').waitFor({state:'hidden'})
  await page.reload()
  assert.equal(await find('[data-cart-count]').innerText(), '2')
  const prices = await find('.kit-link').evaluateAll(links => links.map(link => Number(link.dataset.amount)))
  await visit('contacts.html')
  await press(find('[data-quote]').first())
  await find('#auto').fill('BMW X5, 2020')
  await press(find('#quote form button'))
  await find('#draft').waitFor()
  await page.goBack()
  assert.equal(await find('#auto').inputValue(), 'BMW X5, 2020')
  await press(find('#quote .close'))
  await find('#quote').waitFor({state:'hidden'})
  await press(find('.cart-link'))
  await find('#cart[open]').waitFor()
  assert.equal(page.url(), base + 'contacts.html')
  assert.equal(Number((await find('#cart-total').innerText()).replace(/\D/g, '')), prices[0] + prices[3])
  await press(find('#cart-checkout'))
  await press(find('#preorder button'))
  assert.equal(await find('#preorder [aria-invalid=true]').count(), 4)
  await find('#cart-name').fill('Проверка Формы')
  await press(find('#cart .drawer-back'))
  await press(find('#cart-checkout'))
  assert.equal(await find('#cart-name').inputValue(), 'Проверка Формы')
  await find('#cart-email').fill('test@example.org')
  await find('#cart-phone').fill('00000000000')
  await find('#cart-agree').check()
  browserRequests.length = 0
  await find('#preorder button').press('Enter')
  await find('#cart-result').waitFor()
  assert.match(await find('#cart-result').innerText(), /не отправлен/)
  await page.waitForTimeout(300)
  assert.deepEqual(browserRequests, [])
  if (mobile) {
    await page.emulateMedia({reducedMotion:'no-preference'})
    await visit('index.html')
    await page.evaluate(() => scrollTo({top:400,behavior:'instant'}))
    await page.waitForFunction(() => document.querySelector('.title').style.opacity === '0')
    await page.touchscreen.tap(100, 780)
    await page.touchscreen.tap(300, 780)
    assert.equal(page.url(), base + 'index.html')
    assert.equal(await find('dialog[open]').count(), 0)
    await page.evaluate(() => scrollTo({top:1182,behavior:'instant'}))
    await find('.model.optics-open canvas').waitFor()
    await page.evaluate(() => scrollTo({top:0,behavior:'instant'}))
    await page.waitForFunction(() => !document.querySelector('.title').inert)

    await visit('services.html')
    await page.evaluate(() => scrollTo({top:50,behavior:'instant'}))
    await find('.quote-slot:not(.docked) .lamp-quote').waitFor()
    await page.touchscreen.tap(180, 820)
    await page.waitForURL(base + 'ystanovka-linz.html')

    await visit('pokraska.html')
    await page.evaluate(() => document.fonts.ready)
    await find('.paint-drawing.waiting-for-paint').waitFor()
    await find('.paint-drawing').evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}))
    await find('.paint-drawing:not(.waiting-for-paint)').waitFor()

    await page.setViewportSize({width:844,height:390})
    for (const [file,selector] of [['matrix.html','.module-lab .model'],['ystanovka-linz.html','.fitment figure']]) {
      await visit(file)
      await page.evaluate(() => document.fonts.ready)
      const box = await find(selector).boundingBox()
      assert(box.y >= (await find('header').boundingBox()).height && box.y + box.height <= 390, file)
    }
  }
  assert.deepEqual(errors, [])
  console.log(width, documents.length, 'страниц, переходы, сравнения и предзаказ проверены')
  await page.close()
}

async function main() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH})
  try {
    for (const width of [390, 1440]) await review(browser, width)
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
