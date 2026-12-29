// 时间以秒为单位，按临界阻尼处理视线与游动的惯性。
class Tide {
 constructor(){
  // 风景一直按可见时间推进。她出门后暂停角色时钟，包括近景、作息和预览。
  this.landscape=0;
  this.leadX=this.leadY=0;this.lastHeart=-10;
  this.t=0;this.cursor={x:708,y:250,time:-60};this.f={x:702,y:244,vx:0,vy:0,a:0,s:1,light:0,joints:[0,0,0,0]};
  this.eyes={x:0,y:0,vx:0,vy:0};this.rings=[];this.dots=[];this.comets=[];
  this.nextBlink=2.2;this.blinkAt=-5;this.happyAt=-7;this.jumpAt=-9;this.dropAt=-8;
  this.footAt=.2;this.bubbleAt=0;this.wakeAt=0;this.traceAt=-1;this.blink=0;this.happy=0;
 }
 ring(x,y,radius){
  if(!trail.wet)return;
  this.rings.unshift({x,y,start:this.t,radius});this.rings.length=Math.min(8,this.rings.length);
 }
 dot(x,y,type,r,life,vx,vy,g,drift,c,delay=0){
  if(this.dots.length>=165)this.dots.shift();
  this.dots.push({x,y,type,r,life,vx,vy,g,drift,c,t:this.t+delay});
 }
 // 额外的跟随位移只用在画面和命中检测。不会改变角色身旁的游动中心。
 companion(){
  if(!road.on||!road.fish)return this.f;
  const f=road.fish;
  return {...f,x:f.x+this.leadX,y:f.y+this.leadY};
 }
 follow(dt,flow){
  const f=road.on&&road.fish,p=this.cursor;
  const k=f&&road.state!=='sleep'?(1-gate((this.t-p.time-1.25)/1.35))*flow:0;
  const gain=1-Math.exp(-dt*6.2);
  const x=k?cap((p.x-f.x)*.32,-95,95)*k:0;
  const y=k?cap((p.y-f.y)*.29,-62,62)*k:0;
  this.leadX=mix(this.leadX,x,gain);this.leadY=mix(this.leadY,y,gain);
 }
 hover(x,y){
  if(!road.on||visit.active||press||road.state==='sleep'||this.t-this.lastHeart<2.5)return;
  if(!road.hit(x,y))return;
  this.lastHeart=this.t;
  this.dot(x,y-19,'heart',13,1.1,12,-76,16,6,pink);
  this.dot(x-17,y-9,'star',9,.85,-23,-61,7,4,ivory,.1);
 }
 move(x,y){
  const p=this.cursor,n=Math.hypot(p.x-x,p.y-y);
  if(n>1.2&&this.t-this.traceAt>.024){
   if(trail.wet&&y>621&&this.t-this.wakeAt>.135&&!(x>893&&x<1035&&y<880)){
    this.ring(x,y,67+random()*26);this.wakeAt=this.t;
   }else if(y<=621||!trail.wet){
    this.dot(x,y,random()<.23?'star':'glow',2+random()*3,.48+random()*.5,10*random()-5,9+random()*17,0,1,random()>.45?ivory:blue);
   }
   this.traceAt=this.t;
  }
  this.cursor={x,y,time:this.t};
 }
 click(x,y){
  this.move(x,y);
  const f=this.f;
  const whale=((x-f.x+18)/116)**2+((y-f.y+14)/84)**2<1;
  const girl=((x-1006)/155)**2+((y-189)/168)**2<1;
  if(whale||girl){
   if(whale&&this.t-this.jumpAt>1.58)this.jumpAt=this.t;
   this.happyAt=this.t+(whale?.18:0);
   this.nextBlink=this.t+3.15;
   for(let i=0;i<13;i++){
    const h=i%4===0,cx=girl?1096:f.x+19,cy=girl?147:f.y-38;
    this.dot(cx+(random()-.5)*51,cy+random()*28,h?'heart':'star',h?8+random()*8:2+random()*6,1.2+random()*.68,random()*65-20,-59-random()*72,12,random()*9,pink,i*.035);
   }
  }else if(y>616){
   this.ring(x,y,214);this.splash(x,y,18,1);
  }else{
   this.comets.push({x,y,start:this.t});if(this.comets.length>5)this.comets.shift();
   for(let i=0;i<22;i++){
    const a=random()*TAU,r=20+random()*86;
    this.dot(x,y,i%3===1?'star':'glow',2+random()*6,1.15+random()*.7,r*cos(a),r*sin(a)-26,32,3,[ivory,blue,pink][i%3]);
   }
  }
 }
 splash(x,y,n,k){
  if(!trail.wet){trail.foot(x,y,n,k);return}
  for(let i=0;i<n;i++){
   const v=(25+random()*91)*k;
   this.dot(x,y,'drop',(.9+random()**2*4)*k,.42+.49*random(),(random()-.5)*117*k,-v*2,v*2,1,white,random()*.09);
  }
 }
 tick(dt,flow){
  this.landscape+=dt;
  if(road.away)return;
  this.t+=dt;this.follow(dt,flow);const {t,cursor:p,f,eyes:e}=this;
  const active=1-gate((t-p.time-2)/2), dx=p.x-702,dy=p.y-245;
  const cheer=t-this.happyAt;
  this.happy=gate(cheer/.22)*(1-gate((cheer-.5)/1.05));
  if(t>=this.nextBlink){this.blinkAt=t;this.nextBlink=t+3.3+random()*3.8}
  const b=t-this.blinkAt;
  this.blink=Math.max(gate(b/.086)*(1-gate((b-.12)/.143)),gate(cheer/.108)*(1-gate((cheer-.315)/.184)));
  const j=cap((t-this.jumpAt)/1.92),u=sin(j*PI)**2;
  const near=cap(1-Math.hypot(dx,dy)/270)*active;
  const targetX=703+flow*(4*sin(t*1.17)-(.5-.5*cos(t*.83))*8+active*cap(dx*.19,-104,5)-u*(95+66*sin(j*TAU)));
  const targetY=241+flow*(6.6*sin(t*1.68)+2.1*cos(t*2.73)+active*cap(dy*.175,-45,3)-u*99-9*near);
  function spring(a,tx,ty,w){
   const k=Math.exp(-dt*w),x=a.x-tx,y=a.y-ty,ax=(a.vx+w*x),ay=(a.vy+w*y);
   a.x=tx+(x+dt*ax)*k;a.vx=(a.vx-w*dt*ax)*k;
   a.y=ty+(y+dt*ay)*k;a.vy=(a.vy-w*dt*ay)*k;
  }
  spring(f,targetX,targetY,7.7);
  f.a=flow*.046*sin(t*1.66-.8)+cap(f.vy*.00159,-.308,.308);
  f.s=1+.065*u;f.light=.53*near+.5*u;
  const beat=2.87*t+1.12*sin(t*.93)+j*TAU*2;
  f.joints=[(.083+.059*u)*sin(beat)*flow,.142*sin(beat-.81)*flow,.105*sin(2.8*t+1)*flow,.135*sin(1.7*t)+.35*u];
  let gazeX=mix(f.x,p.x,active),gazeY=mix(f.y,p.y,active);
  if(u>.03){gazeX=f.x;gazeY=f.y}
  spring(e,cap((gazeX-982)/390+.48,-1,1),cap((gazeY-210)/285,-1,1),14.1);
  if(!road.on&&t>this.bubbleAt){
   this.bubbleAt=t+mix(.28,.062,u)+random()*.16*(1-u);
   const fx=f.x-105,fy=f.y-40-106*f.a;
   this.dot(fx+random()*16,fy+random()*38,random()>.23?'drop':'star',1.12+random()**2*4,.92+random()*1.1,-34-random()*68,-12-random()*20,22+random()*47,6,ivory);
  }
  if(!road.on&&t>this.footAt){
   this.ring(950,877,281+random()*131);this.footAt=t+2.78+random()*.76;
   if(t-this.dropAt>5){this.dropAt=t;this.splash(914,874,7,.8)}
  }
  this.rings=this.rings.filter(o=>t-o.start<2.32);
  this.dots=this.dots.filter(o=>t-o.t<o.life);
  this.comets=this.comets.filter(o=>t-o.start<1.5);
 }
 // 外出后角色时钟暂停，只有这一小串气泡沿离开的方向飘散，不触发互动和语音。
 depart(edge){
  const left=box[0]*1672,w=box[2]*1672,near=visit.stage==='front',k=opt.motion/100;
  const x=cap(near?visit.placement?.x??visit.goal:road.on?road.x:1030,left+.08*w,left+.92*w);
  const y=near?465:road.on?road.y-(road.state==='sleep'?86:166)*road.scale:345;
  const side=edge||(x<left+w/2?-1:1),end=left+w*(side===1?.97:.03);
  const dx=cap(end-x,-600,600)*(.38+.44*k),t=performance.now()/1000;
  this.farewell=Array.from({length:Math.round(5+5*k)},(_,i)=>{
   const v=(i*.618)%1;
   return {x:x+side*i*5,y:y+24*cos(i*2.7),type:i%3===1?'star':'drop',c:i%2?ivory:blue,
    r:(5+6*v)*(.58+.48*k),life:.78+v*.26,t:t+i*.027,
    vx:dx*(.53+.48*v),vy:-(104+92*v)*k,g:45*k,drift:side*(16+13*v)};
  });
 }
 bubbles(g){
  const t=performance.now()/1000;
  if(paused||t-this.farewell[0].t>1.34){this.farewell=null;return}
  for(const o of this.farewell)fleck(g,o,t);
 }
 scenery(g,flow,f){
  const {landscape}=this;
  if(typeof lens!=='undefined')lens.back(g,landscape);
  if(trail.dry)placeFX.draw(g,landscape,flow);
  else{sky(g,landscape,f,flow);port.draw(g,landscape,flow)}
 }
 overlay(g,img,flow,f){
  const {t,eyes:e}=this;
  this.scenery(g,flow,f);
  if(road.away)return;
  if(trail.wet)for(const o of this.rings)wave(g,t,o);
  trail.blend(g);
  for(const o of this.comets){
   const p=(t-o.start)/1.5;
   meteor(g,o.x+(1-p)*194,o.y-(1-p)*80,sin(p*PI),116);
  }
  for(const o of this.dots)fleck(g,o,t);
  if(!visit.active){
   if(road.on)road.draw(g);else window.drawEyes(g,img,t,e.x,e.y,this.blink,this.happy);
  }
  if(trail.dry&&opt.quality>=2&&opt.fps!==1&&!backgroundFps&&!visit.active&&!trail.fade&&lens.on)lens.foreground(g,this.landscape);
 }
}
