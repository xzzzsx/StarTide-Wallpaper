// 在真实的帧循环上模拟显示器刷新。独立于 GPU 性能，定位由调度本身引入的长帧。
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/main.js','utf8');
const body=source.slice(source.indexOf('let last=0,stamp=0,raf=0;'),source.indexOf('const coords='));
assert(body.includes('function frame(ms)'));
const simulate=new Function('fps','hz','action','jitter',`
 const opt={fps,motion:87},paused=false,manual=false,document={hidden:false};
 const tide={t:40,cursor:{time:-10},nextBlink:999,blinkAt:1,tick(dt){this.t+=dt;if(action==='pointer')this.cursor.time=this.t}};
 const road={on:true,state:action,age:4,wait:18,tick(){}};
 const visit={active:action==='approach',stage:'walk'},trail={fade:action==='fade'},outing={active(){return ['rice','kite','sleep'].includes(action)}};
 const climate=()=>{},requestAnimationFrame=()=>1;
 const times=[];let needsDraw=false;
 function draw(){times.push(last);needsDraw=false}
 `+body+`
 for(let n=0;n<9*hz;n++){
   const ms=1000+n*1000/hz+(jitter ? .14*Math.sin(n*.93) : 0);
   frame(Math.round(ms*10)/10);
 }
 const hit=times.filter(v=>v>=3000),delta=hit.slice(1).map((t,i)=>t-hit[i]);
 return [hit.length/7,Math.max(...delta),Math.min(...delta)].map(v=>+v.toFixed(2));
`);
const fail=[];
for(const hz of [144,60,75,90,120,165,240]){
 for(const action of ['rice','kite','pointer','run','approach','fade','sleep']){
  const [fps,max,min]=simulate(0,hz,action,true);
  const pass=action==='rice'?fps>=29&&fps<=39:action==='sleep'?fps<=13&&fps>=9:fps>=44&&fps<=76;
  if(hz===144)console.log('自动档',hz,action,'每秒帧数',fps,'最长和最短帧间隔（毫秒）',max,min);
  if(!pass||max-min>1)fail.push([hz,action,fps,max,min]);
 }
 const fixed=simulate(2,hz,'rice',false),eco=simulate(1,hz,'kite',false),sleep=simulate(1,hz,'sleep',false);
 if(Math.abs(fixed[0]-30)>.22||Math.abs(eco[0]-12)>.22||Math.abs(sleep[0]-8)>.22)fail.push([hz,'手动档',fixed,eco,sleep]);
}
assert(!fail.length,'帧率或帧间隔不达标 '+JSON.stringify(fail.slice(0,8)));
for(const hz of [60,144,165]){
 const [fps,max,min]=simulate(3,hz,'rice',true);
 assert(fps>=54&&fps<=73&&max-min<=1,'高帧档 '+hz);
}
console.log('自动、手动节能、固定30及高帧通过。');