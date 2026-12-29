// 只使用内存中的模拟窗口、旧版存档和图集。测试不读写用户数据，不访问网络。
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const main=read('main.js'),html=read('page.html');
function section(start,end){
 const a=main.indexOf(start),b=main.indexOf(end,a+1);
 assert(a>=0&&b>a,start);return main.slice(a,b);
}
for(const [id,n] of [['quality',4],['fps',6]]){
 const str=html.split('<select id="'+id+'"')[1].split('</select>')[0];
 const list=Array.from(str.matchAll(/<option value="(\d+)">/g),m=>Number(m[1]));
 assert.deepEqual(list.sort(),Array.from({length:n},(_,i)=>i),'菜单 '+id);
}
const test=new Function('assert',String.raw`
 return (async()=>{
 const values={},window={addEventListener(){}};
 let initial={fps:2,shade:27},savedPrefs=initial,innerWidth=1920,innerHeight=1080,devicePixelRatio=1;
 const localStorage={getItem(k){assert.equal(k,'tide-glow-3');return JSON.stringify(initial)},setItem(k,v){savedPrefs=JSON.parse(v)}};
 const image=()=>({style:{},dataset:{},getContext(){return {}},decode(){return Promise.resolve()}});
 const document={getElementById:id=>values[id]??=image()};
 const atlas={sea1920:'海面',sea3840:'超清海面',open1920:'空',open3840:'空高清',high:'高清',near:'普通',rice:'米饭'};
 const cap=(n,a,b)=>Math.max(a,Math.min(n,b)),trail={goal:'kitchen',dry:true,syncBack(){},go(k){assert.equal(k,'kitchen')}};
 const road={on:true,state:'rice',age:4,wait:13,inBounds:x=>x};
 const visit={active:false},daily={endTour(){throw Error('切档打断了作息预览')}};
 const Image=class {decode(){this.naturalWidth=desired();return Promise.resolve()}};
 const emptySea=image(),cells={rice:[[0,0,1000,500]]};let portrait=null;
 const fetch=async()=>({blob:async()=>({})});
 const closed=[];
 const createImageBitmap=async(_,p)=>({width:p.resizeWidth||1000,height:p.resizeHeight||500,close(){closed.push(this.width)}});
 function schedule(){} function notice(x){throw Error(x)}
 `+read('outing.js')+'\n;'+
 section('const $=', 'const sheets=')+
 section('function fit()', 'function draw()')+
 section('let resizing,', 'async function init()')+String.raw`
 poster.naturalWidth=1920;
 assert.equal(opt.quality,0);assert.equal(opt.fps,2);assert.equal(opt.shade,27);
 fit();loaded=true;
 const dims=()=>[field.width,field.height,surface.width,surface.height,desired()];
 function pick(key,v){$(key).value=String(v);$(key).oninput()}
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(dims(),[1920,1080,1920,1080,1920]);
 outing.layout=()=>{};outing.origin={x:965};outing.key='rice';
 outing.item=outing.fetch('rice');await outing.item.promise;
 const first=outing.item;
 pick('quality',1);assert.deepEqual(dims(),[1440,810,1920,1080,1920]);
 assert.equal(outing.item,first,'旧姿势必须保留到新姿势解码完成');
 await settle();assert.equal(outing.item.img.width,500,'同宽海面下动作图集也要刷新');
 assert.deepEqual(closed,[590]);
 pick('quality',2);assert.deepEqual(dims(),[1920,1080,1920,1080,3840]);
 await settle();assert.equal(outing.item.img.width,1000);assert.equal(portrait.src,'高清');
 const high=outing.item;
 pick('quality',3);await settle();assert.equal(outing.item,high);
 assert.deepEqual(dims(),[2880,1620,2880,1620,3840]);
 assert.equal(savedPrefs.quality,3);assert.equal(savedPrefs.fps,2);assert.equal(savedPrefs.shade,27);
 for(let i=0;i<8;i++){pick('quality',1);pick('quality',3)}
 await settle();assert.equal(outing.item,high);assert.equal(portrait.src,'高清');assert.deepEqual(closed,[590,500]);
 pick('fps',4);assert.equal(opt.quality,3);assert.match($('qualitySummary').textContent,/超清 · 24 帧/);
 pick('fps',5);assert.equal(opt.quality,3);assert.equal(savedPrefs.fps,5);
 assert.equal(road.state,'rice');assert.equal(road.age,4);
 devicePixelRatio=2;fit();assert.deepEqual(dims(),[3840,2160,3840,2160,3840]);
 window.livelyPropertyListener('quality',1);assert.deepEqual(dims(),[1440,810,3840,2160,1920]);
 assert.equal(savedPrefs.quality,3,'来自宿主的覆盖不应改写本地档位');
 window.livelyPropertyListener('quality',-1);window.livelyPropertyListener('fps',99);
 assert.equal(opt.quality,0);assert.equal(opt.fps,0);
 devicePixelRatio=1;innerWidth=946;innerHeight=1001;fit();const prior=box.slice();
 pick('quality',1);assert.deepEqual(box,prior,'节能档不能更改点击坐标');
 await settle();
 })();
`);
// 以实际帧调度模拟常见显示器，尤其是 60 Hz 下的 48 帧和 144 Hz 下的两档整分频。
const tick=new Function('fps','hz',String.raw`
 const opt={fps},road={on:true,state:'stand'},visit={active:false},tide={t:0};
 let needsDraw=false;
 `+section('let last=0,stamp=0,raf=0;','// 普通桌面沿用')+String.raw`
 let count=0;
 for(let i=0;i<hz*10;i++){
  const ms=1000+1000*i/hz+.15*Math.sin(.7*i);
  if(pacing.due(ms)){last=ms;count++}
 }
 return count/10;
`);
(async()=>{
 await test(assert);
 for(const hz of [60,75,90,120,144,165,240])for(const [level,fps] of [[4,24],[5,48]]){
  assert(Math.abs(tick(level,hz)-fps)<.21,hz+' Hz / '+fps+' 帧');
 }
 console.log('画质四档、帧率六档、旧版存档、图集异步切换、4K 上限和点击坐标通过。');
})().catch(err=>{console.error(err);process.exitCode=1});
