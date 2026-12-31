// 走向镜头。按与镜头的距离做透视投影，由八张正面手绘动作衔接独立特写。
const stepsArt=new Image();
let portrait=new Image();
const visit={
 active:false,stage:'away',p:0,until:0,next:1.65,startX:0,startY:0,goal:1087,auto:true,
 touch:-60,palm:-60,lastPat:-60,pat:0,vx:0,vy:0,eyeX:0,eyeY:0,offset:0,boost:0,
 point:null,plan:null,beat:0,sprays:[],placement:null,worldY:845,speed:2.88,
 reset(lag=95){
  this.active=false;this.stage='away';this.p=0;this.placement=null;
  this.next=tide.t+lag;this.plan=null;this.sprays.length=0;
 },
 enter(x,auto=false){
  if(this.active){this.until=tide.t+17;if(this.stage==='back'){this.stage='walk';this.plan=null}return}
  if(!road.on)road.start();
  this.active=true;this.auto=auto;this.stage='walk';this.p=0;this.beat=-1;
  this.startX=road.x;this.startY=road.base;this.lift=Math.max(0,road.base-road.y);
  this.startH=cap(road.scale*298,182,300);this.palm=this.touch=-60;
  this.pose=4;this.height=this.startH;this.footY=this.worldY=this.startY;
  const lo=1672*box[0],span=1672*box[2],mid=lo+span*.5;
  this.goal=span<965?mid:cap(x||lo+.636*span,lo+Math.min(562,span*.49),lo+span-Math.min(547,span*.46));
  this.speed=cap(2.65+Math.abs(this.goal-this.startX)/1410,2.65,3.44);
  this.vx=this.vy=this.pat=this.eyeX=this.eyeY=this.offset=0;
  road.target=null;road.lastAction=tide.t;road.change('approach',this.speed);
  this.plan=null;this.placement=null;
 },
 exit(plan=null){
  if(!this.active)return;
  if(this.stage!=='back'){
   this.stage='back';this.beat=-1;this.startX=road.inBounds(cap(this.goal+166,403,1436));this.startY=823;this.lift=0;
  }
  this.plan=plan;
 },
 arrive(){
  this.stage='front';this.p=1;this.since=tide.t;this.until=tide.t+(this.auto?12:20);
  road.change('greet',20);daily.observe('close');this.beat=-1;
  for(let n=0;n<12;n++){
   const a=PI*2*n/12;
   this.emit(this.goal+cos(a)*320,438+sin(a)*264,'star',5+8*random(),.82,42*cos(a),66*sin(a),17,3,n%2?blue:ivory);
  }
 },
 emit(x,y,type,r,life,vx,vy,g,drift,c,delay=0){
  if(this.sprays.length>=44)this.sprays.shift();
  this.sprays.push({x,y,type,r,life,vx,vy,g,drift,c,t:tide.t+delay});
 },
 local(x,y){
  const p=this.placement;if(!p||this.stage!=='front')return null;
  const dx=x-p.x,dy=y-p.y;
  return [627+(dx*cos(p.a)+dy*sin(p.a))/p.s,627+(dy*cos(p.a)-dx*sin(p.a))/p.s];
 },
 hit(x,y){
  const q=this.local(x,y);if(!q)return '';
  const [u,v]=q;
  if(((u-318)/198)**2+((v-773)/226)**2<1)return 'palm';
  if(((u-495)/181)**2+((v-135)/140)**2<1)return 'pat';
  if(v>338&&v<597&&(u>145&&u<424||u>878&&u<1166))return 'pat';
  if(((u-670)/326)**2+((v-547)/283)**2<1)return v<390?'pat':'face';
  if(((u-647)/341)**2+((v-307)/263)**2<1)return 'pat';
  if(v<1254&&((u>32&&u<1223&&v>745)||(u>95&&u<1170&&v>574)||(u>207&&u<1079&&v>390)))return 'coat';
  return '';
 },
 pet(x,y){
  if(this.stage!=='front')return;
  if(this.hit(x,y)==='pat'){
   const dt=tide.t-this.lastPat;
   if(dt>.60)this.pat=0;
   if(this.patX!=null&&dt<.3)this.pat+=Math.min(40,Math.abs(x-this.patX));
   this.lastPat=tide.t;this.patX=x;
   if(this.pat>135&&tide.t-this.touch>1.23){this.pat=0;this.greet('pat',x,y)}
  }
 },
 greet(kind,x,y,express=false){
  if(this.stage!=='front')return;
  const t=tide.t;
  if(!express&&t-this.touch<.24)return;
  this.touch=t;this.kind=kind;this.until=t+16;
  if(!express)reaction.near='';
  const palm=kind==='palm';
  if(palm){this.palm=t;this.point=[x,y]}
  if(kind==='pat'){x=this.placement.x+186;y=this.placement.y-275}
  if(kind==='face'){x=this.placement.x+205;y=this.placement.y-66}
  if(express)return;
  const count=palm?24:12;
  for(let n=0;n<count;n++){
   const a=TAU*n/count+.18,r=58+random()*120,h=n%4===0;
   this.emit(x,y,h?'heart':'star',h?11+random()*10:5+random()*10,1.12+random()*.76,cos(a)*r,(palm?sin(a)*r:-108-random()*82),palm?48:16,random()*11,n%2?ivory:blue,random()*.11);
  }
 },
 tick(dt){
  const t=tide.t,flow=opt.motion/100;
  if(!this.active){
   if(!daily.tour&&!diary.visible&&!outing.active()&&!paused&&menu.hidden&&(trail.mode===3||(trail.mode===0&&t>=this.next&&(this.next<4||t-tide.cursor.time>8)&&!press))){
    this.enter(undefined,true);
   }else return false;
  }
  road.lastAction=t;
  const f=road.fish||tide.f;
  if(this.stage==='walk'||this.stage==='back'){
   const back=this.stage==='back';
   this.p=cap(this.p+dt*(back?-.49:1/this.speed));
   if(this.p>=1&&!back)this.arrive();
   if(this.p<=0&&back){
    const job=this.plan;this.reset();
    road.x=this.startX;road.y=road.base=this.startY;road.scale=this.startH/298;road.frame=5;road.bob=0;
    road.change('wave',1.35);
    tide.ring(road.x,road.y,115);
    if(job)job();
    return true;
   }
  }
  const p=this.p;
  if(this.stage==='front'){
   const age=t-this.since,touch=t-this.touch;
   if(trail.mode!==3&&t>this.until&&menu.hidden&&!press){this.exit();return true}
   const point=tide.cursor,active=1-gate((t-point.time-1.3)/1.46);
   const ax=active*cap((point.x-this.goal)/545,-1,1),ay=active*cap((point.y-428)/395,-1,1);
   const near=active*(1-gate((Math.hypot(point.x-this.goal,point.y-431)-56)/363));
   const follow=1-Math.exp(-dt*3.48),look=1-Math.exp(-dt*13.2);
   this.vx=mix(this.vx,ax,follow);this.vy=mix(this.vy,ay,follow);
   this.eyeX=mix(this.eyeX,ax,look);this.eyeY=mix(this.eyeY,ay,look);
   this.offset=mix(this.offset,near,follow);
   const tilt=sin(age*1.9)*.007,joy=Math.exp(-touch*3.5)*sin(touch*10.3),hello=sin(age*6.26)*Math.exp(-age*2.1);
   const pounce=cap(1-(t-this.palm)*2.6);
   const s=(966+19*sin(age*1.75)*flow+this.offset*79+9*this.vy+hello*34-17*joy)/1254;
   const x=this.goal+this.vx*43*flow+4.3*sin(age*1.08)+pounce*8;
   const y=969-603*s+16*this.vy+flow*(4*sin(age*2.1)+joy*20+hello*22);
   const a=flow*(this.vx*.054+tilt+joy*.041-hello*.069);
   this.placement={x,y,s,a};this.wink=0;
   this.blink=Math.max(tide.blink,gate(touch/.13)*(1-gate((touch-.44)/.21)));
   this.happy=gate(touch/.14)*(1-gate((touch-.63)/1.13));
   if(reaction.near&&touch<2.4)reaction.express(this,touch,flow);
   road.x=x;road.y=road.base=900;road.scale=1;road.carry=0;
  }else{
   const meters=1-(1-this.startH/1690)*p;
   const h=this.startH/meters;
   const step=p*10.6,foot=Math.floor(step);
   if(foot!==this.beat){
    this.beat=foot;
    if(p<.77&&foot%2===0){
     const x=road.x+((foot%4===0)?1:-1)*h*.093,y=cap(this.worldY,683,913);
     tide.ring(x,y,97+p*123);tide.splash(x,y,6,.48+p*.39);
    }
   }
   const b=.5+.5*cos(PI*step),rise=1-gate((p-.75)/.20);
   this.worldY=this.startY+(h-this.startH)*.167;
   const head=Math.max(13,this.worldY-h);
   this.height=h;this.footY=head+h-h*.029*b*rise-this.lift*(1-gate(p/.18));
   const walkX=mix(this.startX,this.goal,gate(p/.86));
   road.x=walkX+sin(step*PI*.5)*Math.min(h*.016,9)*rise;road.y=road.base=this.footY;
   road.scale=h/295;road.carry=0;
   this.pose=p<.718?[0,1,2,3][foot%4]:p<.779?4:p<.852?5:p<.93?7:6;
  }
  const k=1-Math.exp(-dt*4.32),a=gate(p);
  const fx=cap(road.x-mix(175,543,a),114,1450),fy=mix(503,286,a)+sin(2*t)*19;
  road.fish={...tide.f,x:mix(f.x,fx,k),y:mix(f.y,fy,k),a:.073*sin(t*2.21),s:.62+.24*a};
  this.sprays=this.sprays.filter(o=>t<o.t+o.life);
  return true;
 },
 draw(g){
  const t=tide.t;
  if(this.stage==='front'&&this.placement){
   const p=this.placement,u=(t-this.palm)/.89;
   g.save();g.translate(p.x,p.y);g.rotate(p.a);g.scale(p.s,p.s);g.translate(-627,-627);
   g.drawImage(portrait,0,0,1254,1254);
   window.nearEyes(g,portrait,t,this.eyeX,this.eyeY,this.blink,this.happy,this.wink);
   if(reaction.near)reaction.cheeks(g,t-this.touch);
   const pulse=.5+.5*cos(3.35*t);
   star(g,693,875,9+11*pulse,blue,pulse*.88,t*.23);
   const active=t-this.since;
   if(active<3.6){
    const f=active%1.23;
    glow(g,319,795,74,75,ivory,.14+.25*sin(f*PI));
    star(g,322,791,8+14*sin(f*PI),ivory,.72);
   }
   g.restore();
   if(u>=0&&u<1&&this.point){
    const [x,y]=this.point;
    glow(g,x,y,120,120,ivory,(1-u)**3*.95);
    g.save();g.globalAlpha=(1-u)**1.6;g.lineWidth=2.5;g.strokeStyle='#fff4d8';
    g.beginPath();g.arc(x,y,13+163*(1-(1-u)**2.3),0,TAU);g.stroke();
    g.strokeStyle='#9deaff';g.lineWidth=1;g.beginPath();g.arc(x,y,10+125*(1-(1-u)**2.2),0,TAU);g.stroke();g.restore();
   }
   for(const o of this.sprays)fleck(g,o,t);
  }else{
   const n=this.pose,f=n%4;
   const top=[9,9,10,9,451,451,451,454][n],bottom=[434,429,434,429,871,877,872,871][n];
   const anchor=[232,670,1116,1562,230,675,1110,1553][n];
   const sx=Math.floor(443.5*f),sy=n<4?0:444,hs=n<4?443:443;
   const k=this.height/(bottom-top),x=road.x+(sx-anchor)*k,y=this.footY;
   const stamp=()=>g.drawImage(stepsArt,sx*2,sy*2,886,hs*2,x,(sy-bottom)*k,443*k,hs*k);
   g.save();g.translate(0,y);
   if(y<956){
    if(!trail.dry){g.save();g.scale(1,-.47);g.globalAlpha=.26;stamp();g.restore()}
    g.fillStyle='#172b6445';g.beginPath();g.ellipse(road.x,0,this.height*.21,6,0,0,TAU);g.fill();
   }
   stamp();g.restore();
  }
 }
};
function callNear(x){
 if(trail.pin==='poster'){notice('已固定海上原画，取消固定后可以叫她走近');return}
 daily.user();
 if(paused)pause();
 if(!trail.pin&&(trail.mode===2||trail.mode===1)){opt.mode=0;settings()}
 visit.enter(x,false);hideMenu();
}
