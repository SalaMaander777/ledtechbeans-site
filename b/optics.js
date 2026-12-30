import * as T from './three.js';
export function build(container,reduced){
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!context)throw new Error('Для модели требуется WebGL 2');
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.05,100);
 camera.position.set(0,0,10);
 const all=new T.Group();
 scene.add(all);
 // Studio strips reflected in the machined parts and glass.
 const panel=document.createElement('canvas');
 panel.width=1024;panel.height=512;
 const ctx=panel.getContext('2d');
 ctx.fillStyle='#080c11';ctx.fillRect(0,0,1024,512);
 for(const [x,y,w,h,c] of [[0,54,1024,85,'#c7d0db'],[70,171,370,11,'#fff'],[340,303,116,66,'#d7e0f7'],[605,228,195,16,'#fff'],[0,350,1024,20,'#8b9aaf'],[20,60,240,120,'#fff'],[430,120,52,207,'#deefff'],[710,30,86,213,'#fff'],[800,300,120,70,'#6798cd'],[210,287,16,120,'#fff']]){
 ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 const env=new T.CanvasTexture(panel);
 env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
 scene.environment=env;
 const lamp=new T.DirectionalLight(0xfff8ee,4.6);
 lamp.position.set(-4,6,4);scene.add(lamp,new T.HemisphereLight(0xdaebff,0x7691ac,.78));
 const edgeLight=new T.DirectionalLight(0xaad4ff,4.2);
 edgeLight.position.set(2,2,-3);
 scene.add(edgeLight);
 const metal=(color,roughness=.28,metalness=.8)=>new T.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:1.65});
 const steel=metal(0xa6b5c4),rim=metal(0xeffaff,.13),black=metal(0x151d25,.31,.53),board=metal(0x253a41,.5,.25);
 const glass=new T.MeshPhysicalMaterial({color:0xbddefd,metalness:.23,roughness:.08,clearcoat:1,transparent:true,opacity:.58,envMapIntensity:2});
 const groups=Array.from({length:5},()=>{const g=new T.Group();all.add(g);return g});
 function mesh(g,geo,m,x,y,z){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
 const box=(g,m,w,h,d,x,y,z)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
 function disc(g,m,r,h,z,x=0,y=0,n=72){
 const o=mesh(g,new T.CylinderGeometry(r,r,h,n),m,x,y,z);o.rotation.x=Math.PI/2;return o}
 const ring=(g,m,r,t,z)=>mesh(g,new T.TorusGeometry(r,t,12,96),m,0,0,z);
 const [sink,pcb,primary,cage,lens]=groups;
 const tau=2*Math.PI;
 const graphite=metal(0x25242b,.33,.59);
 const lacquer=metal(0x111218,.23,.69);
 const recess=metal(0x06080b,.68,.04);
 const alloy=metal(0x9c9e9e,.33,.74);
 const fins=alloy.clone();
 // Cavities between fins are darkest near the hub.
 fins.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 finPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n finPos=vec2(position.x,position.y);');
  shader.fragmentShader='varying vec2 finPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n float shade=max(smoothstep(.84,1.13,finPos.x),smoothstep(.49,.98,abs(finPos.y))); diffuseColor.rgb*=.08+.92*shade;');
 };
 const brass=metal(0xd8a453,.34,.62);
 const white=metal(0xe9e1cf,.54,.15);
 const phosphor=new T.MeshStandardMaterial({color:0xffcf49,roughness:.5});
 function stamp(g,shape,material,depth,x,y,z,bevel=.008){
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:16});
  return mesh(g,geo,material,x,y,z);
 }
 function screw(g,x,y,z){
  disc(g,black,.091,.025,z,x,y);
  disc(g,steel,.072,.04,z+.019,x,y,32);
  disc(g,recess,.038,.008,z+.04,x,y,6);
 }
 // Stamped aluminium carrier with paired holes in each mounting ear.
 for(const side of [-1,1]){
  for(const sign of [-1,1]){
   const ear=new T.Shape();
   ear.moveTo(-.14,-.25);
   ear.lineTo(-.14,.05);
   ear.absarc(0,.05,.14,Math.PI,0,true);
   ear.lineTo(.14,-.25);
   for(const [y,r] of [[.065,.07],[-.086,.049]]){
    const hole=new T.Path();
    hole.absarc(0,y,r,0,tau);
    ear.holes.push(hole);
   }
   const a=sign*side*.76;
   stamp(sink,ear,alloy,.036,side*.735,sign*.775,-.42,.004).rotation.z=sign>0?-a:Math.PI-a;
  }
  box(sink,alloy,.34,.58,.065,side*1.065,0,-.39);
  for(const y of [-.27,.27])box(cage,graphite,.34,.042,.51,side*1.045,y,-.098);
  screw(sink,side*1.11,0,-.337);
 }
 // Parallel rounded fins follow the cylindrical silhouette. A recessed axial fan
 // occupies the back of the core, separate from the front lens barrel.
 disc(sink,alloy,1.005,.106,-.462);
 disc(sink,black,.74,.96,-.97);
 for(let i=-7;i<=7;i++){
  const x=i*.134, h=Math.sqrt(1-x*x);
  const shape=new T.Shape();
  shape.moveTo(0,-h);shape.lineTo(.93,-h);
  shape.quadraticCurveTo(1.12,-h,1.12,-h+.15);
  // Cut back the inner part of each fin at the fan intake.
  const cut=Math.sqrt(Math.max(0,.705**2-x*x));
  if(cut){
   shape.lineTo(1.12,-cut);shape.lineTo(.88,-cut);
   shape.lineTo(.88,cut);shape.lineTo(1.12,cut);
  }
  shape.lineTo(1.12,h-.15);
  shape.quadraticCurveTo(1.12,h,.93,h);shape.lineTo(0,h);
  const fin=stamp(sink,shape,Math.abs(i)===7?alloy:fins,.05,x-.025,0,-.51,.01);
  fin.rotation.y=Math.PI/2;
 }
 disc(sink,recess,.705,.06,-1.46);
 ring(sink,black,.67,.041,-1.565);
 for(let i=0;i<9;i++){
  const a=i*tau/9;
  const blade=new T.Shape();
  blade.moveTo(.16,-.04);blade.quadraticCurveTo(.44,-.19,.62,-.065);
  blade.lineTo(.565,.205);blade.quadraticCurveTo(.41,.06,.16,.035);
  stamp(sink,blade,graphite,.026,0,0,-1.567,.006).rotation.set(.12*Math.cos(a),.12*Math.sin(a),a);
 }
 disc(sink,black,.223,.13,-1.572);
 disc(sink,graphite,.194,.013,-1.644);
 // Explanatory layout, not a production PCB drawing.
 disc(pcb,steel,.89,.051,-.36);
 disc(pcb,board,.885,.024,-.322);
 ring(pcb,brass,.84,.006,-.307);
 for(let i=-5;i<=5;i++){
  const y=i%2?.09:-.09,x=i*.124;
  box(pcb,white,.15,.139,.026,x,y,-.299);
  box(pcb,phosphor,.115,.104,.025,x,y,-.28);
  for(const sign of [-1,1])box(pcb,brass,.012,.09,.012,x+sign*.067,y,-.282);
 }
 for(const sign of [-1,1]){
  for(let i=-3;i<=3;i++){
   const x=i*.145,y=sign*.376;
   box(pcb,steel,.095,.048,.024,x,y,-.296);
   box(pcb,black,.059,.049,.025,x,y,-.294);
   box(pcb,brass,.009,.12,.005,x,y-sign*.089,-.308);
  }
  for(const side of [-1,1])screw(pcb,sign*.57,side*.5,-.306);
  box(pcb,white,.28,.13,.1,0,sign*.65,-.266);
 }
 for(let i=0;i<6;i++){
  const x=(i-2.5)*.241;
  box(primary,glass,.237,.422,.21,x,0,-.145);
  mesh(primary,new T.SphereGeometry(.12,24,18),glass,x,0,-.05).scale.set(1,1.7,.66);
 }
 // Black anodised sleeve, stepped aperture and front retaining lugs.
 function sleeve(g,m,r,z0,z1,start=0,length=tau){
  const geo=new T.CylinderGeometry(r,r,z1-z0,Math.max(16,Math.ceil(length*22)),1,true,start,length);
  return mesh(g,geo,m,0,0,(z0+z1)/2).rotateX(Math.PI/2);
 }
 graphite.side=T.DoubleSide;
 recess.side=T.DoubleSide;
 sleeve(cage,graphite,.986,-.365,.901);
 sleeve(cage,recess,.947,-.362,.93);
 ring(cage,black,.965,.027,-.336);
 for(let i=0;i<8;i++){
  const a=i*tau/8;
  sleeve(cage,graphite,.986,.899,1.037,a+.057,tau/8-.114);
  const clip=box(cage,lacquer,.107,.045,.16,0,0,.952);
  clip.position.set(.979*Math.sin(a),-.979*Math.cos(a),.951);
  clip.rotation.z=a;
 }
 // Stepped dipped-beam shutter and actuator.
 box(cage,black,1.66,.28,.22,0,-.425,.205);
 box(cage,steel,1.7,.19,.025,0,-.14,.248);
 box(cage,steel,.85,.06,.025,-.425,-.021,.248);
 for(const x of [-.64,.64])screw(cage,x,-.39,.32);
 // Metallic LTB monogram wrapped onto the curved surface.
 const label=document.createElement('canvas');
 label.width=512;label.height=320;
 const ink=label.getContext('2d');
 ink.fillStyle='white';
 ink.fill(new Path2D('M12 12H86V244H192V306H12Z M112 12H313V75H251V306H179V75H112Z M275 12H402Q493 12 493 91Q493 143 452 155Q503 167 503 225Q503 306 408 306H275V244H394Q433 244 433 212Q433 182 394 182H275V126H390Q424 126 424 99Q424 75 390 75H275Z'));
 const mark=metal(0xe5b265,.4,.55);
 mark.map=new T.CanvasTexture(label);mark.alphaTest=.48;
 sleeve(cage,mark,.991,-.064,.482,Math.PI-.432+.37,.864);
 ring(lens,lacquer,.924,.059,1.026);
 ring(lens,steel,.874,.012,1.065);
 ring(lens,black,.891,.025,1.079);
 disc(lens,black,.886,.058,1.015);
 // Curved optical surface with coating, edge dispersion and studio reflections.
 const optic=new T.ShaderMaterial({
  vertexShader:`
   varying vec3 N, V, P;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    V=-p.xyz;N=normalMatrix*normal;P=position;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying vec3 N,V,P;
   float strip(vec2 p,vec2 size){
    vec2 d=abs(p)-size;
    return 1.-smoothstep(-.004,.017,max(d.x,d.y));
   }
   void main(){
    vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
    float f=pow(1.-max(dot(n,v),0.),3.);
    float edge=length(P.xz);
    vec3 c=vec3(.002,.003,.006)+vec3(.04,.07,.12)*f;
    float band=P.y-.31+.24*P.z-.09*P.x;
    vec3 spectrum=.52+.48*cos(22.*band+vec3(.9,2.8,4.8));
    c+=spectrum*.12*exp(-abs(band)*14.)*(.2+smoothstep(-.12,.78,P.z));
    c+=vec3(.006,.009,.018)*smoothstep(.35,.9,r.y);
    vec2 a=r.xy;
    a.x+=.19*a.y;
    if(r.z>0.){
      c+=vec3(1.4,1.55,1.8)*(strip(a-vec2(-.31,.63),vec2(.014,.172))+strip(a-vec2(.27,.63),vec2(.013,.172)));
      c+=vec3(.52,.61,.81)*strip(a-vec2(.29,-.08),vec2(.19,.006));
      c+=vec3(.04,.06,.09)*strip(a-vec2(-.63,.27),vec2(.078,.345));
    }
    c+=vec3(.48,.58,.78)*strip(vec2(abs(r.x)-.904,r.y),vec2(.005,.115))*step(0.,r.z);
    c+=vec3(.1,.14,.18)*strip(vec2(abs(r.x)-.93,r.y+.09),vec2(.004,.112))*step(0.,r.z);
    c+=vec3(.24,.28,.32)*strip(vec2(r.x-.26,r.y+.864),vec2(.15,.002))*step(0.,r.z);
    c+=vec3(.017,.021,.027)*smoothstep(.77,.81,edge);
    c+=vec3(.85,.93,1.)*exp(-abs(edge-.856)*250.)*max(P.z,0.);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 });
 const dome=mesh(lens,new T.SphereGeometry(.874,96,48,0,tau,0,Math.PI/2),optic,0,0,1.068);
 dome.rotation.x=Math.PI/2;
 dome.scale.y=.542;
 // Keep draw calls bounded even with the detailed fasteners and LED packages.
 for(const group of groups){
  const batches=new Map();
  for(const part of group.children){
   if(part.material.transparent || part.material.isShaderMaterial)continue;
   if(!batches.has(part.material))batches.set(part.material,[]);
   batches.get(part.material).push(part);
  }
  for(const [source,pieces] of batches){
   const material=source.clone();
   material.onBeforeCompile=source.onBeforeCompile;
   const combined=new T.BufferGeometry();
   const arrays={position:[],normal:[],uv:[]};
   for(const part of pieces){
    part.updateMatrix();
    const geometry=part.geometry.index?part.geometry.toNonIndexed():part.geometry;
    geometry.applyMatrix4(part.matrix);
    for(const key in arrays)arrays[key].push(geometry.attributes[key].array);
    group.remove(part);
   }
   for(const [key,list] of Object.entries(arrays)){
    const buffer=new Float32Array(list.reduce((n,a)=>n+a.length,0));
    let offset=0;
    for(const a of list){buffer.set(a,offset);offset+=a.length}
    combined.setAttribute(key,new T.BufferAttribute(buffer,key==='uv'?2:3));
   }
   mesh(group,combined,material,0,0,0);
  }
 }
 // Привязываем указатели к точкам на деталях, в том числе при повороте.
 const anchors=[
  [sink, new T.Vector3(0,.34,-.92), container.querySelector('.optic-sink')],
  [pcb, new T.Vector3(0,0,-.28), container.querySelector('.optic-board')],
  [lens, new T.Vector3(0,0,1.47), container.querySelector('.optic-lens')]
 ];
 const point=new T.Vector3();
 let frame=0,drag=0,start,openedAt;
 function draw(now){
  frame=0;
  if(!w||!h)return;
  if(openedAt===undefined && container.classList.contains('reveal-optics')){
   openedAt=now;
   observer.disconnect();
  }
  const progress=openedAt===undefined ? 0 : reduced.matches ? 1 : Math.min(1,(now-openedAt)/950);
  const spread=progress*progress*(3-2*progress);
  const tilt=h>w ? 1.14*spread : 0;
  all.rotation.set(.34-.19*spread,.655+.45*spread+drag,-.08,"YXZ");
  all.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-tilt));
  camera.aspect=w/h;
  const assembled=Math.max(6.7,7.8/camera.aspect);
  const exploded=tilt ? Math.max(20.6,11.8/camera.aspect) : Math.max(11.8,22/camera.aspect);
  camera.position.z=assembled+(exploded-assembled)*spread;
  camera.updateProjectionMatrix();
  groups.forEach((group,index)=>{
   group.position.z=[-3.24,-1.47,-.19,1.14,2.78][index]*spread;
  });

  renderer.render(scene,camera);
  if(progress===1){
   for(const [part,local,label] of anchors){
    point.copy(local).applyMatrix4(part.matrixWorld).project(camera);
    label.style.left=(point.x+1)*50+'%';
    label.style.top=(1-point.y)*50+'%';
   }
   container.classList.add('optics-open');
  }else if(openedAt!==undefined)request();
 }
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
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
 let w=0,h=0;
 function resize(){
  const width=container.clientWidth,height=container.clientHeight;
  if(!width||!height||(w===width&&h===height))return;
  w=width;h=height;
  const ratio=Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.5:2,Math.sqrt(1450000/(w*h)));
  renderer.setDrawingBufferSize(w,h,ratio);
  request();
 }
 new ResizeObserver(resize).observe(container);
 const observer=new MutationObserver(request);
 observer.observe(container,{attributes:true,attributeFilter:['class']});
 reduced.addEventListener('change',request);
 container.querySelector('img').replaceWith(canvas);
 container.classList.add('optics-ready');
 resize();
 return canvas;
}
