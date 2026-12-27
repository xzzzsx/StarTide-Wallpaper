// 长按与定时朗读默认关闭，不调用麦克风。
let talkAllowed=false,nowAudio=null,voiceIndex=0,holdTimer=0,press=null,stopAt=0;
const speakKeys=['click2','idle5','click4','idle3','lore8','greet3','think1','greet2'];
// 试听不会改变长按或自动朗读的开关，也不会与当前语音重叠。
let audition=null;
function quiet(){
 if(audition){audition.setAttribute('aria-pressed','false');audition=null;$('lineSub').textContent='选一句听听她的语气'}
 if(nowAudio){nowAudio.pause();nowAudio.removeAttribute('src');nowAudio=null}
 clearTimeout(stopAt);$('talk').hidden=true;$('listen').textContent='试听一句';
}
function updateVoice(enable){
 talkAllowed=enable;quiet();
 $('allow').textContent=enable?'长按有声 · 关闭':'开启长按语音';
 $('allow').setAttribute('aria-pressed',String(enable));
 $('voiceNote').textContent=enable?'长按手掌、角色或小鲸 0.9 秒才播放。':'长按只显示字幕。可单独开启长按语音。';
}
function lineOnce(preview=false){
 chat.hide();
 if(audition)quiet();else if(nowAudio){quiet();return}
 const id=road.on&&road.state==='rice'?'eat1':road.on&&['sleep','rest'].includes(road.state)?'sleep1':road.on&&road.state==='fly'?'drag1':speakKeys[voiceIndex++%speakKeys.length];
 const o=voices[id];if(!o)return;
 const b=$('talk');b.textContent=o.line;b.hidden=false;
 const x=visit.active?514:road.on?road.x:(tide.f.x||705),y=visit.active?376:road.on?road.y-road.scale*300:tide.f.y-113;
 b.style.left=cap((x/1672-box[0])/box[2]*100,21,78)+'%';
 b.style.top=cap((y/941-box[1])/box[3]*100,10,84)+'%';
 clearTimeout(stopAt);stopAt=setTimeout(quiet,preview||talkAllowed?8000:4200);
 if(!preview&&!talkAllowed)return;
 const player=new Audio(atlas[o.asset]);nowAudio=player;
 player.volume=Number($('level').value)/100;
 $('listen').textContent='立即停止';
 player.onended=()=>{if(nowAudio===player)quiet()};
 player.onerror=()=>{if(nowAudio===player){quiet();notice('当前环境未能播放音频')}};
 player.play().catch(()=>{if(nowAudio===player){quiet();notice('播放器阻止了声音，可在浏览器里点试听')}});
}
function cancelHold(){
 clearTimeout(holdTimer);press=null;
}
// 点按配音只在本次运行中启用。重新打开时一律静音，忽略旧版保存的开关。
let tapVoice=false;
function setTapVoice(on){
 tapVoice=!!on;
 const el=$('tapVoice');
 el.setAttribute('aria-pressed',String(tapVoice));
 el.textContent=tapVoice?'点她说话 · 已开':'点她说话 · 已关';
 if(!tapVoice)readBubble.stop();
}
// 以按下时的角色为准。即使她在走动，也不把一次点按当成点了身后的地面。
function targetAt(x,y){
 const close=visit.hit(x,y);
 if(close)return close;
 const f=tide.companion();
 if(f.s>0&&((x-f.x+18*f.s)/(113*f.s))**2+((y-f.y+15*f.s)/(85*f.s))**2<1)return 'whale';
 if(visit.active){
  if(visit.stage!=='front'){
   const h=visit.height;
   if(Math.abs(x-road.x)<h*.41&&y>visit.footY-h*1.04&&y<visit.footY+h*.04)return 'walk';
  }
  return '';
 }
 if(road.on)return road.hit(x,y)?'actor':'';
 // 原画的脸、裙摆、头发、手和双腿，不扩大到左侧桌面空白。
 const oval=(u,v,w,h)=>((x-u)/w)**2+((y-v)/h)**2<=1;
 return oval(997,181,157,157)||oval(1180,221,219,110)||oval(972,320,208,59)||
  oval(1094,426,167,187)||oval(1100,540,272,145)||oval(992,752,56,146)||oval(1218,726,43,63)?'poster':'';
}
function interact(e){
 if(!loaded||e.button!==0||!e.isPrimary||window.coveredByWork)return;
 cancelHold();
 if(!menu.hidden){hideMenu();return}
 if(!msg.hidden)msg.hidden=true;
 if(paused||diary.visible)return;
 const [x,y]=coords(e),kind=targetAt(x,y);
 press={id:e.pointerId,mx:e.clientX,my:e.clientY,doTap:true,x,y,kind};
 if(kind&&!daily.tour)holdTimer=setTimeout(()=>{
  if(press&&!document.hidden&&!window.coveredByWork&&!paused){
   press.doTap=false;lineOnce(false);
  }
 },900);
}
function tapGround(x,y){
 if(daily.tour){daily.endTour();return}
 if(!visit.active)visit.next=tide.t+95;
 if(!visit.active&&outing.pop(x,y))return;
 if(!trail.dry&&port.hit(x,y)){port.react()}
 else if(!visit.active&&trail.dry&&placeFX.press(x,y))return;
 else if(opt.mode!==2&&y>835&&!visit.active){callNear(x)}
 else if(visit.active){
  if(opt.mode===3||visit.stage!=='front'){twinkle(x,y);return}
  visit.exit(()=>{road.tap(x,y);if(y>=616)tide.ring(x,y,206)});
 }else if(opt.mode===2)tide.click(x,y);
 else{
  daily.user();if(y>616)tide.click(x,y);else{tide.move(x,y);twinkle(x,y)}
  road.tap(x,y);
 }
}
function finishTap(e){
 const hit=press;
 if(!hit||hit.id!==e.pointerId)return;
 cancelHold();
 if(!hit.doTap||paused||document.hidden||window.coveredByWork||diary.visible||!menu.hidden||
    e.button!==0||e.clientX<0||e.clientY<0||e.clientX>=innerWidth||e.clientY>=innerHeight||
    Math.hypot(e.clientX-hit.mx,e.clientY-hit.my)>14)return;
 const {x,y,kind}=hit;
 if(!kind){tapGround(x,y);return}
 tide.move(x,y);
 let key=kind==='whale'?'hug':'close';
 if(daily.tour){
  // 看她的一天仍按原进度播放，不让一次点按把演示关掉。
  if(kind==='actor')key=road.state;
  if(key==='rice')outing.react(x,y);
  twinkle(x,y);
 }else if(visit.active){
  if(visit.stage==='front'){
   const part=kind==='walk'||kind==='whale'?'face':kind;
   visit.greet(part,x,y);
   if(part==='palm'||part==='pat')key=part;
   if(kind==='whale')twinkle(x,y);
  }else twinkle(x,y);
 }else if(!road.on){
  tide.click(x,y);twinkle(x,y);
 }else{
  daily.user();
  if(kind==='whale')road.play('hug');
  else road.tap(x,y,true);
  key=road.state;twinkle(x,y);
 }
 chat.respond(key);
}
function hearSample(button){
 const same=audition===button;
 quiet();readBubble.stop();cancelHold();
 if(same||document.hidden||window.coveredByWork)return;
 audition=button;button.setAttribute('aria-pressed','true');
 const k=Number(button.dataset.clip);
 $('lineSub').textContent=Object.keys(bubbleIndex).find(line=>bubbleIndex[line]===k);
 const clip=nowAudio=new Audio(atlas['say'+k]);
 clip.volume=Number($('level').value)/100;
 clip.onended=()=>{if(nowAudio===clip)quiet()};
 const error=()=>{if(nowAudio===clip){quiet();$('lineSub').textContent='无法试听，请检查播放器'}};
 clip.onerror=error;clip.play().catch(error);
}
function wireVoice(){
 setTapVoice(false);
 $('tapVoice').onclick=()=>setTapVoice(!tapVoice);
 for(const button of $('tones').querySelectorAll('button'))button.onclick=()=>hearSample(button);
 $('voiceOptions').addEventListener('toggle',()=>{if(!$('voiceOptions').open&&nowAudio)quiet()});
 $('allow').onclick=()=>updateVoice(!talkAllowed);
 $('listen').onclick=()=>lineOnce(true);
 $('level').oninput=()=>{if(nowAudio)nowAudio.volume=Number($('level').value)/100;if(readBubble.player)readBubble.player.volume=Number($('level').value)/100;$('vlevel').textContent=$('level').value+'%'};
 updateVoice(false);
 scene.addEventListener('pointerdown',interact);
 window.addEventListener('pointercancel',cancelHold);
 window.addEventListener('pointerup',finishTap);
 window.addEventListener('pointermove',e=>{
  if(press&&press.id===e.pointerId&&Math.hypot(e.clientX-press.mx,e.clientY-press.my)>14)cancelHold();
 });
 window.addEventListener('blur',()=>{cancelHold();quiet()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelHold();updateVoice(false)}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){cancelHold();updateVoice(false)}});
}
