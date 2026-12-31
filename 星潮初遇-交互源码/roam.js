// 漫游的坐标为脚底接触点，重力和浅水反射单独计算。
const poses=new Image(), emptySea=new Image();
const road={
 on:false,away:false,x:1064,y:827,base:827,face:1,frame:4,scale:.88,wait:6,state:'stand',age:0,
 stride:0,lastAction:0,boost:0,carry:0,cycle:0,target:null,bob:0,fish:null,
 start(){
  if(this.on)return;
  this.on=true;this.x=cap(1030,box[0]*1672+122,(box[0]+box[2])*1672-122);
  this.y=this.base=842;this.face=1;this.frame=5;this.stride=0;this.fish=null;
  this.change('wave',1.1);this.lastAction=tide.t;this.target=null;
  if(!trail.dry)trail.refreshSea();
  twinkle(this.x,this.base-110);
 },
 leave(){
  if(!this.on)return;
  outing.release();
  this.on=false;daily.next=tide.t+24;daily.observe('home');this.target=null;this.fish=null;
  trail.held=0;trail.nextPlace=null;trail.go('sea');
  if(!trail.dry)trail.refreshSea();
  twinkle(1012,312);tide.footAt=tide.t+.24;
 },
 inBounds(x){
  const lo=box[0]*1672,hi=lo+box[2]*1672;
  return cap(x,lo+Math.min(122,(hi-lo)*.31),hi-Math.min(122,(hi-lo)*.31));
 },
 change(kind,len){
  reaction.cancelPose();
  this.state=kind;this.wait=len;this.age=0;
  trail.action(kind);
  if(outing.spec[kind])outing.begin(kind);else outing.release();
  daily.observe(kind);
 },
 play(kind,span){
  this.start();this.lastAction=tide.t;
  if(this.y<this.base-2&&!span){this.go(this.x,this.base,kind);return}
  this.y=this.base;this.target=null;
  const length={rest:6.7,hug:3.4,kneel:3.3,bounce:1.35,wave:2.7};
  this.change(kind,span||outing.spec[kind]?.[2]||length[kind]||2);
  if(kind==='kneel')tide.ring(this.x-this.face*58,this.y,121);
 },
 hit(x,y){
  if(!this.on)return false;
  if(reaction.posed())return reaction.hit(x,y);
  if(outing.active())return outing.hit(x,y);
  const u=(x-this.x)*this.face/this.scale,v=(this.y+this.bob-y)/this.scale;
  return u>(this.frame===13?-151:-137)&&u<154&&v>-12&&v<308;
 },
 tap(x,y){
  this.lastAction=tide.t;
  this.go(x,y,y<615?'bounce':trail.dry?'wave':'kneel');
 },
 go(x,y,after){
  this.start();
  const endX=this.inBounds(x),dist=endX-this.x,air=y<616||this.y<this.base-12;
  if(Math.abs(dist)>18)this.face=dist>0?-1:1;
  const footing=cap(y,670,894),goalY=air?cap(y+122,245,810):footing;
  const period=air?cap(.78+Math.abs(dist)/850,1.17,2.25):cap(Math.abs(dist)/474,.44,3.7);
  this.target={x:endX,from:this.x,base:this.base,newY:footing,y:this.y,goalY,after,sky:y<616};
  this.change(air?'fly':'run',period);this.step=0;
 },
 tick(dt){
  if(this.away)return;
  daily.tick();
  if(visit.tick(dt))return;
  if(!this.on)return;
  if(reaction.posed()&&!this.target&&this.state!=='bounce')return;
  const t=tide.t;
  if(outing.active()){outing.tick(dt);return}
  if(trail.mode===0&&t-this.lastAction>42&&this.state==='stand'&&!trail.dry){this.leave();return}
  this.age+=dt;const a=this.age,u=cap(a/this.wait),s=this.state,q=this.target;
  this.frame=4;this.bob=0;this.carry=0;
  if(q&&(s==='run'||s==='fly')){
   const v=s==='fly'?gate((u-.064)/.76):u*(1+.082*sin(PI*u));
   this.x=mix(q.from,q.x,v);this.base=mix(q.base,q.newY,v);
   if(s==='run'){
    this.stride+=dt*9.6;this.frame=Math.floor(this.stride)%4;
    this.y=this.base-13*Math.abs(sin(this.stride*PI*.5-PI*.5));
    if(a>=this.step){
     this.step+=.213;tide.ring(this.x,this.base,79);tide.splash(this.x+this.face*19,this.base,4,.53);
    }
   }else{
    const b=cap((u-.076)/.924);
    if(!q.sky)this.y=mix(q.y,q.newY,gate(b));
    else{
     const peak=Math.min(q.goalY,q.y-28,q.newY-68);
     this.y=b<.55?mix(q.y,Math.max(231,peak),1-(1-b/.55)**2):mix(Math.max(231,peak),q.newY,((b-.55)/.45)**2);
    }
    this.frame=u<.07&&q.y>=q.base-14?6:u<.31?12:u<.67?13:u<.86?7:12;
    if(random()<.52)tide.dot(this.x+80*this.face,this.y-58,'star',3+random()*6,.69,42*this.face,20,22,6,blue);
   }
   if(u>=1){
    this.x=q.x;this.base=this.y=q.newY;this.target=null;
    tide.splash(this.x,this.base,12,.91);tide.ring(this.x,this.base,180);
    this.change(q.sky?'land':q.after||'wave',q.sky?.50:outing.spec[q.after]?.[2]||2.8);
   }
  }else{
   this.y=this.base;
   if(s==='wave')this.frame=u<.1?4:5;
   if(s==='kneel'){
    this.frame=u<.11||u>.91?6:u>.65?9:8;
    if(u>.155&&u<.62&&Math.floor(a*2)!==this.lastTap){
     this.lastTap=Math.floor(a*2);tide.ring(this.x-this.face*55,this.y,91);
     tide.splash(this.x-this.face*56,this.y,3,.55);
    }
   }
   if(s==='rest'){this.frame=u<.09||u>.92?6:15;this.bob=1.4*sin(a*2)}
   if(s==='hug'){this.frame=u<.1?5:14;this.carry=u>=.1?1:0}
   if(s==='land')this.frame=6;
   if(s==='bounce'){
    const v=cap((u-.13)/.73);
    this.frame=u<.13||u>.86?6:u<.52?12:7;
    this.y-=146*4*v*(1-v);
    if(u>=.86&&u-dt/this.wait<.86){tide.ring(this.x,this.base,128);tide.splash(this.x,this.base,8,.67)}
   }
   if(u>=1){
    if(s==='stand'){
     const act=trail.local()||daily.choose();
     if(act==='run')this.go(this.x>880?450+random()*260:1100+random()*292,737+random()*146,'wave');
     else this.change(act,outing.spec[act]?.[2]|| (act==='rest'?5.3:act==='bounce'?1.32:3.22));
    }else this.change('stand',1.1+random()*2.6);
   }
  }
  if(!this.target?.fromEdge)this.x=this.inBounds(this.x);
  this.scale=cap(.64+(this.base-658)/760,.64,.954);
  const xAim=cap(this.x-this.face*(161+24*sin(t)),83,1584);
  const yAim=Math.max(85,this.y-this.scale*312+22*sin(2.19*t));
  if(!this.fish)this.fish={...tide.f};
  const prev=this.fish;let amt=1-Math.exp(-dt*4.2);
  this.fish={...tide.f,x:mix(prev.x,xAim,amt),y:mix(prev.y,yAim,amt),a:.076*sin(t*2.7),s:this.carry?0:.65*this.scale};
 },
 draw(g){
  if(!this.on)return;
  if(reaction.posed()){reaction.drawPose(g);return}
  if(outing.active()&&outing.draw(g))return;
  const n=this.frame,i=n%4,j=Math.floor(n/4);
  const X=[0,314,627,941,1254],Y=[0,311,626,930,1254];
  const foot=[304,306,302,304,617,618,618,593,916,916,917,917,1242,1200,1239,1232];
  const center=[143,458,770,1088,153,466,782,1089,156,468,786,1092,148,466,775,1095];
  const x0=X[i],y0=Y[j],w=X[i+1]-x0,h=Y[j+1]-y0;
  const anchorX=x0-center[n],anchorY=y0-foot[n],mag=this.scale;
  const render=()=>g.drawImage(poses,x0,y0,w,h,anchorX,anchorY,w,h);
  const lift=cap((this.base-this.y)/235);
  g.save();g.translate(this.x,this.base);g.scale(mag*this.face,mag);
  if(trail.dry&&lens.on){
   glow(g,this.face*18,1,115+32*lift,16+lift*5,'#24214a',.48-.32*lift);
   glow(g,0,0,62,8,'#181337',.61*(1-lift));
  }else{g.fillStyle='rgba(15,35,89,'+(.31-.23*lift)+')';g.beginPath();g.ellipse(0,2,73+18*lift,6.2,0,0,TAU);g.fill()}
  if(!trail.dry){g.save();g.translate(0,(this.base-this.y)*.32);g.scale(1,-.53);g.globalAlpha=.31*(1-lift);
  render();g.restore()}g.restore();
  g.save();g.translate(this.x,this.y+this.bob);
  g.scale(mag*this.face,mag);render();g.restore();
 }
};
function twinkle(x,y){
 for(let j=0;j<16;j++){
  const a=TAU*j/16;
  tide.dot(x+46*cos(a),y+52*sin(a),'star',4+random()*9,1.12,101*cos(a),98*sin(a),4,3,j%2?pink:blue);
 }
}
let liveMode=-1;
function modeSync(){
 if(!loaded)return;
 if(liveMode!==trail.mode){
  const first=liveMode<0;
  liveMode=trail.mode;
  if(trail.mode===2){visit.reset();road.leave()}
  if(trail.mode===1){road.start();if(first)trail.welcome();if(visit.active)visit.exit()}
  if(trail.mode===3){visit.enter();if(first)trail.welcome()}
  if(trail.mode===0&&first){road.start();trail.welcome();road.change('wave',3)}
  else if(trail.mode===0)visit.next=tide.t+95;
 }
 needsDraw=true;schedule();
}
