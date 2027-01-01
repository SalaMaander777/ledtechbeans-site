// The main thread owns input and labels. Keep at most one frame in flight.
export async function build(container,reduced,scrollProgress){
 const controlled=scrollProgress!==undefined;
 let failed=false;
 const canvas=document.createElement('canvas');
 const labels=['.optic-sink','.optic-board','.optic-lens'].map(key=>container.querySelector(key));
 const diagram=container.querySelector('img');
 let worker,render,offscreen;
 if(canvas.transferControlToOffscreen && typeof Worker!=='undefined'){
  worker=new Worker(new URL('./optics-worker.js',import.meta.url),{type:'module'});
  offscreen=canvas.transferControlToOffscreen();
 }else{
  const {createRenderer}=await import('./optics.js?v=6');
  render=createRenderer(canvas);
 }

 let frame=0,drag=0,start,openedAt,ready=false,busy=false,dirty=false;
 let w=0,h=0,pixelRatio=1;
 function request(){
  dirty=true;
  if(!busy && !frame)frame=requestAnimationFrame(draw);
 }
 function draw(now){
  frame=0;
  if(!w||!h)return;
  dirty=false;
  const reveal=!controlled && container.classList.contains('reveal-optics');
  if(ready && reveal && openedAt===undefined)openedAt=now;
  const progress=scrollProgress ?? (reduced.matches && reveal ? 1 : openedAt===undefined ? 0 : Math.min(1,(now-openedAt)/950));
  const state={w,h,pixelRatio,drag,progress};
  if(worker){
   busy=true;
   worker.postMessage({canvas:offscreen,frame:state},offscreen?[offscreen]:[]);
   offscreen=null;
  }else{
   complete(render(state));
  }
 }
 function complete(points){
  busy=false;
  if(!ready){
   ready=true;
   diagram.replaceWith(canvas);
   container.classList.add('optics-ready');
   container.classList.remove('optics-loading');
  }
  container.classList.toggle('optics-open',!!points);
  if(points){
   points.forEach(([x,y],i)=>{
    labels[i].style.left=x+'%';
    labels[i].style.top=y+'%';
   });
   observer.disconnect();
  }
  if(dirty || (!controlled && !points && container.classList.contains('reveal-optics')))request();
 }
 canvas.setAttribute('aria-label','Модель MATRIX BI-LED. Потяните в сторону или поверните стрелками. Home вернёт исходный ракурс.');
 canvas.tabIndex=0;
 // Сохраняем порядок деталей и обращённые к зрителю указатели.
 function rotate(value){
  drag=Math.max(-.27,Math.min(.38,value));
  request();
 }
 canvas.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
  e.preventDefault();
  rotate(e.key==='Home'?0:drag+(e.key==='ArrowLeft'?-.18:.18));
 };
 canvas.onpointerdown=e=>{start=[e.clientX,drag];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(start)rotate(start[1]+(e.clientX-start[0])*.011)};
 canvas.onlostpointercapture=()=>start=null;
 function resize(){
  const width=container.clientWidth,height=container.clientHeight;
  if(!width||!height||(w===width&&h===height))return;
  w=width;h=height;
  pixelRatio=Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.5:2,Math.sqrt(1450000/(w*h)));
  request();
 }
 const sizes=new ResizeObserver(resize);
 const observer=new MutationObserver(request);
 if(worker){
  worker.onmessage=event=>complete(event.data);
  worker.onerror=()=>{
   failed=true;
   worker.terminate();
   sizes.disconnect();
   observer.disconnect();
   reduced.removeEventListener('change',request);
   if(ready)canvas.replaceWith(diagram);
   container.classList.remove('optics-loading','optics-ready','optics-open');
   const note=container.closest('.lab')?.querySelector('small');
   if(note)note.firstChild.textContent='Схема модуля · ';
  };
 }
 sizes.observe(container);
 if(!controlled)observer.observe(container,{attributes:true,attributeFilter:['class']});
 reduced.addEventListener('change',request);
 resize();
 if(controlled)return value=>{
  if(failed || scrollProgress===value)return;
  scrollProgress=value;
  // The camera already runs inside requestAnimationFrame. Scheduling another
  // callback here used to send only every other camera position to the worker.
  if(!busy && !frame)draw(performance.now());
  else request();
 };
}
