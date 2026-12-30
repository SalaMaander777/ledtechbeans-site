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
    if (cart) {
      for (const sku of Object.keys(quantities)) {
        if (!products.has(sku)) delete quantities[sku]
      }
    }
    if (cart) render()
    else updateCount()
  }

  window.addEventListener('pageshow', event => {
    if (event.persisted) restore()
  })
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restore()
  })
  if (!cart) {
    restore()
    return
  }

  const products = new Map()
  const form = document.getElementById('preorder')
  const checkout = document.getElementById('cart-checkout')
  const result = document.getElementById('cart-result')
  const status = document.getElementById('cart-status')
  const money = value => value.toLocaleString('ru-RU') + '\u00a0₽'
  const addButtons = document.querySelectorAll('[data-add-kit]')

  for (const link of document.querySelectorAll('.kit-link[data-sku]')) {
    const sku = link.dataset.sku
    const name = link.querySelector('strong').textContent
    const price = Number(link.dataset.amount)
    const line = document.getElementById('cart-line').content.firstElementChild.cloneNode(true)
    line.querySelector('img').src = link.querySelector('img').src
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
      const next = cart.querySelector('li:not([hidden]) .cart-remove') || cart.querySelector('a')
      next.focus()
    }
    document.getElementById('cart-items').append(line)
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

  function toggleForm(open) {
    checkout.setAttribute('aria-expanded', String(open))
    checkout.textContent = open ? 'Свернуть форму' : 'Оформить предзаказ'
    form.hidden = !open
    if (open) form.querySelector('input').focus()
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
    else {
      toggleForm(false)
      resetForm()
    }
    if (!storageAvailable) status.textContent = 'Браузер запретил сохранение. Корзина доступна до ухода со страницы.'
    updateCount()
  }

  for (const button of addButtons) {
    button.onclick = () => {
      const sku = button.dataset.addKit
      setQuantity(sku, (quantities[sku] || 0) + 1)
    }
  }
  checkout.onclick = () => toggleForm(form.hidden)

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
    result.focus()
  }
  cart.hidden = false
  restore()
  if (location.hash === '#cart') cart.scrollIntoView({behavior:'instant'})
})()
