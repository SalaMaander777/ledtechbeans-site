const inspection = document.querySelector('.survey')
const marks = inspection.querySelectorAll('[aria-controls]')
function syncMarks() {
  for (const mark of marks) {
    const area = document.getElementById(mark.getAttribute('aria-controls'))
    mark.setAttribute('aria-expanded', area.open)
  }
}
for (const mark of marks) {
  const area = document.getElementById(mark.getAttribute('aria-controls'))
  mark.onclick = () => { area.open = !area.open }
  area.addEventListener('toggle', syncMarks)
}
syncMarks()

const section = document.querySelector('.moisture')
const entry = new IntersectionObserver(([item]) => {
  if (!item.isIntersecting) return
  section.classList.add('visible')
  entry.disconnect()
})
entry.observe(section.querySelector('figure'))
