// WebView2 仅接收本地播放器的桌面状态，不读应用名称或个人桌面内容。
(()=>{
 const bridge=window.chrome?.webview;
 if(!bridge)return;
 const send=msg=>bridge.postMessage(msg);
 function hush(){cancelHold();updateVoice(false);readBubble.toggle(false)}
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
  edit(){done.hidden=false;layout();if(menu.hidden)toggle()},
  back(){done.hidden=true;layout();hideMenu();if(diary.visible)diary.close();hush()},
  mute(){hush();setTapVoice(false)},focuslost:hush,cancel:cancelHold,ask(){chat.ask(true)},pause,
  cover(){hush();window.coveredByWork=true;last=stamp=0},
  uncover(){if(!window.coveredByWork)return;window.coveredByWork=false;last=stamp=0;daily.readClock(true);updateStation();schedule()},
  tour(){if(daily.tour)daily.endTour();else daily.startTour()},
  near(){callNear()}
 };
 bridge.addEventListener('message',e=>{
  const msg=e.data;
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
