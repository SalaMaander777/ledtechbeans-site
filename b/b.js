const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const header = $('header');
const menu = $('.burger');
const navigation = $('#menu');

// Навигацию ведёт браузер. Эмблема видна лишь пока документ действительно ждёт ответа.
const loading = document.createElement('div');
loading.className = 'page-wait';
loading.setAttribute('aria-hidden', 'true');
document.body.append(loading);
let waitTimer, waitLimit;
function clearWait() {
  clearTimeout(waitTimer);
  clearTimeout(waitLimit);
  loading.classList.remove('visible');
}
window.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || link.download || (link.target && link.target !== '_self')) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || !url.pathname.endsWith('.html') ||
      (url.pathname === location.pathname && url.search === location.search)) return;
  clearWait();
  waitTimer = setTimeout(() => loading.classList.add('visible'), 350);
  // Escape и отменённые браузером переходы не должны оставлять экран перекрытым.
  waitLimit = setTimeout(clearWait, 15000);
});
window.addEventListener('pagehide', clearWait);
window.addEventListener('pageshow', clearWait);
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') clearWait();
});

// На сенсорном экране :active может появиться только при отпускании.
navigation.addEventListener('pointerdown', event => {
  const link = event.target.closest('a');
  if (link && event.pointerType !== 'mouse') link.classList.add('pressed');
});
function clearPress() {
  navigation.querySelector('.pressed')?.classList.remove('pressed');
}
navigation.addEventListener('pointercancel', clearPress);
navigation.addEventListener('pointerup', clearPress);

// Resolve a fresh deep link before measuring the camera. Let the browser
// restore its own scroll position on reload and history navigation.
if (location.hash && !scrollY && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
}
window.addEventListener('pageshow', () => {
  requestAnimationFrame(() => document.documentElement.classList.add('nav-ready'));
}, {once:true});

// Restore a closed header when a page returns from the back-forward cache.
window.addEventListener('pagehide', () => setMenu(false));
matchMedia('(max-width: 1100px)').addEventListener('change', () => setMenu(false));
function setMenu(open) {
  if (!open) clearPress();
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => {
  const open = !header.classList.contains('open');
  setMenu(open);
  if (open) {
    const current = $('[aria-current]', navigation) || $('a', navigation);
    current.focus({preventScroll:true});
    navigation.scrollTop = Math.max(0, current.offsetTop + current.offsetHeight - navigation.clientHeight + 12);
  }
};
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
// WebKit can blur the focused link before it dispatches the tap.
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('waiting');
        observer.unobserve(entry.target);
      }
    }
  }, {rootMargin:'0px 0px 35px'});
  $$('[data-reveal]').forEach(el => {
    el.classList.add('waiting');
    observer.observe(el);
  });
}

// История хранит только название панели и шаг. Ввод остаётся в самой форме.
function setupDrawer(dialog, renderStep) {
  const back = $('.drawer-back', dialog);
  const title = $('h2', dialog);
  const initialTitle = title.textContent;
  let opener;

  function sync() {
    const state = history.state;
    if (state?.drawer !== dialog.id) {
      if (!dialog.open || dialog.classList.contains('closing')) return;
      dialog.classList.add('closing');
      const slide = dialog.getAnimations().find(animation => animation.transitionProperty === 'transform');
      function finish() {
        if (!dialog.classList.contains('closing')) return;
        dialog.close();
        dialog.classList.remove('closing');
        opener?.focus({preventScroll:true});
      }
      if (slide) slide.finished.then(finish, finish);
      else finish();
      return;
    }

    dialog.classList.remove('closing');
    const second = state.step === 2;
    const nextTitle = renderStep(second) || initialTitle;
    if (dialog.open && title.textContent === nextTitle) return;
    title.textContent = nextTitle;
    back.hidden = !second || dialog.dataset.complete === 'true';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    title.focus({preventScroll:true});
  }

  function push(step) {
    history.pushState({drawer: dialog.id, step}, '');
    sync();
  }
  function dismiss() {
    if (history.state?.drawer === dialog.id && !dialog.classList.contains('closing')) {
      history.go(-history.state.step);
    }
  }
  back.onclick = () => history.back();
  $('.close', dialog).onclick = dismiss;
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog && event.clientX < dialog.getBoundingClientRect().left) dismiss();
  });
  window.addEventListener('popstate', sync);
  window.addEventListener('pageshow', () => {
    if (history.state?.drawer === dialog.id) sync();
  });
  return {
    open(trigger) {
      opener = trigger;
      push(1);
    },
    next() { push(2); },
    dismiss,
    sync
  };
}

