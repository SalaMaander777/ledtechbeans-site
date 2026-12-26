const compare = document.querySelector('.compare');
const slider = compare.querySelector('input');
const grip = compare.querySelector('.divider span');
const choices = document.querySelectorAll('.choices button');
const roadReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let sweep=0;
function paintCut(value){
 compare.style.setProperty('--cut',value+'%');
 compare.style.setProperty('--position',value+'cqw');
 grip.style.left='clamp(calc(var(--grip) + 6px - '+value+'cqw),1px,calc('+(100-value)+'cqw - var(--grip) - 6px))';
}
function setComparison(value,animate){
 cancelAnimationFrame(sweep);
 const from=parseFloat(compare.style.getPropertyValue('--cut')||'50');
 slider.value=value;
 slider.setAttribute('aria-valuetext',value+'% тёплого света, '+(100-value)+'% холодного');
 choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===(value===100?0:value===0?2:1))));
 if(!animate||roadReducedMotion.matches||from===value){paintCut(value);return}
 const start=performance.now();
 function step(now){
  const t=Math.min(1,Math.max(0,(now-start)/420));
  paintCut(from+(value-from)*(1-Math.pow(1-t,3)));
  if(t<1)sweep=requestAnimationFrame(step);
 }
 sweep=requestAnimationFrame(step);
}
slider.oninput=()=>setComparison(+slider.value,false);
choices.forEach((button,i)=>button.onclick=()=>setComparison([100,50,0][i],true));
setComparison(+slider.value,false);
