// 地点跟随动作切换。步行、击掌和待机沿用当前地点，避免两个动作之间闪回海面。
const trail={
 names:{"meadow":"风筝草坡","grove":"树屋森林","kitchen":"鲸鱼小厨","sunroom":"紫藤花房","bedroom":"月光阁楼","lane":"雨灯小巷","snow":"雪松山村","post":"银杏邮局","summit":"星河山顶"},
 examples:{meadow:'kite',grove:'paint',kitchen:'rice',sunroom:'tea',bedroom:'sleep',lane:'umbrella',snow:'snowman',post:'letter',summit:'stars'},
 key:'sea',goal:'sea',ticket:0,width:0,item:null,pending:null,ready:Promise.resolve(),held:0,lights:true,
 // 地点独立保存。只在固定期间覆盖陪伴方式，不改写原有作息和漫游偏好。
 pin:'',pinCoast:0,store:'tide-pin-1',
 get mode(){return this.pin?(this.pin==='poster'?2:1):opt.mode},
 get pinnedKey(){return this.pin==='poster'?'sea':this.pin},
 restorePin(){
  try{
   const {key,coast}=JSON.parse(localStorage.getItem(this.store)||'{}');
   if(typeof key==='string'&&Object.hasOwn(this.names,key))this.pin=key;
   else if((key==='poster'||key==='sea')&&Number.isInteger(coast)&&coast>=1&&coast<=5){
    this.pin=key;this.pinCoast=coast;
   }
  }catch{}
 },
 savePin(key,coast=0){
  this.pin=key;this.pinCoast=coast;this.showPin();
  try{
   if(key)localStorage.setItem(this.store,JSON.stringify({key,coast}));
   else localStorage.removeItem(this.store);
  }catch{notice('浏览器未允许保存，本次选择仅在当前页面生效')}
 },
 pinTo(key){
  if(!loaded)return;
  const coast=key==='sea'||key==='poster'?port.current:0;
  daily.user(0);this.nextPlace=null;this.held=0;
  this.savePin(key,coast);
  // 用屏幕上已经显示的场景拦下正在解码的下一张图。
  this.go(key?this.pinnedKey:opt.trips===2||opt.mode===2?'sea':this.key);
  if(key&&visit.active)visit.reset();
  if(!key)liveMode=-1;
  settings(false);
 },
 showPin(){
  const fixed=!!this.pin,original=this.pin==='poster';
  $('pinScene').setAttribute('aria-pressed',String(fixed));
  $('pinLabel').textContent=fixed?'取消固定':'固定当前场景';
  $('pinSea').disabled=original;
  $('pinNote').textContent=!fixed?'固定后不再自动换景，重启也会记住。':
   '已固定 · '+(original?'海上原画':this.names[this.pin]||'海边漫游')+'。'+(original?'点她仍有回应，取消固定可换动作。':'点旅行缩略图可改为固定其他地点。');
  $('nearTip').hidden=original;
  for(const b of document.querySelectorAll('[data-act]'))b.disabled=original;
  this.syncPinOptions();
 },
 syncPinOptions(){
  const fixed=!!this.pin;
  for(const id of ['mode','trips','coast']){
   const el=$(id);
   el.disabled=id==='coast'?!!this.pinCoast:fixed;
   el.value=el.disabled?(id==='mode'?this.mode:id==='trips'?-1:this.pinCoast):opt[id];
  }
 },
 get dry(){return this.key!=='sea'},
 get inside(){return ['sunroom','kitchen','bedroom'].includes(this.key)},
 get show(){return this.names[this.goal]||'海岸'},
 get title(){return this.names[this.key]||port.name},
 get wet(){return this.key==='sea'||this.key==='lane'},
 // 窄屏单独取景，保留地点标志和点击目标，角色仍用原世界坐标。
 get offset(){
  const focus={meadow:[240,.09],grove:[264,.18],post:[376,.165],lane:[278,.14],snow:[272,.19],summit:[185,.16],kitchen:[444,.20],bedroom:[554,.15]}[this.key];
  if(!focus)return 0;
  const width=box[2]*1672,rem=1672-width;
  const start=cap(focus[0]-width*focus[1],0,rem);
  return gate((rem-20)/635)*(box[0]*1672-start);
 },
 get photo(){return this.item||poster},
 get openSea(){return road.on||road.away},
 background(){return this.item||(this.openSea?emptySea:poster)},
 refreshSea(){
  paint.background?.(this.background());this.syncBack();
 },
 syncBack(){
  const b=$('back'),s=innerWidth>parseFloat(surface.style.width)+1;
  b.style.display=s?'block':'none';
  if(!s){if(b.hasAttribute('src'))b.removeAttribute('src');return}
  const tag=this.dry?this.key:(this.openSea?'open':'sea')+desired();
  if(b.dataset.tag!==tag||!b.hasAttribute('src')){
   b.src=this.dry?atlas[this.key+256]:this.background().src;b.dataset.tag=tag;
  }
 },
 // 真正使用的图片只在此处解码。转场期间复用一张不超过 1280 像素的截帧。
 go(key){
  if(this.pin&&!daily.tour)key=this.pinnedKey;
  if(!this.names[key])key='sea';
  const width=desired(),tag=key+width;
  if(this.tag===tag)return;
  this.tag=tag;this.goal=key;
  const ticket=++this.ticket;
  this.pending?.img?.close?.();this.pending=null;
  if(this.key===key&&(!this.dry||width===this.width)){this.ready=Promise.resolve();return}
  const present=img=>{
   if(ticket!==this.ticket){img?.close?.();return}
   this.pending={key,img,width};needsDraw=true;schedule();
  };
  if(key==='sea'){present(null);this.ready=Promise.resolve();return}
  this.ready=(async()=>{
   const src=atlas[tag];
   try{
    const blob=await (await fetch(src)).blob();
    if(ticket!==this.ticket)return;
    present(await createImageBitmap(blob));
   }catch{
    if(ticket!==this.ticket)return;
    const img=new Image();img.src=src;await img.decode();present(img);
   }
  })().catch(()=>{
   if(ticket!==this.ticket)return;
   this.tag='';this.goal=this.key;
   if(this.pin&&!daily.tour&&this.pinnedKey!==this.key){this.savePin('');modeSync()}
   notice('地点载入失败，保留原来的风景');
  });
 },
 // 只截取风景和环境光。小鲸、人物、影子和道具始终只画当前一份。
 capture(frame,front=false){
  const c=document.createElement('canvas');
  c.width=Math.min(field.width,backgroundFps||opt.fps===1?896:1280);
  c.height=Math.max(1,Math.round(c.width*field.height/field.width));
  const g=c.getContext('2d',{alpha:false});
  paint({...frame,f:null});
  g.drawImage(field,0,0,c.width,c.height);
  const r=scale*c.width/surface.width;
  g.save();g.setTransform(r,0,0,r,-box[0]*1672*r,-box[1]*941*r);
  tide.scenery(g,opt.motion/100,null);
  g.restore();
  // 连选地点时从当前可见的混合画面接续，合成后马上释放旧图。
  if(this.fade){this.blend(g,this.front);this.release()}
  this.fade=c;this.front=front;this.since=performance.now();
  this.duration=(front?560:1060)*(.8+.2*opt.motion/100)+(backgroundFps===4?180:0);
 },
 prepare(frame){
  if(!this.pending)return;
  const {key,img,width}=this.pending;this.pending=null;
  const changed=this.key!==key;
  if(changed&&tide.t>.22&&!paused&&!road.away&&opt.motion>0&&(this.dry||this.openSea)){
   this.capture(frame,this.front===true);
  }else this.release();
  this.item?.close?.();this.item=img;this.key=key;this.width=width;
  if(changed){this.sinceVisit=tide.t;tide.rings.length=0}
  paint.background?.(this.background());this.syncBack();
  $('shoreText').textContent=this.title;daily.status();this.mark();
 },
 release(){if(this.fade){this.fade.width=this.fade.height=1;this.fade=null;this.front=false}},
 blend(g,front=false){
  if(!this.fade||front!==this.front)return;
  const k=gate((performance.now()-this.since)/this.duration);
  if(paused||k>=1){this.release();return}
  g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1-k;
  g.drawImage(this.fade,0,0,g.canvas.width,g.canvas.height);g.restore();
 },
 // 在城镇和田野生活时，室内与室外使用不同的天气和落脚方式。
 weather(){
  if(this.key==='lane')return {...atmo,rain:Math.max(.51,atmo.rain),snow:0};
  if(this.key==='snow')return {...atmo,snow:Math.max(.59,atmo.snow),rain:0};
  if(this.key==='summit'||this.key==='meadow'&&road.state==='kite')return null;
  return atmo;
 },
 entry(){
  const a=nowScene;
  if(a.snow>.1)return 'snow';
  if(a.rain>.1)return 'lane';
  if(a.night>.32)return 'summit';
  if(a.sunset>.38)return a.morning?'sunroom':'post';
  return daily.mins<720?'meadow':'grove';
 },
 place(id){
  const a=nowScene,winter=a.snow>.1,wet=winter||a.rain>.1,late=a.night>.36;
  const nap=daily.tour?daily.tour.phase===2:daily.slot==='午睡';
  return ({
   fish:'sea',kneel:'sea',kite:'meadow',umbrella:'lane',snowman:'snow',stars:'summit',
   rice:'kitchen',sleep:nap?'sunroom':'bedroom',stretch:'sunroom',letter:'post',
   read:late?'bedroom':wet?'sunroom':'grove',paint:wet&&!daily.tour?'sunroom':'grove',
   tea:late?'kitchen':'sunroom',bubble:late?'grove':'meadow',
   photo:winter?'snow':wet?'lane':late?'summit':a.sunset>.29?'post':daily.mins<720?'grove':'post'
  })[id];
 },
 action(id){
  if(!this.pin&&!daily.tour&&opt.trips===2){this.go('sea');return}
  const fixed=this.nextPlace;
  if(fixed&&id===fixed.id){
   this.nextPlace=null;this.go(fixed.key);if(!fixed.local)this.held=tide.t+48;return;
  }
  const key=this.place(id);
  if(key)this.go(key);
 },
 welcome(){
  if(this.pin){this.go(this.pinnedKey);return}
  if(!road.on||opt.mode===2||opt.trips===2)return;
  this.go(this.entry());
 },
 local(){
  if(!this.pin&&(opt.trips===2||this.goal==='sea'))return '';
  const pool={sea:['fish','kneel','bubble','wave','run','bounce'],meadow:['bubble','kite','run','stretch'],grove:['read','paint','bubble'],sunroom:['stretch','tea','read'],kitchen:['tea','wave','hug'],bedroom:['read','rest','hug'],post:['letter','photo','wave'],summit:['stars','photo','hug'],lane:['umbrella','photo','run'],snow:['snowman','photo','run']}[this.goal];
  const keep=this.pin||tide.t<this.held||tide.t-(this.sinceVisit??0)<(opt.trips===1?75:21);
  if(!keep||!pool)return '';
  const options=pool.filter(k=>k!==daily.last.at(-1)&&k!==this.last);
  const id=options[Math.floor(random()*options.length)]||'wave';
  this.last=id;if(outing.spec[id])this.nextPlace={key:this.goal,id,local:true};
  return daily.remember(id);
 },
 // 快速选地点会带上合适的动作。定时作息和下一次明确点选仍可接管。
 plan(key,id){
  if(id==='close'){this.go(key);this.held=tide.t+48}
  else{this.nextPlace={key,id};this.held=0}
  document.querySelector('[data-act="'+id+'"]')?.click();
 },
 mark(){
  for(const b of document.querySelectorAll('[data-place]'))b.setAttribute('aria-pressed',String(b.dataset.place===this.key));
 },
 init(){
  this.restorePin();
  $('pinScene').onclick=()=>this.pinTo(this.pin?'':this.dry?this.key:road.on?'sea':'poster');
  $('pinSea').onclick=()=>this.pinTo('poster');
  this.showPin();
  const grid=$('paths');
  for(const [key,label] of Object.entries(this.names)){
   const b=document.createElement('button'),img=new Image(),title=document.createElement('span');
   img.src=atlas[key+256];img.alt='';b.dataset.place=key;title.textContent=label;
   b.title=label+' · '+activities[this.examples[key]];b.append(img,title);grid.appendChild(b);
   b.onclick=()=>{
    if(!loaded)return;
    if(this.pin)this.pinTo(key);
    else if(opt.trips===2){opt.trips=0;settings()}
    this.plan(key,this.examples[key]);
   };
  }
  this.mark();
 },
 // 在近景和慢游时也保留当地色温和光线。
 shade(){
  const key=this.key;
  if(!this.dry)return [0,0,0,0];
  if(key==='bedroom')return [1,this.lights?0:.5,0,0];
  if(key==='summit')return [1,0,0,0];
  const night=atmo.night*(key==='post'?.34:key==='lane'?.39:this.inside?.36:.91);
  const sunset=key==='post'?0:atmo.sunset;
  const cloud=key==='meadow'&&road.state==='kite'?0:atmo.cloud*(this.inside?.46:key==='lane'||key==='snow'?.34:.84);
  return [1,night,sunset,cloud];
 },
 foot(x,y,n,k){
  if(this.inside)return;
  const snow=this.key==='snow',post=this.key==='post';
  const col=snow?'#ecf8ff':post?'#ffc369':'#f3f9ae';
  for(let j=0;j<Math.min(6,n);j++)tide.dot(x,y,'glow',2.8+random()*3,.63+random()*.21,(random()-.5)*95*k,-35-random()*64*k,38,5,col);
 }
};
