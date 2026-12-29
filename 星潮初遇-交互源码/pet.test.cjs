// 不启动播放器、不联网。使用真实的消息桥、角色计时、帧循环及二维绘制路径。
const assert=require('node:assert/strict'),fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const main=read('main');
const run=new Function('assert',`
 let now=1000,rafTask,timer,receive,actors=0,frames=0;
 const performance={now:()=>now},Date={now:()=>now};
 const requestAnimationFrame=fn=>{assert(!rafTask);rafTask=fn;return 1};
 const cancelAnimationFrame=()=>{rafTask=null};
 const setTimeout=(fn,ms)=>{assert(!timer);timer={fn,at:now+ms};return 2};
 const clearTimeout=id=>{if(id===2)timer=null};
 const advance=ms=>{
  const end=now+ms;
  while(now<end){
   now+=1000/144;
   if(timer&&now>=timer.at){const task=timer;timer=null;task.fn()}
   if(rafTask){const task=rafTask;rafTask=null;task(now)}
  }
 };
 const events=[];
 const bridge={addEventListener(_,fn){receive=fn},postMessage(msg){events.push(msg)}};
 const send=data=>receive({data});
 const window={chrome:{webview:bridge},drawEyes:actor},globalThis=window;
 const element=()=>({style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},hidden:true,
  hasAttribute(k){return !!this[k]},removeAttribute(k){delete this[k]},setAttribute(){}});
 const context=canvas=>({canvas,save(){},restore(){},clearRect(){},setTransform(){},drawImage(img){this.image=img}});
 const document={body:{dataset:{ready:'1'},appendChild(){}},documentElement:element(),querySelectorAll:()=>[],
  createElement:name=>name==='canvas'?{getContext(){return context(this)}}:element()};
 const nodes={},$=id=>nodes[id]??=element(),knob=$('knob'),menu=$('menu'),msg=$('msg'),poster=$('poster');
 const field=$('ocean'),surface=$('spark'),ctx=context(surface),atlas={};
 field.width=surface.width=3840;field.height=surface.height=2160;
 const innerWidth=2400,innerHeight=941,scale=1,box=[0,0,1,1],irisMap={},Image=class{};
 const atmo={rain:0,snow:0,cloud:0,night:0,sunset:0},nowScene=atmo,opt={fps:0,motion:87,mode:2},desired=()=>1920;
 const diary={visible:false},daily={tick(){},observe(){},readClock(){},status(){},busyUntil:0},safeUI={tour(){}};
 const reaction={puffs:[],posed:()=>false,cancelPose(){},draw:actor};
 const visit={active:false,stage:'away',sprays:[],hit(){return ''},tick(){return this.active},draw:actor};
 const outing={active:()=>false,release(){},spec:{}},readBubble={toggle(on){assert(!on)},stop(){}};
 const port={draw(){}},placeFX={draw(){}};
 const loaded=true;let manual=false,paused=false,needsDraw=true;
 function actor(){assert(!road.away,'外出时仍在画角色或处理气泡');actors++}
 function sky(g,t,f){if(road.away)assert.equal(f,null)}
 function addEventListener(){} function climate(){} function syncWeather(){} function wave(){} function fleck(){}
 `+[
  read('light').split('const radiance')[0],read('trail'),read('motion'),read('roam'),read('voice'),read('chatter'),read('speech'),
  read('engine').slice(read('engine').indexOf('function flat(')),
  main.slice(main.indexOf('function draw()'),main.indexOf('async function fullscreen()')),
  main.slice(main.indexOf('function still()'),main.indexOf("field.addEventListener('webglcontextlost'"))
 ].join('\n;\n')+`
 const tide=new Tide(),whale={},canvas={getContext:()=>({
  setTransform(){},fillRect(){},translate(){},rotate(){},scale(){},
  drawImage(image){if(image===whale)actor();else assert.equal(image,trail.background())}
 })};
 poster.src='原画';emptySea.src='空海面';surface.style.width='1672px';
 const flatPaint=flat(canvas,{whale});
 let uploaded=poster;
 function paint(frame){
  frames++;assert.equal(uploaded,trail.background());if(road.away)assert.equal(frame.f,null);flatPaint(frame);
 }
 paint.background=image=>{uploaded=image};
 road.draw=actor;chat.tick=actor;chat.setObstacles=()=>{};chat.el=$('speech');chat.shown=true;
 `+read('desktop')+`
 send('uncover');advance(20);assert(actors>0);
 assert.equal(targetAt(1000,180),'poster');
 press={id:1};talkAllowed=true;trail.fade={};tide.rings.push({});reaction.puffs.push({});
 send('petrim:left');send('petout');send('petout');send('sliver');send('ask');chat.show(['嗨','回来啦']);
 assert(tide.farewell.length<=11&&tide.farewell.every(o=>o.vx<0),'气泡应朝左侧飘散');
 assert(!press&&!talkAllowed&&!chat.shown&&!trail.fade&&!tide.rings.length&&!reaction.puffs.length);
 assert.equal(targetAt(1000,180),'');interact({isPrimary:true,button:0});assert(!press);
 const before=tide.t,count=frames;
 wakePointer();advance(5000);
 assert(Math.abs(frames-count-20)<=2,'露出少量壁纸时应保持每秒 4 帧');
 assert.equal(tide.t,before);assert(tide.landscape-before>4.5);assert(!tide.farewell);
 assert.equal(uploaded,emptySea);assert.equal($('back').src,emptySea.src);
 send('cover');const stop=frames;advance(13000);assert.equal(frames,stop);
 send('pause');send('pethome');send('uncover');advance(300);
 assert.equal(frames,stop+1);assert.equal(uploaded,poster);assert.equal($('back').src,poster.src);
 assert(paused&&!timer&&!rafTask&&!trail.fade&&!tide.farewell);
 send('petout');advance(30);assert.equal(uploaded,emptySea);
 manual=true;still();assert(poster.hidden&&ctx.image===emptySea);
 send('pethome');assert(!poster.hidden);manual=false;
 send('pause');opt.mode=1;road.on=true;road.state='sleep';road.age=4;road.wait=Infinity;
 daily.asleep=true;trail.key='bedroom';uploaded=trail.item={};
 send('petout');const roomFrames=frames;advance(2000);send('pethome');
 assert(Math.abs(frames-roomFrames-20)<=2,'外出时普通桌面应按每秒 10 帧画风景');
 assert.equal(road.state,'sleep');assert.equal(road.age,4);assert.equal(road.wait,Infinity);
 assert(trail.front&&trail.fade.width===1280,'熟睡回家也应从无人风景渐显');
 advance(260);assert(ctx.image===trail.fade&&ctx.globalAlpha>.25&&ctx.globalAlpha<.85);
 advance(420);assert(!trail.fade&&!trail.front);
 daily.asleep=false;daily.tour={index:3};visit.active=true;visit.stage='front';
 send('petout');send('near');send('tour');advance(1800);assert($('daytrip').hidden);
 send('pethome');advance(20);assert(!$('daytrip').hidden&&visit.active&&daily.tour.index===3);
 visit.active=false;visit.stage='away';daily.tour=null;road.state='stand';
 const goal=road.x;
 send('petout');advance(2000);send('pethome');send('pethome');
 assert(road.target.fromEdge&&road.x>1672);advance(2200);
 assert.equal(road.state,'wave');assert.equal(road.x,goal);
 send('petout');advance(1600);send('pethome');assert(!road.target,'不应频繁打断动作');
 send('petout');advance(12500);send('petrim:left');send('pethome');
 assert(road.target.fromEdge&&road.x<0);advance(2800);
 send('work');trail.pending={key:'kitchen',img:{},width:1920};advance(150);
 const first=trail.fade;assert(first&&first.width===896&&!trail.front);
 trail.pending={key:'sunroom',img:{},width:1920};advance(130);
 assert(trail.fade!==first&&first.width===1,'连续换景需释放旧截帧');
 advance(1300);assert(!trail.fade);
 for(let n=0;n<40;n++){send('petout');send('cover');send('pethome');send('work')}
 send('petout');send('edit');assert(!road.away&&!menu.hidden);send('back');assert(menu.hidden);
 assert.deepEqual(events,['ready','petpause','petresume']);
 const scene={contains:el=>el===surface};
 surface.closest=()=>null;
 surface.getBoundingClientRect=()=>({left:0,top:0,width:innerWidth,height:innerHeight});
 document.elementFromPoint=()=>surface;
 let responses=0;
 reaction.part=()=> 'face';reaction.play=()=>responses++;
 visit.active=false;visit.stage='away';road.on=false;daily.tour=null;paused=false;
 const down='desk:1,1150,207,1920,1080',up='desk:0,1150,207,1920,1080';
 send(down);assert.equal(press.kind,'poster');assert(Math.abs(press.x-1001.46)<1);
 send(up);send(up);assert.equal(responses,1);
 for(const stop of ['cancel','focuslost','cover','petout','desk:0,1270,207,1920,1080','desk:0,0,0,0,0']){
  send(down);send(stop);send('uncover');send('pethome');send(up);assert.equal(responses,1,stop);
 }
 let spoke=0;const speak=$('speakBubble');speak.closest=()=>speak;speak.click=()=>spoke++;
 document.elementFromPoint=()=>speak;
 send(down);send('cancel');send(up);assert.equal(spoke,0);
 send(down);send(up);assert.equal(spoke,1);assert.equal(responses,1);
 assert.equal(window.deskCounts[2],1);
 console.log('桌宠互斥、原画与宽屏、静音、误点、低帧率、遮挡、暂停、近景、作息、定向回家、气泡及换景渐变通过。');
`);
run(assert);