const quote = $('#quote');
const form = $('form', quote);
const draft = $('#draft');
const service = $('#service');
const copy = $('.copy-text');
const quoteDrawer = setupDrawer(quote, preview => {
  // При перезагрузке страницы черновик отсутствует.
  preview = preview && Boolean($('.message', draft).textContent);
  form.hidden = preview;
  draft.hidden = !preview;
  copy.textContent = 'Скопировать текст';
  return preview ? 'Ваш запрос' : 'Запрос мастеру';
});
const example = $('#quote-example');
let quoteSource;
function openQuote(selected, projectLink, trigger) {
  example.hidden = !projectLink;
  example.textContent = projectLink ? 'Пример работы: ' + projectLink.textContent.trim() : '';
  example.dataset.url = projectLink ? projectLink.href || location.href : '';
  cancelPreview();
  if (quoteSource !== selected) service.value = selected;
  quoteSource = selected;
  quoteDrawer.open(trigger);
}
$$('[data-quote]').forEach(button => {
  button.onclick = () => {
    const entry = button.closest('.service-entry');
    const selected = entry ? $('h3 span', entry).textContent : button.dataset.quote;
    openQuote(selected || 'Нужна консультация', button.hasAttribute('data-car-example') ? $('h1') : null, button);
  };
});
form.onsubmit = event => {
  event.preventDefault();
  const car = $('#auto').value.trim();
  const note = $('#note').value.trim();
  const reference = example.hidden ? '' : example.textContent + ' — ' + example.dataset.url;
  const text = ['Здравствуйте! Хочу узнать стоимость работ.', car, service.value, reference, note].filter(Boolean).join('\n');
  $('.message').textContent = text;
  $('.telegram').href = 'https://t.me/ledtechbeams?text=' + encodeURIComponent(text);
  $('.email').href = 'mailto:ledtechbeams@yandex.ru?subject=' + encodeURIComponent('Расчёт стоимости — ' + car) + '&body=' + encodeURIComponent(text);
  quoteDrawer.next();
};
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText($('.message').textContent);
    copy.textContent = 'Скопировано';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.message'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    copy.textContent = 'Скопируйте выделенное';
  }
};

const entries = $$('.service-entry');
const mobileServices = matchMedia('(max-width: 760px)');
let previewTimer;
let pinned = false;
const serviceList = $('.service-list');

function cancelPreview() {
  clearTimeout(previewTimer);
  previewTimer = null;
}
function selectService(entry) {
  for (const item of entries) {
    const selected = item === entry;
    $('h3 button', item).setAttribute('aria-expanded', String(selected));
    $('.service-panel', item).inert = !selected;
  }
}

for (const entry of entries) {
  const button = $('h3 button', entry);
  const option = new Option($('h3 span', entry).textContent);
  if (button.getAttribute('aria-controls') === 'panel-zamena-linz') option.dataset.replacement = '';
  service.add(option);
  // Scrolling a row under a stationary cursor also fires pointerenter.
  const row = $('h3', entry);
  row.onpointermove = event => {
    if (pinned || previewTimer || quote.open || mobileServices.matches || event.pointerType !== 'mouse') return;
    if (button.getAttribute('aria-expanded') === 'true') return;
    previewTimer = setTimeout(() => {
      previewTimer = null;
      selectService(entry);
    }, 150);
  };
  row.onpointerleave = cancelPreview;
  button.onclick = () => {
    cancelPreview();
    pinned = true;
    serviceList.classList.add('interacted');
    const collapse = mobileServices.matches && button.getAttribute('aria-expanded') === 'true';
    selectService(collapse ? null : entry);
  };
}
window.addEventListener('scroll', cancelPreview, {passive:true});
function layoutServices() {
  cancelPreview();
  pinned = false;
  serviceList.classList.remove('interacted');
  selectService(mobileServices.matches ? null : entries[0]);
}
if (serviceList) {
  layoutServices();
  mobileServices.addEventListener('change', layoutServices);
}

