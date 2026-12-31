// 使用模拟设置与可控的解码顺序，验证旧图晚到时不会覆盖用户刚固定的地点。
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/trail.js','utf8');
const create=new Function('saved',`
 const opt={mode:3,trips:2,coast:0},daily={tour:null,user(){this.tour=null},last:[],remember:id=>id};
 const nowScene={},tide={t:1000},visit={active:false},port={current:4},road={on:true};
 const loaded=true,atlas={},outing={spec:{}},document={querySelectorAll:()=>[]},els={};
 const $=id=>els[id]??={setAttribute(){}},random=()=>0;
 const localStorage={getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)};
 let needsDraw=false,liveMode=-1,width=1920;
 const desired=()=>width,settings=()=>{},schedule=()=>{};
 const decoders=[],fetch=async()=>({blob:async()=>({})});
 const createImageBitmap=()=>new Promise(done=>decoders.push(done));
 `+source+`
 trail.restorePin();
 return {trail,$,opt,daily,decoders,resolution:w=>width=w};
`);
const wait=()=>new Promise(done=>setImmediate(done));
(async()=>{
 const store=new Map(),{trail:t,$,opt,daily,decoders,resolution}=create(store);
 assert.equal(t.pin,'');assert.equal(t.mode,3);
 t.go('post');const old=t.ready;await wait();
 t.pinTo('poster');
 assert.equal(t.goal,'sea');assert.equal(t.mode,2);assert.equal(t.pinCoast,4);
 assert($('mode').disabled&&$('trips').disabled&&$('coast').disabled);
 let released=0;
 decoders.shift()({close:()=>released++});await old;
 assert.equal(released,1);assert.equal(t.pending,null);
 const restored=create(store).trail;
 assert.equal(restored.mode,2);assert.equal(restored.pinCoast,4);
 for(const key of Object.keys(t.names)){t.go(key);assert.equal(t.goal,'sea')}
 daily.tour={};t.go('grove');assert.equal(t.goal,'grove');
 daily.tour=null;t.go('sea');assert.equal(t.goal,'sea');
 t.pinTo('grove');await wait();decoders.shift()({close:()=>released++});await t.ready;
 assert.equal(t.pending.key,'grove');assert.equal(t.mode,1);
 t.action('rice');assert.equal(t.goal,'grove');
 resolution(3840);t.go('bedroom');await wait();
 assert.equal(released,2);
 decoders.shift()({close:()=>released++});await t.ready;
 assert.equal(t.pending.key,'grove');assert.equal(t.pending.width,3840);
 assert(['read','paint','bubble'].includes(t.local()));
 const back=create(store).trail;back.welcome();assert.equal(back.goal,'grove');
 t.pinTo('sea');assert.equal(t.goal,'sea');assert.equal(t.mode,1);assert.equal(released,3);
 t.pinTo('');assert.deepEqual(opt,{mode:3,trips:2,coast:0});assert.equal(t.mode,3);
 assert.equal(store.size,0);assert(!$('mode').disabled&&!$('coast').disabled);
 opt.trips=0;t.go('post');assert.equal(t.goal,'post');
 for(const value of ['{','null','{"key":"poster","coast":99}','{"key":"constructor"}','{"key":["grove"]}']){
  store.set(t.store,value);assert.equal(create(store).trail.pin,'');
 }
 console.log('海上原画、漫游、固定地点、解码竞态、画质、预览、偏好恢复和无效存档通过。');
})().catch(err=>{console.error(err);process.exitCode=1});
