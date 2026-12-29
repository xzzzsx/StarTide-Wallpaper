// WebView2 仅接收本地播放器的桌面状态，不读应用名称或个人桌面内容。
(()=>{
 const bridge=window.chrome?.webview;
 if(!bridge)return;
 const send=msg=>bridge.postMessage(msg);
 window.petPauseChanged=value=>send(value?'petpause':'petresume');
 // 等本机播放器报告可见状态再启动天气定时器。浏览器单文件版直接启动。
 window.waitForDesk=true;
 let hiddenSince=0;
 function power(fps){
  const first=!!window.waitForDesk,was=!!window.coveredByWork,hide=fps<0;
  window.waitForDesk=false;
  if(!first&&was===hide&&backgroundFps===Math.max(0,fps))return;
  window.coveredByWork=hide;backgroundFps=Math.max(0,fps);
  cancelFrame();boostUntil=0;
  if(hide){hiddenSince=Date.now();hush();syncWeather();globalThis.releaseSceneLight?.();return}
  if(first||was){
   if(was&&Date.now()-hiddenSince>8000){
    chat.hide();daily.pending=null;
    if(!daily.tour)chat.delay();
   }
   daily.readClock(true);climate(0,true);syncWeather();
  }
  needsDraw=true;schedule();
 }
 let pressedButton=null;
 const counts=window.deskCounts=[0,0,0];
 function cancelDesk(){pressedButton=null;cancelHold()}
 function hush(){cancelDesk();updateVoice(false);readBubble.toggle(false)}
 // 只处理播放器已确认落在桌面空白区域的左键。设置窗口和浏览器仍走原生事件。
 function deskButton(msg){
  const values=msg.slice(5).split(',').map(Number);
  const [down,x,y,w,h]=values;
  if(values.length!==5||!values.every(Number.isSafeInteger)||(down!==0&&down!==1)||
     x<0||y<0||x>=w||y>=h||!done.hidden||!loaded||road.away||
     window.coveredByWork||document.hidden||!menu.hidden||diary.visible){cancelDesk();return}
  const clientX=x*innerWidth/w,clientY=y*innerHeight/h;
  const e={button:0,isPrimary:true,pointerId:1,clientX,clientY};
  const el=document.elementFromPoint(clientX,clientY);
  const button=el?.closest('button');
  if(down){
   cancelDesk();counts[0]++;
   if(button){
    if(button===knob||button===$('stopDay')||button===$('speechLine')||button===$('speakBubble')){
     pressedButton=button;
     if(chat.shown&&!daily.tour)chat.until=Math.max(chat.until,tide.t+2);
    }
   }else if(scene.contains(el))interact(e);
   return;
  }
  counts[1]++;
  const held=pressedButton;pressedButton=null;
  if(held){if(held===button)held.click();return}
  if(finishTap(e))counts[2]++;
 }
 // 只在空闲时沿最近的屏幕边缘跑回来。吃饭、睡觉、预览和点选动作接着原来的进度。
 let awaySince=0,lastHello=-Infinity,rim=0;
 function welcome(now,edge){
  if(now-awaySince<1200||now-lastHello<12000||paused||stopping()||
     daily.tour||daily.asleep||daily.busyUntil>tide.t||!menu.hidden||diary.visible)return;
  if(visit.active){
   if(visit.stage!=='front')return;
   visit.since=tide.t;
  }else if(!road.on){
   tide.happyAt=tide.t;
  }else{
   if(road.target||reaction.posed()||!['stand','wave'].includes(road.state))return;
   const left=box[0]*1672,width=box[2]*1672,goal=road.x;
   road.x=(edge?edge<0:goal<left+width/2)?left-110:left+width+110;
   road.fish={...tide.f,x:road.x,y:road.base-290,s:.55};
   road.go(goal,road.base,'wave');road.target.fromEdge=true;
  }
  lastHello=now;
 }
 function transfer(away,greet=true){
  const edge=rim;rim=0;
  if(road.away===away)return;
  const now=performance.now();
  const animate=loaded&&greet&&!paused&&!stopping()&&opt.motion>0;
  tide.farewell=null;
  // 先取还没有角色的风景，再切回原画或恢复作息，避免把上一帧的人物也带回来。
  if(animate&&!away&&now-awaySince>250&&!trail.seaChanged&&!trail.pending){
   trail.capture(landscapeFrame(),true);
  }
  road.away=away;
  cancelFrame();boostUntil=0;needsDraw=true;
  // 原画海面自带人物。完全遮挡时只标记，等恢复可见再上传贴图。
  if(!road.on&&!trail.dry)trail.seaChanged=true;
  knob.style.visibility=away?'hidden':'';
  $('daytrip').hidden=away||!daily.tour;
  if(away){
   if(animate)tide.depart(edge);
   awaySince=now;hush();chat.hide();hideMenu();msg.hidden=true;
   if(diary.visible)diary.close();
   trail.release();tide.cursor.time=-60;tide.leadX=tide.leadY=0;
   tide.rings.length=tide.dots.length=tide.comets.length=0;
   reaction.puffs.length=visit.sprays.length=0;
  }else if(loaded){
   daily.readClock(true);
   if(daily.tour)safeUI.tour();
   if(animate)welcome(now,edge);
  }
  if(manual)still();
  if(loaded)schedule();
 }
 const done=document.createElement('button');
 done.textContent='完成设置 · 返回桌面';done.hidden=true;
 done.style.cssText='position:fixed;z-index:20;top:16px;left:50%;transform:translateX(-50%);color:white;font-weight:600;padding:10px 20px;border-radius:25px;background:#122751e6;box-shadow:0 3px 16px #1024513d';
 done.onclick=()=>send('done');document.body.appendChild(done);
 $('expand').hidden=true;
 knob.onclick=()=>{if(done.hidden)send('edit');else toggle()};
 addEventListener('keydown',e=>{if(!done.hidden&&e.key==='Escape'&&!diary.visible)send('done')});
 // 切回桌面前先结束预览。只有用户手动打开的按钮才允许声音。
 // 原生层仅提供本机主屏的尺寸、工作区和图标矩形。这里换算成浏览器逻辑像素，兼容非整数缩放。
 let lastMap;
 function layout(){
  const desk=done.hidden;
  document.documentElement.classList.toggle('onDesk',desk);
  if(!desk){chat.setObstacles([]);return}
  for(const btn of [knob,$('speechLine'),$('speakBubble')])btn.removeAttribute('title');
  if(!lastMap){
   const side=opt.side,edge=innerWidth*.28;
   const rects=[];
   if(side===0||side===2)rects.push([0,0,edge,innerHeight]);
   if(side===1||side===2)rects.push([innerWidth-edge,0,edge,innerHeight]);
   chat.setObstacles(rects,[0,0,innerWidth,innerHeight-54],true);return;
  }
  const [w,h,L,T,R,B,...icons]=lastMap;
  const dx=innerWidth/w,dy=innerHeight/h;
  document.documentElement.style.setProperty('--bottom-safe',Math.ceil(innerHeight-B*dy)+'px');
  chat.setObstacles(icons.map(([x,y,a,b])=>[x*dx,y*dy,a*dx,b*dy]),[L*dx,T*dy,R*dx,B*dy],true);
 }
 layout();
 addEventListener('resize',layout);
 chat.onShow=()=>{if(done.hidden)send('icons')};
 const dispatch={
  'petrim:left'(){rim=-1},'petrim:right'(){rim=1},
  petout(){transfer(true)},pethome(){transfer(false)},
  edit(){cancelDesk();transfer(false,false);done.hidden=false;layout();if(menu.hidden)toggle()},
  back(){done.hidden=true;layout();hideMenu();if(diary.visible)diary.close();hush()},
  mute(){hush();setTapVoice(false)},focuslost:hush,cancel:cancelDesk,ask(){chat.ask(true)},pause,
  cover(){power(-1)},uncover(){power(0)},work(){power(10)},sliver(){power(4)},
  tour(){if(road.away)return;if(daily.tour)daily.endTour();else daily.startTour()},
  near(){if(!road.away)callNear()}
 };
 bridge.addEventListener('message',e=>{
  const msg=e.data;
  if(typeof msg==='string'&&msg.startsWith('desk:')){deskButton(msg);return}
  if(typeof msg==='string'&&msg.startsWith('icons:')){
   lastMap=JSON.parse(msg.slice(6));layout();return;
  }
  if(Object.hasOwn(dispatch,msg))dispatch[msg]();
 });
 let count=0;
 const check=()=>{if(!loaded||!document.body.dataset.ready){if(++count<200)setTimeout(check,80);else send('failed');return}
  send('ready');};
 check();
})();