const projects = $$('.project');
const viewer = $('#viewer');
if (viewer) initGallery();
function initGallery() {
  const [before, after] = $$('img', viewer);
  const detailButton = $('[data-detail]', viewer);
  let currentProject;

  function showProject(project, detail = project.classList.contains('show-detail')) {
    currentProject = project;
    const photo = $('.project-photo', project);
    const name = $('h3', project).textContent.trim();
    const caption = detail ? photo.dataset.caption : photo.dataset.subject || $('img', photo).alt;
    before.src = detail ? photo.dataset.detail + '-before.jpg' : photo.dataset.before;
    after.src = detail ? photo.dataset.detail + '-after.jpg' : photo.dataset.after || $('img', photo).src;
    before.alt = caption + ' до работы';
    after.alt = caption + ' после работы';
    $('#project-title').textContent = name;
    const slider = $('input[type="range"]', viewer);
    if (slider) {
      slider.value = 50;
      slider.dispatchEvent(new Event('input'));
    }
    detailButton.textContent = detail ? 'К исходной паре' : photo.dataset.caption;
    detailButton.onclick = () => showProject(project, !detail);
    if (!viewer.open) viewer.showModal();
  }
  function moveProject(step) {
    const visible = projects.filter(project => !project.hidden);
    if (visible.length < 2) return;
    const index = visible.indexOf(currentProject);
    showProject(visible[(index + step + visible.length) % visible.length]);
  }
  function requestExample(project) {
    const projectLink = $('h3 a', project);
    const selected = project.dataset.quote || $('[data-replacement]', service).textContent;
    if (viewer.open) viewer.close();
    openQuote(selected, projectLink, projectLink);
  }
  projects.forEach(project => {
    const request = $('[data-example]', project);
    if (request) request.onclick = () => requestExample(project);
    $('.project-photo', project).onclick = event => {
      if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showProject(project);
    };
  });
  $('#like-this').onclick = () => requestExample(currentProject);
  $('.prev', viewer).onclick = () => moveProject(-1);
  $('.next', viewer).onclick = () => moveProject(1);
  viewer.onkeydown = event => {
    if (event.target.matches('input[type="range"]')) return;
    if (event.key === 'ArrowLeft') moveProject(-1);
    if (event.key === 'ArrowRight') moveProject(1);
  };
  let startTouch;
  viewer.ontouchstart = event => startTouch = event.touches.length === 1
    && !event.target.closest('.comparison-pair input') ? event.touches[0] : null;
  viewer.ontouchcancel = () => startTouch = null;
  viewer.ontouchend = event => {
    if (!startTouch || event.touches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - startTouch.clientX;
    const dy = touch.clientY - startTouch.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) moveProject(-Math.sign(dx));
  };
}

$$('dialog:not(.drawer)').forEach(dialog => {
  const close = $('.close', dialog);
  if (!close) return;
  close.onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const {left, right, top, bottom} = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
});

// Запуск однократной демонстрации, когда видна основная часть сцены.
// На низком экране учитываем доступную высоту под фиксированной шапкой.
function whenSceneVisible(element, play) {
  if (!('IntersectionObserver' in window)) {
    play();
    return;
  }
  let observer;
  const sizes = new ResizeObserver(measure);
  function measure() {
    observer?.disconnect();
    const top = header.offsetHeight;
    const height = element.getBoundingClientRect().height;
    if (!height) return;
    const threshold = .85 * Math.min(1, Math.max(1, innerHeight - top) / height);
    observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < threshold || !entry.isIntersecting) return;
      observer.disconnect();
      sizes.disconnect();
      play();
    }, {rootMargin:'-'+top+'px 0px 0px', threshold});
    observer.observe(element);
  }
  sizes.observe(element);
  sizes.observe(header);
  sizes.observe(document.documentElement);
}

