// 小剧场。每种动作有自己的节拍表、脚底锚点和道具轨迹。仅保留当前演出的图集。
const outing={
 spec:{
  rice:['rice',0,9.8,1],sleep:['sleep',0,18,1],
  read:['days0',0,9,1],paint:['days0',2,8.2,1],tea:['days1',0,8.5,1],fish:['days1',2,8.5,1],
  stars:['days2',0,9,1],letter:['days2',2,8.2,1],umbrella:['days3',0,7],snowman:['days3',2,7.2],
  stretch:['fun0',0,5.6],bubble:['fun1',0,8.8],kite:['fun2',0,9],photo:['fun3',0,6.8]
 },
 bubbles:[],popped:new Set(),cue:-99,
 active(){return road.on&&!visit.active&&!!this.spec[road.state]},
 // 离开小剧场时立即交还位图，正在解码的旧动作也不能再占用画布。
 release(){
  const item=this.item;
  if(!item)return;
  this.item=null;item.gone=true;item.ok=false;
  item.img?.close?.();item.img=null;
 },
 fetch(key,keepCurrent=false){
  const quality=opt.quality===1?.5:desired()===3840?1:.59,tag=key+'@'+quality;
  if(this.item?.tag===tag&&!this.item.failed)return this.item;
  if(!keepCurrent)this.release();
  const item={ok:false,tag,rects:cells[key]};
  // 从内嵌 WebP 解码到屏幕需要的尺寸，换动作时立刻释放上一张位图。
  item.promise=(async()=>{
   const url=atlas[key];
   try{
    const data=await (await fetch(url)).blob();
    if(item.gone)return;
    const [l,t,w,h]=cells[key].at(-1),W=l+w,H=t+h;
    const resizeWidth=Math.round(W*quality),resizeHeight=Math.round(H*quality);
    const img=await createImageBitmap(data,quality===1?{}:{resizeWidth,resizeHeight,resizeQuality:'high'});
    if(item.gone){img.close();return}
    item.rects=cells[key].map(([x,y,w,h])=>[x*img.width/W,y*img.height/H,w*img.width/W,h*img.height/H]);
    item.img=img;
   }catch{
    if(item.gone)return;
    const img=new Image();img.src=url;await img.decode();
    if(item.gone)return;
    item.img=img;
   }
   if(item.gone)return;
   item.ok=true;needsDraw=true;schedule();
  })().catch(()=>{item.failed=true;if(!item.gone)notice('这段动作暂时无法加载')});
  return item;
 },
 begin(id){
  const [key,start,,boat]=this.spec[id];
  this.item=this.fetch(key);this.start=start;this.key=key;this.boat=!!boat;
  this.origin={x:road.x,y:road.base,s:road.scale};this.cue=-99;
  this.bubbles=[];this.popped.clear();this.last=-1;this.photo=-1;this.stamp=0;
  this.prev=-1;road.frame=6;road.bob=0;road.carry=0;this.replyUntil=-1;
  this.layout(id,0,0);this.index=0;
 },
 layout(id,a,u){
  const L=1672*box[0],w=1672*box[2],k=opt.motion/100;
  const cam=gate(a/.62)*gate((road.wait-a)/.55);
  const zoom=(this.boat?(id==='sleep'?1.72:id==='rice'?1.64:id==='fish'?1.37:1.47):1.42);
  const s=Math.min(zoom,.94*w/(this.boat?585:411));
  const ground=trail.goal!=='sea';
  const base=ground?({rice:787,sleep:786,read:798,paint:802,tea:785,stars:800,letter:825}[id]||815):this.boat?701:818;
  let goal=cap(this.origin.x,L+w*.554,L+w*.69);
  if(opt.side===1)goal=L+w*.42;
  if(['kite','fish','bubble','stars','letter'].includes(id))goal=L+w*.64;
  const pad=s*(ground?(id==='sleep'?229:this.boat?210:id==='kite'?148:165):293);
  if(ground&&['rice','tea','sleep'].includes(id))goal=cap(id==='sleep'?929:982,L+.44*w,L+.61*w);
  if(ground&&id==='letter')goal=L+(w<1280?.64:.511)*w;
  if(ground&&id==='paint'&&w<1280)goal=L+.665*w;
  if(ground&&id==='stars')goal=L+.67*w;
  goal=cap(goal,L+Math.min(w*.5,pad),L+w-Math.min(w*.5,pad));
  let dx=0,dy=0;
  if(id==='kite'){dx=Math.min(170,w*.103)*(1-2*gate((u-.12)/.59));dy=-13*Math.abs(sin(a*11))*gate((u-.09)/.08)*gate((.74-u)/.14)}
  if(id==='umbrella'){dx=73*cos(PI*u);dy=-14*Math.abs(sin(a*4))}
  if(this.boat&&!ground){dx+=5*sin(a*1.38);dy+=3.4*sin(a*2.07)}
  road.x=mix(this.origin.x,cap(goal+k*dx,L+Math.min(w*.5,pad),L+w-Math.min(w*.5,pad)),cam);road.base=mix(this.origin.y,base,cam);
  road.y=road.base+cam*k*dy;
  road.scale=mix(cap(this.origin.s,.64,1),s,cam);
  this.tilt=(this.boat&&!ground?.009*sin(a*1.62):0)*k;
  this.cam=cam;
 },
 pose(id,a,u){
  if(id==='rice'){
   if(a-this.cue<1.55){const v=a-this.cue;return v<.32?1:v<.61?2:v<.85?3:4}
   if(u<.092)return 0;
   if(u<.657){const v=(u-.092)/.565*(road.wait>8?3:2)%1;return v<.23?1:v<.43?2:v<.61?3:4}
   return u<.75?5:u<.849?6:7;
  }
  if(id==='sleep'){
   if(road.wait-a<1.4)return 5;
   return a<.91?0:a<1.57?1:a<2.06?2:(a+1)%22>15?4:3;
  }
  if(id==='stretch')return u<.22?0:u<.46?1:u<.71?2:u<.81?1:3;
  if(id==='bubble'){
   const v=u*(road.wait<6?1:2)%1;return v<.18?0:v<.34?1:v<.68?2:3;
  }
  if(id==='kite')return u<.135?0:u<.68?1+Math.floor(a*7)%2:3;
  if(id==='photo')return u<.2?0:u<.34?1:u<.545?2:u<.65?1:3;
  if(id==='tea')return +((u*(road.wait>5?2:1)%1)>.39&&u<=.9);
  if(id==='read')return +((a%2.72)>1.92);
  if(id==='umbrella')return Math.floor(a*1.38)%2;
  if(id==='fish')return +(u>=.58);
  return +(u>=.54);
 },
 tick(dt){
  const r=road,id=r.state,t=tide.t;
  if((!this.item.ok||trail.key!==trail.goal)&&!daily.tour){
   if(this.item.failed){daily.asleep=false;daily.busyUntil=t+65;r.change('stand',2)}
   return;
  }
  r.age+=dt;
  const a=r.age,u=cap(a/r.wait);
  this.layout(id,a,u);
  const n=this.index=t<this.replyUntil?this.replyIndex:this.pose(id,a,u);
  if(n!==this.prev){
   this.stamp=a;
   if(id==='rice'&&(n===4||n===7)||id==='stretch'&&n===3||id==='paint'&&n===1||id==='snowman'&&n===1){
    for(let i=0;i<7;i++)tide.dot(r.x+(i%2?1:-1)*(105+random()*52)*r.scale,r.y-(168+random()*52)*r.scale,i%3?'star':'heart',10+9*random(),1.63,(i%2?1:-1)*52,-88-random()*76,16,11,i%2?pink:ivory,.11*i);
   }
   if(id==='photo'&&n===2)this.photo=a;
   this.prev=n;
  }
  if(['kite','umbrella'].includes(id)&&a>this.last+.41){
   this.last=a;tide.ring(r.x,r.base,104);tide.splash(r.x-36,r.base,6,.76);
  }
  const f=r.fish||tide.f,v=1-Math.exp(-dt*4.7);
  const side=id==='kite'||id==='bubble'||id==='fish'||id==='stars'||id==='letter'||id==='photo'?1:-1;
  const aim=cap(r.x+side*(this.boat?308:187)*r.scale+27*sin(t*1.7),box[0]*1672+107,(box[0]+box[2])*1672-76);
  r.fish={...tide.f,x:mix(f.x,aim,v),y:mix(f.y,r.y-r.scale*(id==='sleep'?146:209)+24*sin(t*1.42),v),a:.085*sin(t*2.18),s:mix(f.s,id==='sleep'?.48:.72,v)};
  if(u>=1&&!daily.tour){
   r.x=this.origin.x;r.base=r.y=this.origin.y;r.scale=cap(this.origin.s,.64,.96);r.face=1;r.frame=4;
   r.change('stand',1.4+random()*2.1);tide.ring(r.x,r.y,153);
  }
 },
 hit(x,y){
  const dx=(x-road.x)/road.scale,dy=(y-road.y)/road.scale;
  return Math.abs(dx)<(road.state==='sleep'?210:157)&&dy<14&&dy>(road.state==='sleep'?-219:-310);
 },
 react(x,y){
  if(!this.active())return false;
  const r=road;
  if(r.state==='sleep'){r.wait=r.age+1.39;twinkle(r.x+90,r.y-114);return true}
  if(r.state==='rice'&&Math.abs(x-r.x)<.32*300*r.scale&&y>r.y-180*r.scale){
   if(this.index>=7)r.age=.4;
   else if(r.age-this.cue>.31){this.cue=r.age;r.wait=Math.max(r.wait,r.age+2.6)}
   return true;
  }
  if(r.state==='fish'&&r.age<.57*r.wait){r.age=.58*r.wait;return true}
  if(r.state==='photo'){r.age=.335*r.wait;this.prev=-1;return true}
  return false;
 },
 pop(x,y){
  if(!this.active()||road.state!=='bubble')return false;
  for(const orb of this.bubbles){
   if(Math.hypot(x-orb.x,y-orb.y)<orb.r+10){
    this.popped.add(orb.i);twinkle(orb.x,orb.y);return true;
   }
  }
  return false;
 },
 // 每一帧按相同的膝盖或席子底边对齐。
 sprite(g,id,n,a){
  const key=this.key,src=this.item.rects[this.start+n];
  const [x,y,w,h]=cells[key][this.start+n],beat=a-this.stamp;
  g.save();
  if(id==='rice'){
   const seat=[211,207,204,205,207,208,206,213][n];
   const chew=n===4?sin(beat*17)*.016:0;
   const down=(n===1||n===3||n===5)?1:-1;
   const nod=Math.exp(-beat*6)*sin(beat*9)*down;
   g.rotate(nod*.033);g.translate(0,2.9*nod+3*chew);
   lens.blit(g,this.item,src,-seat*.683,-(n<4?431:429)*.683+chew*248,303,302-chew*248);
  }else if(id==='sleep'){
   const width=394,k=width/[652,651,658,657,655,654][n];
   const dx=[445,428,444,429,438,430][n];
   const dy=[338,338,245,245,291,291][n];
   const dh=sin(a*1.73)*1.18;
   lens.blit(g,this.item,src,-dx*k,-dy*k-dh,w/2.4*k,h/2.4*k+dh);
  }else{
   let foot=306;
   if(key==='fun2')foot=308;
   if(key==='days1')foot=304;
   if(id==='kite'&&(n===1||n===2))g.rotate((n===1?.025:-.03));
   if(id==='umbrella')g.rotate(.044*sin(3.5*a));
   if(id==='read'||id==='tea'||id==='letter'||id==='paint')g.rotate(.009*sin(2.49*a));
   if(id==='stretch'&&n===2)g.rotate(.045*sin(4*a));
   lens.blit(g,this.item,src,-157,-foot,314,314);
  }
  g.restore();
 },
 draw(g){
  if(!this.item.ok)return false;
  const {state:id,age:a,wait,x,y:bottom,scale:s}=road,u=a/wait,n=this.index,t=tide.t;
  g.save();g.translate(x,bottom);g.scale(s,s);g.rotate(this.tilt);
  if(trail.dry&&lens.on){
   lens.ground(g,this,id,n,a,t);
   if(this.boat)raft.accessories(g,id,t);
   this.sprite(g,id,n,a);
  }else if(trail.dry){
   const r=id==='sleep'?194:id==='snowman'?142:this.boat?112:76;
   g.save();
   if(trail.key==='lane'){
    g.scale(1,-.36);g.globalAlpha=.13;this.sprite(g,id,n,a);
   }
   g.restore();
   g.save();
   g.translate(id==='snowman'?-18:0,id==='sleep'?1:id==='snowman'?-11:['paint','stars','letter','read','tea','rice'].includes(id)?-7:-4);
   g.scale(r,id==='sleep'?27:this.boat?22:14);
   const shade=g.createRadialGradient(0,0,.07,0,0,1.18);
   shade.addColorStop(0,'#1a1b3d74');shade.addColorStop(.68,'#2221393a');shade.addColorStop(1,'#29254400');
   g.fillStyle=shade;g.fillRect(-1.2,-1.2,2.4,2.4);g.restore();
   if(this.boat)raft.accessories(g,id,t);
   this.sprite(g,id,n,a);
  }else{
  const sea=this.boat?59:0;
  g.save();g.translate(0,sea);g.fillStyle='#16215253';g.beginPath();g.ellipse(0,1,this.boat?258:101,this.boat?11:7,0,0,TAU);g.fill();
  g.scale(1,-.43);g.translate(0,-sea);
  g.globalAlpha=.215;
  if(this.boat)raft.draw(g,id,t,false);
  this.sprite(g,id,n,a);g.restore();
  if(this.boat)raft.draw(g,id,t,false);
  this.sprite(g,id,n,a);
  if(this.boat)raft.draw(g,id,t,true);
  }
  if(id==='rice'&&n<5&&lens.on)lens.steam(g,t);
  else if(id==='rice'&&n<5){
   for(let i=0;i<3;i++){
    const p=(a*.86+i/3)%1;
    g.save();g.translate(-13+18*i+3*sin(p*6),-115-p*61);g.lineCap='round';
    g.lineWidth=2.4;g.strokeStyle='rgba(255,255,245,'+sin(PI*p)*.56+')';
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(11,-12,-13,-17,2,-30);g.stroke();g.restore();
   }
  }
  if(id==='sleep'&&n>=3&&n!==5){
   for(let j=0;j<3;j++){
    const p=(a*.24+j/3)%1,v=-86+32*p+5*sin(p*6);
    g.save();g.globalAlpha=.92*sin(p*PI);g.translate(v,-129-p*84);g.rotate(-.23+.33*sin(p*5));g.scale(.58+p,.58+p);
    g.lineJoin=g.lineCap='round';g.beginPath();g.moveTo(-5,-5);g.lineTo(5,-5);g.lineTo(-5,5);g.lineTo(5,5);
    g.strokeStyle='#24377584';g.lineWidth=4.4;g.stroke();g.strokeStyle='#fffae2';g.lineWidth=2.6;g.stroke();g.restore();
   }
  }
  if(id==='kite')this.kite(g,a,u,n);
  if(id==='bubble')this.soap(g,a,u);
  if(id==='photo')this.polaroid(g,a,u);
  if(id==='fish'||id==='stars'||id==='letter')pastime(g,id,a,u,n);
  if(id==='paint'&&n)star(g,-115,-123,10+7*sin(t*5),ivory,.8);
  if(id==='snowman'&&!trail.dry){
   for(let j=0;j<24;j++){
    const p=(a*.3+j*.33+j*j*.07)%1;
    g.globalAlpha=.81*sin(p*PI);g.beginPath();g.arc(-245+((j*83)%439)+12*sin(p*9+j),-372+370*p,1.4+j%3*.62,0,TAU);
    g.fillStyle='#f6fcff';g.fill();
   }
  }
  if(id==='umbrella'&&!trail.dry){
   g.lineWidth=1.2;g.strokeStyle='#d6f7ffac';
   for(let j=0;j<26;j++){
    const p=(a*1.21+j*.63+j*j*.09)%1,dx=-236+((j*73)%487)-p*35;
    if(Math.abs(dx+12)<128&&p>.21)continue;
    g.globalAlpha=.81*sin(p*PI);g.beginPath();g.moveTo(dx,-380+380*p);g.lineTo(dx-1.2,-368+380*p);g.stroke();
   }
  }
  g.restore();return true;
 },
 soap(g,a,u){
  this.bubbles.length=0;
  const total=road.wait<6?1:2,period=road.wait/total;
  for(let i=0;i<total*8;i++){
   const p=(a-(Math.floor(i/8)+.36+.047*(i%8))*period)/3.45;
   if(p<0||p>=1||this.popped.has(i))continue;
   const r=(9+((i*17)%19))*gate(p*9);
   if(r<1)continue;
   const x=-112-p*(165+(i*49)%260)+8*sin(i+p*8),y=-184-p*(64+(i*81)%211)+11*cos(p*9+i);
   this.bubbles.push({x:road.x+x*road.scale,y:road.y+y*road.scale,r:r*road.scale,i});
   g.save();g.translate(x,y);g.globalAlpha=.9*gate((1-p)*4.5);
   const sheen=g.createRadialGradient(0,0,0,0,0,r);
   for(const [d,col] of [[0,'#b8d9ff12'],[.62,'#d1f7ff34'],[.84,'#83e8ff7a'],[1,'#ffaaddcf']])sheen.addColorStop(d,col);
   g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=sheen;g.fill();g.strokeStyle='#fff8fe';g.lineWidth=1.05;g.stroke();
   g.lineCap='round';g.lineWidth=2.5;g.beginPath();g.arc(0,0,r*.78,3.65,4.62);g.stroke();g.strokeStyle='#ffebb5';g.beginPath();g.arc(0,0,r*.85,.67,1.36);g.stroke();g.restore();
  }
 },
 kite(g,a,u,n){
  const [hx,hy]=[[-67,-132],[-117,-153],[-111,-198],[-76,-171]][n];
  const pointer=tide.cursor,focus=gate((1.75-(tide.t-pointer.time))/.9);
  const wind=focus*cap((pointer.x-road.x)/road.scale+320,-129,116);
  const rise=gate(u/.22)*gate((1-u)/.16);
  const left=(box[0]*1672-road.x)/road.scale+79;
  const end=Math.max(left,-375+62*sin(a*1.69)+wind+atmo.wind*29);
  const x=Math.max(left,mix(hx-63,end,rise)),y=Math.max(-road.y/road.scale+82,mix(hy-73,-413+29*cos(a*2.8)+focus*cap((pointer.y-213)/5,-38,74),rise));
  g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle='#fffdeaec';g.lineWidth=1.05;
  g.beginPath();g.moveTo(hx,hy);g.quadraticCurveTo((x+hx)*.5-31,(y+hy)*.5+49,x,y);g.stroke();
  g.translate(x,y);g.rotate(-.4+.2*sin(a*1.61));g.scale(.6+rise*.53,.6+rise*.53);
  const w=14*sin(a*3.8);
  g.strokeStyle='#ffb780';g.lineWidth=2;g.beginPath();g.moveTo(0,58);g.bezierCurveTo(-w,103,-45+w,109,-11,147);g.stroke();
  for(let i=0;i<3;i++){
   g.save();g.translate(-9-i*7-w*.27,79+i*23);g.rotate(.27*sin(i+a*3));
   g.fillStyle=i===1?'#ffcb82':'#ff8790';g.fill(new Path2D('M-10 -6L10 4L10 -6L-10 4Z'));g.restore();
  }
  const body=new Path2D('M0 -55L57 -11L0 61L-57 -11Z');
  g.fillStyle='#def5ff';g.fill(body);g.lineWidth=3.3;g.strokeStyle='#566599';g.stroke(body);
  g.fillStyle='#4fb6ea';g.fill(new Path2D('M0 -55L0 -11L-56 -11Z M0 -11L57 -11L0 60Z'));
  g.strokeStyle='#f7db8d';g.lineWidth=1.6;g.stroke(new Path2D('M0 -54V59M-56 -11H56'));
  g.fillStyle='#24458c';g.fill(new Path2D('M-23 1C-24 -18 1 -22 10 -8Q21 0 19 -12Q11 -21 15 -26L23 -18Q28 -22 32 -21Q34 -12 24 -9Q22 14 -2 15Q-20 16 -23 1Z'));
  g.fillStyle='#fff6dc';g.beginPath();g.arc(-14,-5,2.4,0,TAU);g.fill();g.restore();
 },
 polaroid(g,a,u){
  if(this.photo>=0){
   const p=cap((a-this.photo-.15)/.4);
   if(p>0&&p<1){glow(g,-58,-171,101,101,ivory,sin(PI*p));star(g,-58,-171,44,white,sin(PI*p))}
  }
  if(u<.63)return;
  const p=gate((u-.63)/.18)*gate((1-u)/.088);
  g.save();g.translate(Math.max((box[0]*1672-road.x)/road.scale+108,-111-149*p),-191-74*p);g.rotate(-.17+.035*sin(a*4));g.scale(.19+.81*p,.19+.81*p);
  g.fillStyle='#16204a36';g.fillRect(-91,-63,196,140);
  g.fillStyle='#fff8e9';g.fillRect(-98,-70,196,140);
  g.drawImage(trail.photo,-90,-62,180,101);
  g.translate(0,54);g.scale(10,10);g.fillStyle='#ff839d';g.fill(heartPath);g.restore();
 }
};
