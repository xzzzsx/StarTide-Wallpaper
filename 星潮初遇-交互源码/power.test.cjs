// 从实际的桌面消息和帧循环提取逻辑，用虚拟时钟检查切档、交互和后台停绘。
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const main=read('main.js'),desk=read('desktop.js');
const frames=main.slice(main.indexOf('let last=0,stamp=0,raf=0;'),main.indexOf('const coords='));
const levels=desk.slice(desk.indexOf(' window.waitForDesk=true;'),desk.indexOf(' function hush()'));
const run=new Function('assert',`
 const window={},globalThis=window,document={hidden:false},opt={fps:0,motion:87},manual=false;
 let now=1000,rafTask=null,timer=null,seq=0,renders=0,paused=false,needsDraw=false;
 const performance={now:()=>now}, Date={now:()=>now};
 const requestAnimationFrame=fn=>{assert(!rafTask);rafTask=fn;return ++seq};
 const cancelAnimationFrame=()=>{rafTask=null};
 const setTimeout=(fn,ms)=>{assert(!timer);timer={fn,when:now+ms};return ++seq};
 const clearTimeout=()=>{timer=null};
 const tide={t:0,cursor:{time:-100},tick(dt){this.t+=dt},nextBlink:999,blinkAt:-10};
 const road={on:true,state:'wave',age:1,wait:30,tick(){}},visit={active:false},outing={active:()=>false},trail={};
 const daily={readClock(){}},chat={hide(){},delay(){}};
 function draw(){renders++;needsDraw=false}
 function climate(){} function hush(){} function syncWeather(){}
 `+frames+levels+`
 function advance(ms){
  const until=now+ms;
  let calls=0;
  while(now+.001<until){
   now+=1000/144;
   if(timer&&timer.when<=now){const task=timer;timer=null;task.fn()}
   if(rafTask){const fn=rafTask;rafTask=null;calls++;fn(now)}
  }
  return calls;
 }
 for(const fps of [10,4]){
  power(fps);const before=tide.t;
  const calls=advance(10000);
  assert(Math.abs(calls-fps*10)<6,'后台唤醒次数 '+calls);
  assert(Math.abs((tide.t-before)-10)<.32,'降帧拖慢了动画');
  wakePointer();assert(advance(500)>65&&!timer,'鼠标未唤醒正常帧率');
  advance(3000);assert(timer,'互动后没有回落');
 }
 power(-1);const stop=tide.t;
 assert(!timer&&!rafTask);assert.equal(advance(30000),0);assert.equal(stop,tide.t);
 power(0);advance(7);assert.equal(tide.t,stop,'回来时不应补播');
 paused=true;power(4);advance(500);assert(paused&&!timer&&!rafTask);
 paused=false;for(let i=0;i<40;i++){power(0);power(10);power(-1);power(4)}
 assert(advance(5000)<=22,'快速切换后出现了重复循环');
 console.log('后台帧数、动画时长、鼠标唤醒、遮挡、恢复和手动暂停通过。');
`);
run(assert);
