function trialInit(){
 const buttons=[...document.querySelectorAll('[data-take]')],keys=['kitchen','lane','bedroom'];
 let selected='kitchen',level=2;
 function update(){
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.take===selected)));
  $('lensOff').setAttribute('aria-pressed',String(!lens.on));$('lensOn').setAttribute('aria-pressed',String(lens.on));
  $('pxPause').textContent=paused?'继续':'暂停';
  $('qualityOpen').value=String(opt.quality);
  needsDraw=true;schedule();
 }
 function light(value){
  lens.off=!value;
  if(value&&opt.quality===1){opt.quality=level;settings(false,true)}
  update();
 }
 function take(key){
  if(paused)pause();
  selected=key;
  const id=trail.examples[key];
  opt.weather=key==='lane'?4:1;opt.phase=key==='bedroom'?5:key==='lane'?4:2;
  trail.lights=true;daily.readClock(true);climate(0,true);
  road.x=road.inBounds(1030);road.base=road.y=805;road.scale=.91;
  trail.nextPlace={key,id};road.play(id,key==='bedroom'?Infinity:key==='lane'?11:9.8);
  visit.next=Infinity;update();
 }
 daily.tick=()=>{};
 const normal=outing.tick.bind(outing);
 outing.tick=dt=>{
  if(road.wait-road.age<.69){
   if(road.state==='umbrella'){road.age=.65;reverse=!reverse}
   else {road.age=.67;outing.cue=-99;outing.prev=-1}
  }
  normal(dt);
 };
 let reverse=false;
 const position=outing.layout.bind(outing);
 outing.layout=(id,a,u)=>{
  position(id,a,u);
  if(id==='umbrella'&&reverse){
   const mid=cap(outing.origin.x,1672*(box[0]+box[2]*.554),1672*(box[0]+box[2]*.69));
   road.x=road.inBounds(2*mid-road.x);
  }
 };
 buttons.forEach(b=>b.onclick=()=>{reverse=false;take(b.dataset.take)});
 $('lensOff').onclick=()=>light(false);
 $('lensOn').onclick=()=>light(true);
 $('qualityOpen').onchange=()=>{
  opt.quality=Number($('qualityOpen').value);
  if(opt.quality!==1)level=opt.quality;
  lens.off=false;settings(false,true);update();
 };
 $('pxPause').onclick=()=>{pause();update()};
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(e.code==='KeyF')return;
  if(e.target.tagName==='SELECT'&&['ArrowUp','ArrowDown','Enter','Space'].includes(e.code)){e.stopImmediatePropagation();return}
  e.stopImmediatePropagation();
  if(e.code==='Space'){e.preventDefault();$('pxPause').click()}
  if(e.code==='KeyA'||e.code==='KeyD')light(e.code==='KeyD');
  if(e.code==='KeyH')$('proof').hidden=!$('proof').hidden;
  if(/^(?:Digit|Numpad)[123]$/.test(e.code))buttons[+e.code.at(-1)-1].click();
 },true);
 scene.removeEventListener('pointerdown',interact);
 scene.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const [x,y]=coords(e);
  if(trail.key==='bedroom'&&placeFX.press(x,y)){update();return}
  if(paused)return;
  if(trail.key==='kitchen'&&road.hit(x,y))outing.react(x,y);
  else if(trail.key==='lane'){if(!placeFX.press(x,y)&&y>550)tide.ring(x,y,144)}
  else twinkle(x,y);
 });
 take(selected);
}
