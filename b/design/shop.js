(() => {
  function showProduct() {
    const item = document.getElementById(location.hash.slice(1))
    if (!item?.matches('#catalog details')) return
    item.open = true
    item.querySelector('summary').focus({preventScroll: true})
  }
  window.addEventListener('hashchange', showProduct)
  showProduct()
  // Повторный переход после ручного закрытия не вызывает hashchange.
  for (const link of document.querySelectorAll('.kit-link')) {
    link.addEventListener('click', () => {
      if (link.hash === location.hash) showProduct()
    })
  }

  // Передаём в форму и исходный вариант «Помогите подобрать комплект».
  document.getElementById('kit-choice').dispatchEvent(new Event('change', {bubbles:true}))
})()
