const $=id=>document.getElementById(id);
const scene=$('scene'),menu=$('menu'),knob=$('knob'),msg=$('msg'),poster=$('poster');
const field=$('ocean'),surface=$('spark'),ctx=surface.getContext('2d');
const prefs={side:0,shade:31,dim:7,motion:87,fps:0,quality:0,weather:1,phase:0,mode:0,coast:0,routine:0,banter:0,trips:0}, saved='tide-glow-3';
let opt={...prefs},needsDraw=true,paused=false,manual=false,loaded=false;
try{const flags=JSON.parse(localStorage.getItem(saved)||'{}');for(let key in prefs)if(Number.isFinite(flags[key]))opt[key]=flags[key]}catch{}
// 保持旧版帧率值和存档键不变。显示参数独立切换，保留当前动作、预览和作息进度。
const qualityNames=['均衡','节能','精致','超清'],rateNames=['自动帧率','12 帧','30 帧','约 60 帧','24 帧','48 帧'];
let appliedQuality=-1;
function describeQuality(){
 const q=opt.quality,fps=opt.fps;
 $('qualitySummary').textContent=qualityNames[q]+' · '+rateNames[fps];
 $('qualityHint').textContent=[
  '跟随屏幕分辨率，保留轻量光影，适合长时间使用。',
  '降低背景分辨率，关闭增强光影，保留清晰的人物画布。',
  '使用 4K 场景素材、高清动作与完整光影，内存占用较高。',
  '在精致档基础上提高渲染分辨率，最高 4K。显卡与内存开销较高。'
 ][q];
 $('fpsHint').textContent=[
  '跑跳和换景时提速，熟睡时降帧。',
  '减少绘制次数，熟睡时降到 8 帧。',
  '适合日常使用，兼顾流畅度与功耗。',
  '持续高帧率，耗电较多。实际帧率受屏幕刷新率和显卡性能影响。',
  '适合安静场景，快速移动时流畅度较低。',
  '适合跑跳和互动，耗电高于 30 帧。'
 ][fps];
}
function settings(write=true,displayOnly=false){
 if(!Object.hasOwn(qualityNames,opt.quality))opt.quality=prefs.quality;
 if(!Object.hasOwn(rateNames,opt.fps))opt.fps=prefs.fps;
 describeQuality();
 const a=opt.shade/100,color='rgba(9,22,53,',side=dir=>'linear-gradient(to '+dir+', '+color+a+') 0%, '+color+(a*.91)+') 12%, '+color+(a*.57)+') 23%, '+color+'0) 41%)';
 const layer=[side('right'),side('left'),side('right')+','+side('left'),'linear-gradient('+color+a+'),'+color+a+'))'];
 $('tint').style.background=layer[opt.side]+', rgba(6,15,38,'+opt.dim/100+')';
 for(const key in prefs)$(key).value=opt[key];
 if(trail.pin)trail.syncPinOptions();
 $('tone').value=opt.dim+'%';$('dark').value=opt.shade+'%';$('amount').value=opt.motion+'%';
 if(write)try{localStorage.setItem(saved,JSON.stringify(opt))}catch{}
 if(loaded&&opt.quality!==appliedQuality){
  fit();if(manual)still();clearTimeout(resizing);refreshSize();
 }
 if(loaded&&!displayOnly){chat.setMode();updateReadout();updateStation();if(paused)climate(0,true);modeSync();daily.readClock(true);
  if(trail.option!==opt.trips){
   trail.option=opt.trips;trail.held=0;trail.nextPlace=null;
   if(opt.trips===2||!road.on)trail.go('sea');
   else if(trail.place(road.state))trail.action(road.state);else trail.welcome();
  }
  trail.mark()}
 needsDraw=true;if(loaded)schedule();
}
for(const key in prefs)$(key).oninput=()=>{
 const displayOnly=key==='quality'||key==='fps';
 if(!displayOnly)daily.endTour();
 if(key==='mode'||key==='routine')daily.busyUntil=0;
 opt[key]=Number($(key).value);settings(true,displayOnly);
};
window.livelyPropertyListener=(key,value)=>{if(Object.hasOwn(prefs,key)){opt[key]=Number(value);settings(false,key==='quality'||key==='fps')}};
settings(false);
let box,scale=1,paint;
const sheets={bg:poster,whale:new Image(),land:new Image()},irisMap=new Image();
const tide=new Tide();
function fit(){
 const w=Math.max(1,Math.min(innerWidth,innerHeight*1672/941+2)),h=Math.max(1,innerHeight);
 const d=Math.min((devicePixelRatio||1)*(opt.quality===3?1.5:1),3840/w,2160/h);
 // 背景使用独立的物理像素密度。画面坐标、点按与图标避让仍由前景换算。
 const low=opt.quality===1?Math.min(d*.75,1440/w,810/h):d;
 for(const c of [field,surface]){
  const res=c===field?low:d,W=Math.max(1,Math.round(w*res)),H=Math.max(1,Math.round(h*res));
  c.style.width=w+'px';c.style.height=h+'px';
  if(c.width!==W)c.width=W;
  if(c.height!==H)c.height=H;
 }
 appliedQuality=opt.quality;
 $('qualitySize').textContent=field.width===surface.width?'渲染 '+surface.width+' × '+surface.height:
  '背景 '+field.width+' × '+field.height+'　前景 '+surface.width+' × '+surface.height;
 scale=Math.max(surface.width/1672,surface.height/941);
 const fx=surface.width/scale/1672,fy=surface.height/scale/941;
 const left=cap(Math.min(.92*(1-fx),.58-fx*.5),0,1-fx);
 box=[left,(1-fy)*.5,fx,fy];
 trail.syncBack();
 if(loaded){
  const L=box[0]*1672,W=box[2]*1672;
  if(visit.active){
   visit.goal=W<965?L+W/2:cap(visit.goal,L+Math.min(562,W*.49),L+W-Math.min(547,W*.46));
   visit.startX=road.inBounds(visit.startX);visit.tick(0);
  }else if(road.on){
   road.x=road.inBounds(road.x);
   if(road.target)road.target.x=road.inBounds(road.target.x);
   if(outing.active()){outing.origin.x=road.inBounds(outing.origin.x);outing.layout(road.state,road.age,road.age/road.wait)}
  }
 }
 needsDraw=true;
}
function draw(){
 const flow=opt.motion/100,frame=landscapeFrame();
 if(trail.seaChanged){trail.seaChanged=false;if(!trail.dry)trail.refreshSea()}
 trail.prepare(frame);paint(frame);
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,surface.width,surface.height);
 ctx.setTransform(scale,0,0,scale,-box[0]*1672*scale,-box[1]*941*scale);
 tide.overlay(ctx,irisMap,flow,frame.f);
 const weather=trail.weather();
 if(!trail.inside&&weather&&weather.snow+weather.rain>.012)window.precipitation(ctx,frame.t,weather,flow,tide.cursor);
 if(!road.away){
  if(visit.active)visit.draw(ctx);
  reaction.draw(ctx);
  trail.blend(ctx,true);
  if(!trail.front)chat.tick();
 }else if(tide.farewell)tide.bubbles(ctx);
 needsDraw=false;
}
function landscapeFrame(){
 return {box,scale:scale*field.width/surface.width,t:tide.landscape,flow:opt.motion/100*(1+atmo.rain*.45+atmo.calm*.17),rings:tide.rings,f:road.away?null:tide.companion()};
}
let last=0,stamp=0,raf=0;
// 按浏览器实际回调的节奏分频。每组取中位数，避免一次解码抖动拖慢之后的动画。
const fixedRates=[0,12,30,0,24,48];
const pacing={
 prev:0,samples:[],period:1000/60,
 observe(ms){
  const span=ms-this.prev;this.prev=ms;
  if(!last){this.samples.length=0;return}
  if(span<2||span>40)return;
  const a=this.samples;
  a.push(span);
  if(a.length<25)return;
  a.sort((x,y)=>x-y);
  const next=a[12];a.length=0;
  if(Math.abs(next-this.period)>.04*this.period)this.period=next;
 },
 due(ms){
  const on=road.on&&!visit.active;
  const sleeping=on&&road.state==='sleep'&&road.age>3&&road.wait-road.age>1.6;
  if(fixedRates[opt.fps]){
   // 60 Hz 屏幕绘制 48 帧时，个别帧要等两次刷新，保留这部分误差给下一帧。
   const span=1000/(opt.fps===1&&sleeping?8:fixedRates[opt.fps]);
   if(last&&!needsDraw&&ms-stamp<span-.65)return false;
   stamp=(!last||needsDraw||ms-stamp>=span*2)?ms:stamp+span;
   return true;
  }
  this.observe(ms);
  if(!last||needsDraw){stamp=ms;return true}
  const t=tide.t,blink=(!road.on||visit.stage==='front')&&(t-tide.blinkAt<.29||tide.nextBlink-t<.12);
  const moving=on&&(road.state==='run'||road.state==='fly'||road.state==='bounce'||road.state==='kite'||road.state==='umbrella'||
   outing.active()&&(road.age<.72||road.wait-road.age<.62));
  const near=visit.active&&(visit.stage!=='front'||t-visit.since<1.75||t-visit.touch<1.85);
  const fast=opt.fps===3||moving||near||blink||trail.fade||t-tide.cursor.time<2.7;
  // 144 Hz 时，日常每四次刷新画一帧，移动每两次，熟睡每十二次。
  const hz=1000/this.period;
  const divisor=fast?Math.max(Math.ceil(hz/76),Math.round(hz/60)):sleeping?Math.round(hz/12):Math.max(Math.ceil(hz/39),Math.round(hz/34));
  if(ms-last<(divisor-.42)*this.period)return false;
  stamp=ms;return true;
 }
};
// 普通桌面沿用显示器分频。工作时只为要画的帧预约回调，避免每秒空转 144 次。
let backgroundFps=0,slowTimer=0,boostUntil=0;
function cancelFrame(){
 if(raf)cancelAnimationFrame(raf);
 clearTimeout(slowTimer);raf=slowTimer=0;
 last=stamp=pacing.prev=0;pacing.samples.length=0;
}
function stopping(){return manual||document.hidden||globalThis.coveredByWork}
function wakePointer(){
 if(road.away||!backgroundFps||stopping()||paused)return;
 boostUntil=performance.now()+2700;
 if(slowTimer){clearTimeout(slowTimer);slowTimer=0;schedule()}
}
function schedule(){
 if(raf||slowTimer||stopping())return;
 raf=requestAnimationFrame(frame);
}
function frame(ms){
 raf=0;
 if(stopping())return;
 if(paused){if(needsDraw||trail.fade||tide.farewell)draw();return}
 // 桌宠外出时只画风景，不因鼠标经过或隐藏角色的动作提速。
 const budget=road.away?backgroundFps||10:backgroundFps;
 const slow=budget>0&&(road.away||ms>=boostUntil);
 if(slow||pacing.due(ms)){
  // 4 帧档也按真实时间推进。完全遮挡时清空时钟，返回后不补画过去的帧。
  const lapse=last?Math.max(0,Math.min(slow?.36:.12,(ms-last)/1000)):0;
  last=ms;
  climate(lapse);tide.tick(lapse,opt.motion/100);road.tick(lapse);draw();
 }
 if(slow){
  const fps=opt.fps===1&&road.state==='sleep'?Math.min(8,budget):budget;
  const delay=1000/fps-(performance.now()-ms)-Math.min(pacing.period*.5,9);
  slowTimer=setTimeout(()=>{slowTimer=0;schedule()},Math.max(1,delay));
 }else schedule();
}
const coords=e=>{
 const b=surface.getBoundingClientRect();
 return [(box[0]+box[2]*(e.clientX-b.left)/b.width)*1672,(box[1]+box[3]*(e.clientY-b.top)/b.height)*941];
};
let hideAt,hideHint;
function hideMenu(){if(audition)quiet();menu.hidden=true;knob.setAttribute('aria-expanded','false');knob.classList.remove('near')}
function toggle(){
 if(!menu.hidden){hideMenu();return}
 chat.hide();daily.readClock(true);menu.hidden=false;knob.classList.add('near');knob.setAttribute('aria-expanded','true');
}
function notice(text){msg.textContent=text;msg.hidden=false;clearTimeout(hideHint);hideHint=setTimeout(()=>msg.hidden=true,2100)}
function pause(){paused=!paused;if(paused){quiet();chat.hide();readBubble.toggle(false)}$('pause').textContent=paused?'继续':'暂停';window.petPauseChanged?.(paused);last=stamp=0;schedule()}
async function fullscreen(){
 hideMenu();
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('可按 F11 切换全屏')}
}
trail.init();wireVoice();diary.init();readBubble.init();chat.init();
$('showDay').onclick=()=>daily.startTour();
$('stopDay').onclick=()=>daily.endTour();
for(const button of document.querySelectorAll('[data-act]'))button.onclick=()=>{
 if(!loaded)return;
 const act=button.dataset.act;
 if(trail.nextPlace?.id!==act){trail.nextPlace=null;trail.held=0}
 daily.user(act==='home'?75:36);
 if(paused)pause();
 if(act==='home'&&trail.pin){trail.pinTo('poster');hideMenu();return}
 if(act==='home'){visit.reset();opt.mode=0;road.leave();settings();hideMenu();return}
 if(act==='close'){callNear();return}
 if(!trail.pin&&(opt.mode===2||opt.mode===3)){opt.mode=0;settings()}
 visit.next=tide.t+95;
 const play=()=>{
  if(act==='run'){road.lastAction=tide.t;road.go(road.x>840?390:1280,818,'wave')}
  else road.play(act);
 };
 if(visit.active)visit.exit(play);else play();
 hideMenu();
};
scene.addEventListener('mousemove',e=>{
 if(!loaded||road.away)return;
 const hot=safeUI.hot;
 if((hot&&Math.abs(e.clientX-hot[0])<70&&Math.abs(e.clientY-hot[1])<65)||(e.clientX>innerWidth-118&&e.clientY<105)){
  knob.classList.add('near');clearTimeout(hideAt);
  hideAt=setTimeout(()=>{if(menu.hidden)knob.classList.remove('near')},2150);
 }
 if(!paused){wakePointer();const [x,y]=coords(e);tide.move(x,y);tide.hover(x,y);visit.pet(x,y)}
});
scene.addEventListener('touchmove',e=>{if(loaded&&!paused&&!road.away)tide.move(...coords(e.touches[0]))},{passive:true});
knob.onclick=toggle;$('expand').onclick=fullscreen;$('pause').onclick=pause;
$('reset').onclick=()=>{setTapVoice(false);readBubble.toggle(false);chat.hide();daily.endTour();daily.busyUntil=0;daily.done='';trail.savePin('');opt={...prefs};visit.reset(1.65);liveMode=-1;road.leave();updateVoice(false);settings();schedule()};
window.addEventListener('keydown',e=>{
 if(road.away||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
 if(e.key!=='Escape'&&e.target.id==='myLine')return;
 if(e.code==='KeyB'&&loaded){chat.ask();return}
 if(e.key==='Escape'){hideMenu();daily.endTour();readBubble.toggle(false);chat.hide()}
 if(e.code==='KeyH')toggle();
 if(e.code==='KeyC'&&loaded)callNear();
 if(e.code==='KeyR')document.querySelector('[data-act="home"]').click();
 if(/^(INPUT|BUTTON|SELECT)$/.test(e.target.tagName))return;
 if(e.code==='Space'){pause();notice(paused?'已暂停 · 按空格继续':'已继续')}
 if(e.code==='KeyF')fullscreen();
});
document.addEventListener('visibilitychange',()=>{cancelFrame();if(loaded)schedule()});
// 显卡上下文丢失时清掉最后一帧的角色，外出期间也不能回退到有人物的海报。
function still(){
 field.hidden=true;poster.hidden=road.away;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,surface.width,surface.height);
 if(road.away&&loaded){
  trail.syncBack();
  ctx.setTransform(scale,0,0,scale,-box[0]*1672*scale,-box[1]*941*scale);
  ctx.drawImage(trail.background(),trail.offset,0,1672,941);
 }
}
field.addEventListener('webglcontextlost',e=>{e.preventDefault();manual=true;cancelFrame();still()});
field.addEventListener('webglcontextrestored',()=>{paint=renderer(field,sheets);if(paint.background)paint.background(trail.background());manual=false;field.hidden=false;poster.hidden=true;needsDraw=true;schedule()});
let resizing,queuedPose=null,loadingWidth=0,resizeTicket=0;
window.addEventListener('resize',()=>{if(loaded){fit();if(manual)still();schedule();clearTimeout(resizing);resizing=setTimeout(refreshSize,230)}});
const desired=()=>opt.quality===1?1920:opt.quality>=2||Math.max(innerWidth,innerHeight*16/9)*(devicePixelRatio||1)>1960?3840:1920;
// 背景和动作可能需要不同的解码比例。先留住正在播放的姿势，等新图集就绪后再替换。
async function refreshPose(){
 if(queuedPose){
  queuedPose.gone=true;queuedPose.img?.close?.();queuedPose.img=null;queuedPose=null;
 }
 const current=outing.item;
 if(!current||!outing.active())return;
 const next=outing.fetch(outing.key,true);
 if(next===current)return;
 queuedPose=next;
 await next.promise;
 if(queuedPose!==next)return;
 queuedPose=null;
 if(!next.ok||current!==outing.item){next.gone=true;next.img?.close?.();return}
 outing.release();outing.item=next;
 needsDraw=true;schedule();
}
async function refreshSize(){
 const width=desired();trail.go(trail.goal);
 refreshPose();
 if(loadingWidth===width||(!loadingWidth&&poster.naturalWidth===width))return;
 const ticket=++resizeTicket;loadingWidth=width;
 poster.src=atlas['sea'+width];emptySea.src=atlas['open'+width];
 const next=new Image();next.src=width>1920?atlas.high:atlas.near;
 try{await Promise.all([poster.decode(),emptySea.decode(),next.decode()])}
 catch{if(ticket===resizeTicket){loadingWidth=0;notice('画质切换未完成，请重新选择画质')}return}
 if(ticket!==resizeTicket)return;
 loadingWidth=0;
 portrait=next;
 // 只在海边刷新海面，其他场景由 trail.go 管理。宽屏边缘沿用最新贴图。
 if(!trail.dry){
  if(!manual&&paint.background)paint.background(trail.background());
  $('back').dataset.tag='';trail.syncBack();
 }
 if(manual)still();
 needsDraw=true;schedule();
}
async function init(){
 const startWidth=desired();
 poster.src=atlas['sea'+startWidth];sheets.whale.src=atlas.whale;sheets.land.src=atlas.land;irisMap.src=atlas.eyes;
 poses.src=atlas.poses;emptySea.src=atlas['open'+startWidth];reaction.art.src=atlas.reactions;
 stepsArt.src=atlas.front;portrait.src=startWidth>1920?atlas.high:atlas.near;coastMap.src=atlas.coasts;
 await Promise.all([poster,sheets.whale,sheets.land,irisMap,poses,emptySea,stepsArt,portrait,coastMap,reaction.art].map(i=>i.decode()));
 fit();paint=renderer(field,sheets);
 loaded=true;trail.option=opt.trips;daily.readClock(true);climate(0,true);startWeather();modeSync();tide.tick(0,opt.motion/100);road.tick(0);
 if(startWidth!==desired())refreshSize();
 await trail.ready;draw();poster.hidden=true;
 document.body.dataset.ready='1';schedule();
}
init().catch(err=>{console.error(err);field.hidden=surface.hidden=true;poster.hidden=false;notice('动效加载失败，暂时显示静态原画')});
