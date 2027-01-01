(() => {
  const stage = document.querySelector('.lamp-stage')
  const glass = stage.querySelector('.glass')
  const effects = glass.querySelector('.effects')
  const pins = glass.querySelector('.pins')
  const chosen = document.querySelector('.chosen')
  const quoteSlot = stage.querySelector('.quote-slot')
  const quoteButton = quoteSlot.querySelector('button')
  const items = [...document.querySelectorAll('.listing a')]
  const links = [...stage.querySelectorAll('.options-lamp a')]
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const label = n => links.find(a => +a.dataset.n === n).textContent

  // All paths use the 1000 × 500 coordinate system of the photograph.
  const cover = 'M21 127 Q36 76 157 76 C393 77 667 171 976 191 Q832 349 720 354 C542 382 183 400 105 351 Q44 302 21 127Z'
  const drl = 'M94 224 Q163 339 193 341 L429 353 Q467 352 510 330 L716 320 Q756 319 875 244'
  const frame = 'M102 213 Q172 318 204 317 L438 328 L488 306 L722 297 L878 239 L746 309 L510 325 L433 346 L182 332 Z M179 129 Q215 157 175 248 L196 301 L259 319 Q138 226 261 129Z M383 139 Q507 149 425 313 L381 322 Q478 239 383 139Z'
  const definitions = `<defs>
    <clipPath id="cover"><path d="${cover}"/></clipPath>
    <clipPath id="optic"><ellipse cx="325" cy="220" rx="113" ry="100"/></clipPath>
    <linearGradient id="specular">
      <stop stop-color="#98d6ff" stop-opacity="0"/><stop offset=".45" stop-color="#b6eaff" stop-opacity=".18"/>
      <stop offset=".52" stop-color="white" stop-opacity=".89"/><stop offset=".56" stop-color="#daeaff" stop-opacity=".34"/>
      <stop offset="1" stop-color="#c5e5ff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="foil"><stop stop-color="#469bdf" stop-opacity=".09"/><stop offset=".91" stop-color="#76bff5" stop-opacity=".18"/>
      <stop offset=".96" stop-color="white" stop-opacity=".72"/><stop offset=".99" stop-color="#365e86" stop-opacity=".36"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <radialGradient id="bloom"><stop stop-color="#fff"/><stop offset=".15" stop-color="#fbffff"/>
      <stop offset=".35" stop-color="#94d9ff" stop-opacity=".74"/><stop offset="1" stop-color="#227dff" stop-opacity="0"/></radialGradient>
    <radialGradient id="water" cx=".32" cy=".2"><stop stop-color="white"/><stop offset=".32" stop-color="#12315b" stop-opacity=".4"/><stop offset=".83" stop-color="#345061" stop-opacity=".56"/><stop offset="1" stop-color="white" stop-opacity=".8"/></radialGradient>
    <filter id="halo" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>`

  function layer(markup) {
    const node = document.createElementNS('http://www.w3.org/2000/svg','g')
    node.innerHTML = markup
    effects.firstElementChild.append(node)
    return node
  }

  function motion(node, frames, duration, delay=0) {
    const track = node.animate(frames,{duration,delay,fill:'both',easing:'cubic-bezier(.34,0,.2,1)'})
    if (reduce.matches) track.finish()
  }

  function sweep(delay=0) {
    const streak = layer(`<g clip-path="url(#cover)"><path fill="url(#specular)" d="M0 0H176L18 400H-158Z"/></g>`)
    motion(streak.firstChild.firstChild, {transform:['translateX(-180px)','translateX(1170px)']},1900,delay)
  }

  function lens(replace) {
    const x = replace ? 325 : 604
    const scale = replace ? 1 : .68
    if (replace) {
      const socket = layer('<ellipse cx="325" cy="220" rx="114" ry="101" fill="#04080c" stroke="#6e889c" stroke-width="3"/>')
      motion(socket,{opacity:[0,1,1,0]},1500)
      const old = layer('<g clip-path="url(#optic)"><image href="services/lamp.webp" width="1000" height="500"/></g>')
      old.style.filter='grayscale(.85)'
      motion(old,{transform:['translate(0,0)','translate(-126px,32px)'],opacity:[1,0]},690)
    }
    const unit = layer(`<g transform="translate(${x} 220) scale(${scale}) translate(-325 -220)" clip-path="url(#optic)">
      <image href="services/lamp.webp" width="1000" height="500"/></g>`)
    unit.style.transformOrigin=`${x}px 220px`
    motion(unit,{transform:['translate(60px,32px) scale(1.65)','translate(0,0) scale(1)'],opacity:[0,1,1]},920,replace?520:0)
    const light = layer(`<g class="shine"><ellipse cx="${x}" cy="220" rx="142" ry="128" fill="url(#bloom)"/><ellipse cx="${x}" cy="220" rx="302" ry="5" fill="url(#bloom)"/></g>`)
    motion(light,{opacity:[0,1,.64]},960,replace?1370:840)
  }

  function film() {
    const sheet = layer(`<g clip-path="url(#cover)"><path fill="url(#foil)" d="M-180 0H1110 Q955 235 912 430 H-180Z"/></g>`)
    motion(sheet.firstChild.firstChild,{transform:['translateX(-1100px)','translateX(-300px)','translateX(-300px)','translateX(70px)']},2450)
    const edge = layer(`<path d="${cover}" stroke="#9ddcff" stroke-width="4"/>`)
    motion(edge,{opacity:[0,.92,.4]},780,1860)
  }

  function paint() {
    const trim = layer(`<path d="${frame}" fill="#c7d4dd" stroke="#fff" stroke-width="2"/>`)
    motion(trim,{opacity:[.92,.92,0]},1300)
    const black = layer(`<path d="${frame}" fill="#010409" stroke="#61839a" stroke-width="1.5"/>`)
    motion(black,{opacity:[0,.94]},1200,300)
    sweep(320)
  }

  function trace(path,width,color,duration,delay=0) {
    const line = layer(`<path d="${path}" pathLength="1" stroke="${color}" stroke-width="${width}" stroke-dasharray="1 1"/>`)
    motion(line.firstChild,{strokeDashoffset:['1','0']},duration,delay)
    return line
  }

  function seal() {
    let beads=''
    for(let i=0;i<210;i++) {
      beads+=`<circle cx="${45+i*139%870}" cy="${90+i*i*31%286}" r="${1+i%6}" fill="url(#water)"/>`
    }
    const mist=layer(`<g clip-path="url(#cover)"><path d="${cover}" fill="#b3cce5" opacity=".34"/>${beads}</g>`)
    motion(mist,{opacity:[1,0]},1420,580)
    const rim=trace(cover,5,'#ffc675',1840)
    motion(rim,{opacity:[1,.42]},550,1820)
  }

  function runningLights() {
    const glow = trace(drl,46,'#75c9ff',1400)
    glow.setAttribute('filter','url(#halo)')
    trace(drl,22,'#e3f8ff',1340,50)
    trace(drl,15,'white',1230,120)
    motion(glow,{opacity:[.64,1,.76]},850,1200)
    const reflection = layer('<ellipse cx="414" cy="467" rx="330" ry="30" fill="#64baff" opacity=".38" filter="url(#halo)"/>')
    motion(reflection,{opacity:[0,1]},970,370)
  }

  function repair() {
    const breakLine='M173 54 L192 44 L214 54 L238 46 L256 57'
    const gap=layer(`<path d="M165 0H260V57L238 46L214 54L192 44L173 54Z" fill="black"/>`)
    const tab=layer(`<clipPath id="tab"><path d="M165 0H260V57L238 46L214 54L192 44L173 54Z"/></clipPath>
      <image href="services/lamp.webp" width="1000" height="500" clip-path="url(#tab)"/>`)
    motion(tab,{transform:['translate(-58px,-7px)','translate(0,0)']},990,220)
    motion(gap,{opacity:[1,0]},100,1200)
    const weld=trace(breakLine,4,'#ffd698',760,1120)
    motion(weld,{opacity:[1,0]},380,1820)
    if (reduce.matches) trace(breakLine,3,'#b5cbd9',1)
    const shine=layer('<ellipse cx="215" cy="38" rx="79" ry="50" fill="url(#bloom)"/>')
    motion(shine,{opacity:[0,.48,0]},950,1110)
  }

  function polish() {
    let scratches=''
    for(let i=1;i<420;i++){
      const x=i*179%1000, y=i*i*71%400
      scratches+=`M${x} ${y}q14 ${i%15-9} ${i%54+13} ${i%32-19}`
    }
    const wear=layer(`<clipPath id="worn"><path d="M0 0H1150V450H-170Z"/></clipPath>
      <g clip-path="url(#cover)"><g clip-path="url(#worn)"><path d="M0 0H1150V450H-170Z" fill="#b8c1c7" opacity=".42"/>
      <path d="${scratches}" stroke="white" opacity=".46" stroke-width=".9"/></g></g>`)
    motion(wear.firstChild.firstChild,{transform:['translateX(-90px)','translateX(1260px)']},1900)
    sweep()
  }

  const scenes=[()=>lens(false),film,paint,seal,()=>lens(true),runningLights,repair,polish]
  const points=[[61,45],[72,32],[14,42],[76,67],[33,43],[39,70],[22,12],[87,44]]
  let current=7
  function play(n) {
    current=n
    const item=items[n]
    chosen.querySelector('h2').textContent=item.firstChild.textContent
    chosen.querySelector('p').textContent=item.children[1].textContent
    chosen.querySelector('a').href=item.href
    stage.querySelector('.picker strong').textContent=label(n)
    stage.dataset.pick=n
    stage.querySelectorAll('[data-n]').forEach(el=>{
      const active=+el.dataset.n===n
      el.classList.toggle('lit',active)
      if(el.tagName==='BUTTON') el.setAttribute('aria-pressed',active)
    })
    effects.innerHTML=`<svg viewBox="0 0 1000 500">${definitions}</svg>`
    scenes[n]()
    const scene=effects.firstChild
    stage.classList.toggle('playing',!reduce.matches)
    Promise.allSettled(scene.getAnimations({subtree:true}).map(a=>a.finished)).then(()=>{
      if(scene.isConnected)stage.classList.remove('playing')
    })
  }

  function selectService(n) {
    play(n)
    quoteButton.dataset.quote = items[n].querySelector('strong').textContent
    quoteButton.dataset.label = label(n)
    quoteButton.textContent = 'Запросить расчёт ↗'
  }

  // Закрепляем только при полном выходе места кнопки за шапку или экран.
  // Дробные размеры и замена шрифта не должны переносить кнопку поверх списка.
  const header = document.querySelector('header')
  let observer
  function observeQuote() {
    observer?.disconnect()
    observer = new IntersectionObserver(([entry]) => {
      quoteSlot.classList.toggle('docked', !entry.isIntersecting)
    }, {rootMargin: `-${header.offsetHeight}px 0px 0px`})
    observer.observe(quoteSlot)
  }
  new ResizeObserver(observeQuote).observe(header)

  points.forEach(([x,y],n)=>{
    const pin=document.createElement('button')
    pin.setAttribute('aria-label',label(n))
    pin.dataset.n=n
    pin.style.left=x+'%'
    pin.style.top=y+'%'
    pin.onclick=()=>selectService(n)
    pins.append(pin)
  })
  for(const link of links){
    link.onmouseenter=link.onfocus=()=>play(+link.dataset.n)
  }
  const step=delta=>selectService((current+delta+items.length)%items.length)
  stage.querySelectorAll('[data-step]').forEach(btn=>btn.onclick=()=>step(+btn.dataset.step))
  reduce.addEventListener('change',()=>play(current))

  let start
  glass.addEventListener('pointerdown',e=>{
    if(e.isPrimary)start={x:e.clientX,y:e.clientY,id:e.pointerId,time:e.timeStamp}
  })
  glass.addEventListener('pointercancel',()=>start=null)
  glass.addEventListener('pointerup',e=>{
    if(start?.id!==e.pointerId)return
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    const speed=Math.abs(dx)/Math.max(1,e.timeStamp-start.time)
    start=null
    if(Math.abs(dx)>Math.abs(dy)*1.4 && Math.abs(dx)>(speed>.5?24:50)){
      step(dx<0?1:-1)
      const block=e=>{e.preventDefault();e.stopPropagation()}
      glass.addEventListener('click',block,{capture:true,once:true})
      setTimeout(()=>glass.removeEventListener('click',block,true),280)
    }
  })
  play(current)
})()
