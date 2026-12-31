// 按北京时间选择动作。丝毫不依赖电脑设置的时区，换天色也不改实时时钟。
const activities={
 stretch:'迎着晨光伸懒腰',rice:'大口吃白饭',paint:'画了一只蓝鲸',tea:'捧杯喝热茶',read:'翻开故事书',
 photo:'拍一张纪念照',fish:'抛竿钓小鱼',bubble:'吹了一串泡泡',letter:'给明天写了一封信',umbrella:'撑伞踩水',
 sleep:'铺凉席盖被子',stars:'架起望远镜观星',snowman:'给雪人戴帽子',kite:'放飞鲸鱼风筝',
 hug:'抱了抱小鲸',bounce:'雀跃跳起',wave:'挥手打招呼',rest:'坐下来打盹',kneel:'蹲下玩水',run:'小跑了一段',close:'走到你面前'
};
const daily={
 tour:null,now:-1,key:'',mins:0,clock:'',done:'',busyUntil:0,asleep:false,next:0,last:[],noted:'',pending:null,
 tourList:[
  ['06:45','stretch',4,1,1,'晨起伸懒腰'],['07:20','rice',6.7,1,1,'早饭开动'],['08:40','kite',5,2,1,'乘风出发'],
  ['10:10','paint',4,2,1,'画一只小鲸'],['11:45','rice',6.4,2,1,'午饭时间'],['12:45','sleep',6,2,2,'午休一会儿'],
  ['14:30','fish',5.3,2,2,'小鱼上钩'],['15:05','umbrella',4.8,2,4,'撑伞逛老街'],['15:30','tea',4.1,2,4,'窗边喝热茶'],['16:45','bubble',4.5,2,1,'草坡吹泡泡'],
  ['17:40','photo',4,3,1,'留住夕阳'],['17:50','letter',5,3,1,'寄给明天的信'],['18:00','rice',6.4,3,1,'晚饭开动'],['20:20','stars',4.5,5,1,'山顶观星'],
  ['22:30','sleep',7,5,1,'盖好小被子']
 ],
 startTour(){
  if(!loaded)return;
  if(paused)pause();
  hideMenu();quiet();cancelHold();this.endTour();this.asleep=false;this.pending=null;
  trail.nextPlace=null;trail.held=0;
  this.tour={home:road.on?trail.goal:null,index:-1,until:0,phase:1,weather:1};
  $('daytrip').hidden=false;visit.reset();road.start();
  road.x=road.inBounds(1030);road.base=road.y=842;road.scale=.88;this.advance();
 },
 advance(){
  const q=this.tour,r=this.tourList[++q.index];
  if(!r){this.endTour();return}
  const [hh,id,len,phase,weather,label]=r;
  Object.assign(q,{phase,weather,until:tide.t+len});
  climate(0,q.index===0);
  road.play(id,len);
  $('tripLabel').textContent='预览　'+hh+' · '+trail.show+' · '+label;safeUI.tour();visit.next=tide.t+95;
 },
 endTour(){
  if(!this.tour)return;
  const home=this.tour.home;this.tour=null;$('daytrip').hidden=true;safeUI.bar=null;this.pending=null;
  visit.reset(9);road.leave();this.next=tide.t+5;
  if(trail.mode===1||home&&trail.mode!==2){road.start();if(home)trail.go(home)}
  climate(0);needsDraw=true;this.readClock(true);
 },
 // 明确的手势优先于定时动作。只刷新互动时间，不触发任何音频。
 user(delay=36){
  this.endTour();this.busyUntil=tide.t+delay;this.asleep=false;
  if(road.state==='sleep'&&!Number.isFinite(road.wait))road.wait=road.age+1.4;
  this.next=tide.t+delay;visit.next=tide.t+95;
 },
 readClock(force=false){
  const n=Date.now(),m=Math.floor(n/60000);
  if(!force&&m===this.now)return;
  this.now=m;
  const s=local8(n),k=this.mins=Number(s.slice(11,13))*60+Number(s.slice(14,16));
  this.clock=s.slice(11,16);
  this.slot=k<405||k>=1350?'夜眠':k<440?'早操':k<490?'早饭':k<705?'上午':k<765?'午饭':k<810?'午睡':k<1080?'下午':k<1140?'晚饭':k<1290?'夜游':'睡前';
  this.key=s.slice(0,10)+this.slot;this.status();
 },
 status(){
  const id=visit.active?'close':road.on?road.state:'home';
  const detail=trail.mode>=2?(trail.mode===2?'只看原画':'常驻近景'):opt.routine?'随心玩耍':this.slot;
  const txt=activities[id]||(road.on?'散步中':'海上原画');
  $('journalStatus').textContent='北京 '+this.clock+'　'+detail+' · '+txt;
  for(const el of document.querySelectorAll('.shelf button'))el.classList.toggle('active',el.dataset.act===id);
 },
 observe(id){
  if(this.tour)return;
  if(this.noted===id)return;
  this.noted=id;this.status();this.pending=null;
  if(!Object.hasOwn(activities,id))return;
  const label=id==='sleep'&&this.asleep?(this.slot==='午睡'?'铺好凉席睡午觉':'盖上星星被入睡'):
   id==='rice'&&this.done===this.key?this.slot+' · 扒一碗大白饭':activities[id];
  this.pending={id,label:trail.goal==='sea'?label:trail.show+' · '+label,at:tide.t+.36};
 },
 tick(){
  if(this.tour){if(tide.t+.0001>=this.tour.until)this.advance();return}
  this.readClock();
  const t=tide.t;
  if(this.pending&&t>=this.pending.at){
   const {id,label}=this.pending;this.pending=null;
   if(!document.hidden&&road.on)diary.log(id,label);
  }
  // 固定时只执行与当前地点相符的作息，例如留在厨房吃饭、留在阁楼夜眠。
  const sleep=this.slot==='午睡'||this.slot==='夜眠';
  const activity=sleep?'sleep':this.slot.endsWith('饭')?'rice':'stretch';
  const enabled=!opt.routine&&trail.mode<2&&(!trail.pin||trail.place(activity)===trail.pin),nap=enabled&&sleep;
  if(this.asleep){
   if(nap&&road.on&&road.state==='sleep')return;
   this.asleep=false;
   if(road.on&&road.state==='sleep'){
    road.wait=road.age+1.55;
    if(enabled&&this.slot==='早操')this.done='';
   }
  }
  if(!enabled||press||t<this.busyUntil||!menu.hidden||diary.visible||paused)return;
  const meal=this.slot.endsWith('饭'),wake=this.slot==='早操';
  if(nap||((meal||wake)&&this.done!==this.key)){
   if(visit.active){if(visit.stage!=='back')visit.exit();return}
   if(road.on&&outing.active()&&road.age<road.wait)return;
   if(road.on&&road.target)return;
   this.asleep=nap;
   const id=nap?'sleep':meal?'rice':'stretch';
   if(!nap)this.done=this.key;
   road.play(id,nap?Infinity:meal?12.6:6);
   visit.next=t+75;this.next=t+41;return;
  }
  if(trail.mode===0&&!road.on&&t>this.next&&t+14<visit.next){
   road.start();road.change('wave',1.3);
  }
 },
 choose(){
  const h=this.mins/60;
  const mixin=['wave','run','bounce','kneel','hug','rest'];
  let bag=opt.routine?['sleep','rice','kite','stretch','read','paint','letter','photo','bubble','tea','stars','fish','umbrella','snowman']:
   h<9?['stretch','kite','bubble','photo','read','paint','fish']:
   h<12.75?['read','paint','letter','fish','kite','bubble','photo','tea']:
   h<17?['fish','tea','read','bubble','paint','kite','photo','letter']:
   h<19?['photo','fish','letter','bubble','tea','kite','paint']:
   h<21.5?['stars','photo','letter','read','tea','paint']:['tea','read','stars','letter','rest'];
  if(nowScene.rain>.1||nowScene.snow>.1){
   bag=bag.filter(k=>!['kite','bubble','stars'].includes(k));
   bag.unshift(nowScene.snow>.1?'snowman':'umbrella','tea','read');
  }
  let choices=bag.filter(k=>!this.last.includes(k));
  if(!choices.length)choices=bag.filter(k=>k!==this.last.at(-1));
  if(!this.last.length &&nowScene.snow>.1)return this.remember('snowman');
  if(!this.last.length&&nowScene.rain>.1)return this.remember('umbrella');
  if(this.last.length&&random()<.32&&!mixin.includes(this.last.at(-1)))choices=mixin.filter(k=>!this.last.includes(k));
  return this.remember(choices[Math.floor(random()*choices.length)]||'wave');
 },
 remember(id){this.last.push(id);if(this.last.length>5)this.last.shift();return id}
};