if ($('.scene')) initScene();
function initScene() {
  const scene=$('.scene'), night=$('#night'), lab=$('.lab'), screenBox=$('.screen');
  const clamp=x=>Math.min(1,Math.max(0,x));
  // Smooth the camera only. The document and anchor links scroll natively.
  const title=$('.title'), dock=$('.dock'), moduleBox=$('.model');
  moduleBox.classList.add('optics-loading');
  const compact=matchMedia('(pointer:coarse), (max-width: 800px)');
  const smooth=x=>{const v=clamp(x); return v*v*(3-2*v)};
  let distance, shift, rise, end, position, target, frame=0, lastTime=0, active, solid;
  let spread=0, updateModel, velocity=0;
  function draw(p){
   const enter=reduced.matches?Number(p>.5):smooth((p-.37)/.30);
   const showLab=enter>.55;
   if(active!==showLab){
    active=showLab;
    lab.style.pointerEvents=active?'auto':'none';
    night.inert=active;
    lab.inert=!active;
   }
   // A transparent hero must stop accepting taps before the lab takes over.
   const hideActions=!reduced.matches && p>=.32;
   if(title.inert!==hideActions)title.inert=dock.inert=hideActions;
   // The renderer eases the separation. Keep its input reversible at every stop.
   spread=reduced.matches?enter:clamp((p-.58)/.38);
   moduleBox.classList.toggle('reveal-optics',spread===1);
   updateModel?.(spread);
   if(enter>0){
    const approach=reduced.matches?0:1-smooth((p-.37)/.63);
    moduleBox.style.transform=approach
      ? 'scale('+(1+approach*(compact.matches ? .29 : .54))+') rotate('+(-9*approach)+'deg)'
      : 'none';
   }
   if(enter<1){
    const zoom=reduced.matches?0:smooth(p/.70);
    const scale=1+(compact.matches?2.1:3.8)*zoom*zoom;
    scene.style.transform='translate3d('+(-shift*zoom)+'px,'+(-rise*zoom)+'px,0) scale('+scale+')';
    title.style.opacity=dock.style.opacity=reduced.matches?1:1-smooth(p/.32);
   }
   night.style.opacity=1-enter;
   lab.style.opacity=enter;
  }
  function tick(now){
   frame=0;
   const elapsed=lastTime?Math.min(40,now-lastTime):16;
   lastTime=now;
   const delta=target-position;
   // Time-based smoothing behaves consistently on 60 Hz and 120 Hz displays.
   if(reduced.matches || Math.abs(delta)<.0006 || scrollY>end){
    position=target;
    velocity=0;
   }else{
    if(!compact.matches && Math.max(position,target)>.5){
     // Critically damped response to wheel steps, in milliseconds. Discard
     // momentum pointing away from a new target when scrolling reverses.
     const rate=1/80, decay=Math.exp(-elapsed*rate);
     if(velocity*delta<0)velocity=0;
     const slope=velocity-rate*delta;
     position=target+(-delta+slope*elapsed)*decay;
     velocity=(velocity-slope*rate*elapsed)*decay;
     if((target-position)*delta<=0){position=target;velocity=0}
    }else{
     velocity=0;
     position+=delta*(1-Math.exp(-elapsed/(compact.matches?52:78)));
    }
    frame=requestAnimationFrame(tick);
   }
   draw(position);
  }
  // Prepare the worker during the approach. Defer synchronous WebGL until scrolling stops.
  const canRenderInWorker = window.Worker && 'transferControlToOffscreen' in HTMLCanvasElement.prototype;
  let opticsTimer, opticsLoading = false;
  function scheduleOptics(y) {
    clearTimeout(opticsTimer);
    if (target < .25 || y >= end - screenBox.offsetHeight * .12) return;
    if (canRenderInWorker) loadOptics();
    else opticsTimer = setTimeout(loadOptics, 180);
  }
  function track(){
   const y=scrollY;
   if(solid!==(y>50)){
    solid=y>50;
    header.classList.toggle('solid',solid);
   }
   target=clamp(y/distance);
   if(!opticsLoading) scheduleOptics(y);
   if(!frame && target!==position){
    lastTime=0;
    frame=requestAnimationFrame(tick);
   }
  }
  function measure(){
   const height=screenBox.offsetHeight;
   distance=Math.max(1,$('#top').offsetHeight-height);
   end=distance+height;
   // Pan to the right headlight from either crop.
   shift=scene.offsetLeft+.1773*scene.offsetWidth-screenBox.offsetWidth/2;
   rise=scene.offsetTop-height/2;
   if(frame)cancelAnimationFrame(frame);
   frame=0;
   velocity=0;
   position=clamp(scrollY/distance);
   track();
   draw(position);
  }
  addEventListener('scroll',track,{passive:true});
  new ResizeObserver(measure).observe(screenBox);
  reduced.addEventListener('change',measure);
  measure();
  // Warm the first GPU frame while the hero is stationary. Scrolling still
  // takes priority if the browser never offers idle time.
  if (canRenderInWorker && window.requestIdleCallback &&
      !navigator.connection?.saveData && !reduced.matches) {
    window.addEventListener('load', () => requestIdleCallback(() => {
      if (!opticsLoading && !document.hidden && scrollY === 0) loadOptics();
    }), {once:true});
  }
  function loadOptics(){
   opticsLoading = true;
   import('./optics-view.js?v=3').then(async ({build})=>{
     updateModel = await build(moduleBox,reduced,spread);
     updateModel(spread);
   }).catch(()=>{
     $('.lab small').firstChild.textContent='Схема модуля · ';
     moduleBox.classList.remove('optics-loading');
   });
  }
}
