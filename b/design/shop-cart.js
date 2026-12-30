(() => {
  const key = 'ltb-cart-v1'
  const count = document.querySelector('[data-cart-count]')
  const cart = document.getElementById('cart')
  const maxQuantity = 99
  let quantities = {}
  let storageAvailable = true

  // Храним только коды товаров и количество. Цены берём из текущей витрины.
  function readCart() {
    try {
      const data = JSON.parse(localStorage.getItem(key))
      if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
      return Object.fromEntries(Object.entries(data).filter(([sku, quantity]) =>
        /^\d+$/.test(sku) && Number.isInteger(quantity) && quantity > 0 && quantity <= maxQuantity
      ))
    } catch (error) {
      if (!(error instanceof SyntaxError)) storageAvailable = false
      return {}
    }
  }

  function updateCount() {
    const total = Object.values(quantities).reduce((sum, n) => sum + n, 0)
    count.textContent = total
    count.closest('a').setAttribute('aria-label', 'Корзина, количество товаров — ' + total)
  }

  if (!count) return
  function restore() {
    if (storageAvailable) quantities = readCart()
    for (const sku of Object.keys(quantities)) {
      if (!products.has(sku)) delete quantities[sku]
    }
    render()
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) restore()
  })
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restore()
  })
  const products = new Map()
  const form = document.getElementById('preorder')
  const checkout = document.getElementById('cart-checkout')
  const result = document.getElementById('cart-result')
  const status = document.getElementById('cart-status')
  const money = value => value.toLocaleString('ru-RU') + '\u00a0₽'
  const addButtons = document.querySelectorAll('[data-add-kit]')

  const items = document.getElementById('cart-items')
  const notice = document.getElementById('added')
  let noticeTimer

  for (const image of document.getElementById('cart-products').content.querySelectorAll('img')) {
    const sku = image.dataset.sku
    const name = image.alt
    const price = Number(image.dataset.amount)
    const line = document.getElementById('cart-line').content.firstElementChild.cloneNode(true)
    line.querySelector('img').dataset.src = image.getAttribute('src')
    line.querySelector('strong').textContent = name
    line.querySelector('.cart-product span').textContent = 'Цена ' + money(price)
    for (const button of line.querySelectorAll('[data-change]')) {
      const change = Number(button.dataset.change)
      button.setAttribute('aria-label', (change > 0 ? 'Увеличить' : 'Уменьшить') + ' количество — ' + name)
      button.onclick = () => setQuantity(sku, quantities[sku] + change)
    }
    const remove = line.querySelector('.cart-remove')
    remove.setAttribute('aria-label', 'Удалить — ' + name)
    remove.onclick = () => {
      setQuantity(sku, 0)
      const next = cart.querySelector('li:not([hidden]) .cart-remove') || cart.querySelector('#cart-empty a')
      next.focus()
    }
    items.append(line)
    products.set(sku, {name, price, line})
  }

  function setQuantity(sku, quantity) {
    if (quantity) quantities[sku] = quantity
    else delete quantities[sku]
    saveCart()
  }

  function saveCart() {
    try {
      if (storageAvailable) localStorage.setItem(key, JSON.stringify(quantities))
    } catch {
      storageAvailable = false
    }
    render()
  }

  const drawer = setupDrawer(cart, ordering => {
    const complete = !result.hidden
    const showForm = ordering && Object.keys(quantities).length > 0
    items.hidden = checkout.hidden = showForm
    form.hidden = !showForm
    cart.dataset.complete = String(complete)
    for (const image of items.querySelectorAll('li:not([hidden]) img[data-src]')) {
      image.src = image.dataset.src
      delete image.dataset.src
    }
    if (complete) return 'Предзаказ проверен'
    return showForm ? 'Предзаказ' : 'Корзина'
  })

  function hideNotice() {
    clearTimeout(noticeTimer)
    notice.hidden = true
  }

  function openCart(trigger) {
    hideNotice()
    result.hidden = true
    render()
    drawer.open(trigger)
  }

  const link = count.closest('a')
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    openCart(link)
  }
  // В самом магазине возвращаемся к витрине без перезагрузки документа.
  for (const anchor of cart.querySelectorAll('a[href="shop.html#feature"]')) {
    if (anchor.pathname !== location.pathname) continue
    anchor.onclick = event => {
      event.preventDefault()
      cart.addEventListener('close', () => document.getElementById('feature').scrollIntoView(), {once:true})
      drawer.dismiss()
    }
  }
  notice.querySelector('[aria-label]').onclick = hideNotice
  function showNotice(button, name) {
    clearTimeout(noticeTimer)
    notice.querySelector('span').textContent = 'Добавлено · ' + name
    notice.querySelector('[aria-controls]').onclick = () => openCart(button)
    notice.hidden = false
    noticeTimer = setTimeout(() => {
      if (!notice.matches(':focus-within, :hover')) hideNotice()
    }, 7000)
  }

  function render() {
    let total = 0
    for (const [sku, {line, price}] of products) {
      const quantity = quantities[sku] || 0
      line.hidden = !quantity
      line.querySelector('.cart-controls span').textContent = quantity
      line.querySelector('[data-change="-1"]').disabled = quantity <= 1
      line.querySelector('[data-change="1"]').disabled = quantity >= maxQuantity
      line.querySelector('.cart-cost').textContent = money(price * quantity)
      total += price * quantity
    }
    for (const button of addButtons) {
      const sku = button.dataset.addKit
      const quantity = quantities[sku] || 0
      button.hidden = false
      button.disabled = quantity >= maxQuantity
      button.textContent = quantity ? 'В корзине ' + quantity + ' · +1' : 'В корзину'
      button.setAttribute('aria-label', 'Добавить в корзину — ' + products.get(sku).name + '. В корзине ' + quantity)
    }
    document.getElementById('cart-total').textContent = money(total)
    document.getElementById('cart-order').hidden = !total
    document.getElementById('cart-empty').hidden = Boolean(total) || !result.hidden
    if (total) result.hidden = true
    else resetForm()
    if (!storageAvailable) status.textContent = 'Браузер запретил сохранение. Корзина доступна до ухода со страницы.'
    if (!total) hideNotice()
    if (cart.open) drawer.sync()
    updateCount()
  }

  for (const button of addButtons) {
    button.onclick = () => {
      const sku = button.dataset.addKit
      setQuantity(sku, (quantities[sku] || 0) + 1)
      showNotice(button, products.get(sku).name)
    }
  }
  checkout.onclick = () => drawer.next()

  const fields = Array.from(form.querySelectorAll('input'))
  function check(field) {
    const value = field.value.trim()
    let error = ''
    if (field.id === 'cart-name') {
      const parts = value.split(/\s+/)
      if (parts.length < 2 || parts.some(part => !/^\p{L}+(?:[’'-]\p{L}+)*$/u.test(part))) {
        error = 'Укажите фамилию и имя. Добавьте отчество, если оно есть.'
      }
    }
    if (field.type === 'email' && (!field.validity.valid || !/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(value))) {
      error = 'Проверьте адрес, например test@example.org.'
    }
    if (field.type === 'tel' && (!/^\+?[\d ()-]+$/.test(value) || !/^\d{10,15}$/.test(value.replace(/\D/g, '')))) {
      error = 'Укажите от 10 до 15 цифр с кодом города или оператора.'
    }
    if (field.type === 'checkbox' && !field.checked) error = 'Подтвердите согласие с офертой.'
    document.getElementById(field.id + '-error').textContent = error
    field.setAttribute('aria-invalid', String(Boolean(error)))
    return !error
  }

  function resetForm() {
    form.reset()
    for (const field of fields) {
      field.removeAttribute('aria-invalid')
      document.getElementById(field.id + '-error').textContent = ''
    }
  }

  form.oninput = event => {
    if (event.target.getAttribute('aria-invalid') === 'true') check(event.target)
  }
  form.onsubmit = event => {
    event.preventDefault()
    const invalid = fields.filter(field => !check(field))
    if (invalid.length) {
      invalid[0].focus()
      return
    }
    if (!Object.keys(quantities).length) return
    quantities = {}
    result.hidden = false
    saveCart()
    history.back()
    result.focus()
  }
  restore()
  function openCartLink() {
    if (location.hash !== '#cart' || cart.open) return
    history.replaceState(null, '', location.pathname + location.search)
    openCart(link)
  }
  window.addEventListener('hashchange', openCartLink)
  openCartLink()
})()
