// 点到什么就回应该部位。新插画只在互动时替换角色，地点、道具进度与作息分开。
// 台词选自已经配好的本地录音，包含原来仅在长按时播放的短句。
for(const v of Object.values(voices))bubbleIndex[v.line]??=v.asset;
const replies={
 shy:[[voices.click2.line,'好啦，允许你再摸一下。'],['凑近一点，有件小事想问。','我头上那撮毛，今天往哪边翘？'],['刚才在远处，忘了说一句。','嗨，今天见到你也很高兴。']],
 heart:[['嗨，今天见到你也很高兴。',voices.click4.line],[voices.click4.line,voices.idle3.line],['我来验收今天的击掌，手伸过来。','手掌借我，我再藏颗星星给你。']],
 wink:[['哦鲸鲸！你叫我呀？','我来验收今天的击掌，手伸过来。'],[voices.greet3.line,voices.eat1.line],['我有个特别小的秘密。','小鲸睡着以后，尾巴还在游。']],
 surprise:[[voices.greet2.line,'伸懒腰得从指尖一直伸到尾巴。'],['我听见很轻的一声咔哒。','别紧张，是发卡弹开了。'],['Token，Token！听见了吗？','这是我的小铁盆在打饭。']],
 pat:[...chatter.pat,chatter.stretch[3],['好啦，允许你再摸一下。','轻点轻点，发卡在这边。']],
 palm:[...chatter.palm,['手掌借我，我再藏颗星星给你。','啪！本鲸接住了。']],
 tail:[[voices.idle5.line,'小鲸今天学会了倒着游。'],['这只蓝色大肥鱼有点眼熟。','等一下，怎么和我一个尾巴？'],chatter.stretch[1]],
 sleep:[['嘘……小鲸已经睡着了。','被角留给它，枕头分我一半。'],[voices.sleep1.line,'就从这一朵浪，眯到下一朵。'],['我打算眯一小会儿。','被角留给它，枕头分我一半。'],['我梦见一座全是白饭的小岛。','醒来一看，枕头少了一个角。']]
};
const reactionFrames={shy:0,heart:1,wink:2,surprise:3,pat:4,tail:5};
const reaction={
 art:new Image(),kind:'',near:'',at:-10,pose:-1,side:1,queue:[],memory:[],puffs:[],lastPart:'',
 // 先用按下时的局部坐标区分脸、头发与道具。抬手时不再重算，避免她移动后点空。
 part(kind,x,y){
  if(kind==='poster'){
   if(x>1390&&y>220)return 'tail';
   if(y<163)return 'pat';
   return y<275&&x>895&&x<1070?'face':'coat';
  }
  if(kind==='walk')return 'coat';
  if(kind!=='actor')return kind;
  const r=road,u=(x-r.x)/r.scale,v=(r.y-y)/r.scale;
  if(!this.posed()){
   if(r.state==='sleep')return v>103||u<-36&&v>38?'sleep':'blanket';
   if(r.state==='rice'&&Math.abs(u)<99&&v<151)return 'rice';
   if(r.state==='fish'&&(v<154||u<-61))return 'fish';
   if(r.state==='photo'&&(v<160||u<-30&&v<219))return 'photo';
   if(r.state==='tea'&&Math.abs(u)<75&&v<147)return 'tea';
   if(r.state==='read'&&Math.abs(u)<105&&v<141)return 'read';
   if(r.state==='letter'&&Math.abs(u+17)<34&&v>116&&v<155)return 'letter';
  }
  const dir=this.posed()||outing.active()?1:r.face;
  if(u*dir>82&&v<160)return 'tail';
  if(v>215)return 'pat';
  if(v>128&&Math.abs(u)<95)return 'face';
  return 'coat';
 },
 choose(part){
  const pool=part==='face'?['shy','wink','heart','surprise']:
    part==='letter'?['heart','wink','surprise','shy']:
    part==='pat'?['pat','heart','shy','wink']:
    part==='palm'?['palm','surprise','heart','wink']:
    part==='tail'?['tail','surprise','wink','heart']:
    part==='coat'?['heart','surprise','wink','shy']:null;
  if(!pool)return part;
  // 每一轮先给出部位专属反应，余下不放回抽取。跨轮也不连续重复同一表情。
  if(this.lastPart!==part||!this.queue.length||tide.t-this.at>6){
   this.queue=[...pool];
   for(let i=this.queue.length-1;i>1;i--){
    const j=1+Math.floor(Math.random()*i);
    [this.queue[i],this.queue[j]]=[this.queue[j],this.queue[i]];
   }
  }
  this.lastPart=part;
  const i=this.queue.findIndex(k=>k!==this.kind||tide.t-this.at>6);
  return this.queue.splice(Math.max(i,0),1)[0];
 },
 line(key){
  const pairs=replies[key]||chatter[key]||chatter.close;
  const recent=chat.history,used=this.memory;
  const fresh=pairs.filter(p=>!recent.includes(p[0])&&!used.includes(p[0]));
  const next=fresh[0]||pairs.slice().sort((a,b)=>recent.lastIndexOf(a[0])-recent.lastIndexOf(b[0]))[0];
  used.push(next[0]);if(used.length>12)used.shift();
  return next;
 },
 cancelPose(){this.pose=-1},
 posed(){return this.pose>=0&&!visit.active&&road.on&&road.state===this.saved&&tide.t-this.at<2.28},
 hit(x,y){
  const [dx,dy]=this.offset(),u=(x-road.x)/road.scale-dx,v=(road.y-y)/road.scale+dy;
  return u>-152&&u<155&&v>-14&&v<318;
 },
 play(hit){
  const {kind,x,y,part}=hit;
  const mood=this.choose(part),near=visit.stage==='front';
  const local=near&&visit.local(x,y);
  this.side=local?(local[0]<680?1:-1):(x<road.x?1:-1);
  this.kind=mood;this.at=tide.t;this.near='';this.cancelPose();
  let key=mood;
  if(kind==='whale'){
   key='hug';
   if(!road.on)tide.click(x,y);
   else if(!visit.active&&!daily.tour){daily.user();road.play('hug')}
  }else if(near){
   this.near=mood;visit.greet(part,x,y,true);
  }else if(!visit.active&&!road.on){
   tide.click(x,y);tide.happyAt=tide.t;tide.nextBlink=tide.t+2.8;
  }else if(!visit.active&&kind==='actor'&&road.state===hit.state){
   const r=road;
   if(!daily.tour&&part!=='sleep')daily.user();
   if(part==='sleep'||part==='blanket'){
    key='sleep';
    if(part==='blanket'&&!daily.tour){outing.replyUntil=-1;outing.react(x,y)}
    else if(part==='sleep'&&r.wait-r.age>1.6){
     outing.replyUntil=tide.t+1.25;outing.replyIndex=outing.index===4?2:4;
    }
   }else if(part==='tea'||part==='read'){
    outing.replyUntil=tide.t+1.35;
    outing.replyIndex=1-outing.index;
   }else if(part==='rice'||part==='fish'||part==='photo'){
    if(!daily.tour||part==='rice'){
     if(part==='fish'&&r.age>=r.wait*.57)r.age=r.wait*.38;
     else outing.react(x,y);
    }
   }else if(!daily.tour){
    this.saved=r.state;
    this.pose=reactionFrames[mood]??2;
    r.lastAction=tide.t;
   }
  }
  this.splash(x,y,mood);
  // 手掌的光圈、头顶的回应与对话跟着手势变化，预览不跳段。
  if(part==='palm'&&mood!=='heart')key='palm';
  if(part==='pat'&&mood!=='shy')key='pat';
  if(part==='tail')key='tail';
  if(part==='letter')key='letter';
  chat.respond(key,this.line(key));
 },
 splash(x,y,k){
  const color=k==='shy'||k==='heart'?pink:k==='surprise'||k==='palm'?ivory:blue;
  this.x=x;this.y=y;this.color=color;
  const soft=k==='sleep'||k==='blanket',amount=soft?5:12;
  for(let i=0;i<amount;i++){
   const a=TAU*i/amount+.3,r=soft?46:65+random()*56;
   const heart=['shy','pat','heart','whale'].includes(k)&&i%3===0;
   const type=heart?'heart':k==='tail'||k==='whale'?'drop':'star';
   this.puffs.push({x:x+cos(a)*16,y:y+sin(a)*16,type,r:heart?13+random()*8:6+random()*9,life:1.09+random()*.5,
    vx:cos(a)*r,vy:sin(a)*r-(heart?107:37),g:heart?-13:18,drift:7,c:i%2?color:ivory,t:tide.t+(i%3)*.06});
  }
  if(this.puffs.length>44)this.puffs.splice(0,this.puffs.length-44);
 },
 // 四个全身姿势按鞋底对齐，脚下的投影、船板、水中倒影各自保留。
 offset(){
  const a=tide.t-this.at,k=opt.motion/100,p=gate(a/.18)*gate((2.28-a)/.29);
  const hop=this.pose===3?sin(PI*cap((a-.05)/.54)):this.pose===5?sin(PI*cap((a-.06)/.88)):0;
  const tilt=[-.038+.034*sin(5*a),.05*sin(4.9*a),.052+.03*sin(4.3*a),-.046*sin(9*a),.046*sin(6.5*a),.088*sin(5.4*a)][this.pose];
  return [0,-hop*(this.pose===5?65:42)*k,tilt*k*p];
 },
 drawPose(g){
  const r=road,n=this.pose,s=r.scale,[dx,dy,tilt]=this.offset();
  const a=tide.t-this.at;
  const wet=!trail.dry,boat=wet&&outing.active()&&outing.boat;
  const x0=n%2*627,y0=n>1?627:0,foot=[621,618,615,615][n],anchor=[317,300,289,276][n];
  const render=()=>{
   g.save();g.translate(dx,dy);g.rotate(tilt);
   // 摸头时蹲下来托腮，摸尾巴则举起双手，和比心、惊喜用不同动作。
   if(n===4)g.drawImage(poses,314,626,313,304,-154,-290,313,304);
   else if(n===5)g.drawImage(poses,941,311,313,315,-148,-282,313,315);
   else g.drawImage(this.art,x0,y0,627,627,-anchor*.49,-foot*.49,307.23,307.23);
   const pulse=gate(a/.27)*gate((2.26-a)/.34);
   if(n===1){
    const beat=1+.13*sin(10*a);
    glow(g,5,-153,35*beat,32*beat,pink,pulse*.83);
    fleck(g,{x:5,y:-153,type:'heart',r:14*beat*pulse,life:1,t:0,vx:0,vy:0,g:0,drift:0},0);
   }else if(n===0){
    glow(g,-23,-177,17,10,'#ff7486',.66*pulse);
    glow(g,21,-189,17,10,'#ff7486',.66*pulse);
   }else if(n===2)star(g,-42,-210,18,ivory,pulse,.4*a);
   else if(n===3)for(let j=0;j<3;j++)star(g,66+j*18,-264+j*14,14-j*2,ivory,pulse,.5*a);
   g.restore();
  };
  g.save();g.translate(r.x,r.y);g.scale(s,s);
  const lift=Math.max(0,(r.base-r.y)/s);
  if(wet&&lift<24){
   g.save();g.translate(0,boat?85:0);g.scale(1,-.42);g.globalAlpha=.18;
   if(boat)raft.draw(g,r.state,tide.t,false);
   render();g.restore();
  }
  if(boat)raft.draw(g,r.state,tide.t,false);
   if(!wet&&lens.on){
    glow(g,12,lift+1,112,16,'#24214a',.37);
    glow(g,0,lift,63,8,'#181337',.48);
   }else{g.fillStyle='#1c295847';g.beginPath();g.ellipse(0,lift+1,70+dy*.29,8,0,0,TAU);g.fill()}
  render();
  if(boat)raft.draw(g,r.state,tide.t,true);
  g.restore();
 },
 express(v,a,flow){
  const k=this.near,p=v.placement,fade=gate(a/.22)*gate((2.22-a)/.69);
  const nod=gate(a/.16)*gate((1.24-a)/.4),s=this.side;
  if(k==='shy'){
   v.eyeX=mix(v.eyeX,s*.96,fade);v.eyeY=mix(v.eyeY,.85,fade);
   v.blink=Math.max(tide.blink,gate(a/.16)*gate((.66-a)/.18));v.happy=.78*fade;
   p.a+=s*.063*fade*flow;p.y+=24*fade*flow;p.x+=s*19*fade*flow;
  }else if(k==='wink'){
   v.wink=s*gate(a/.12)*gate((1.05-a)/.21);v.blink=tide.blink;v.happy=fade;
   p.a-=s*.065*nod*flow;
  }else if(k==='pat'){
   v.blink=Math.max(v.blink,gate(a/.17)*gate((1.38-a)/.24));v.happy=fade;
   p.y+=(17-9*cos(a*10))*fade*flow;p.a+=sin(a*6.2)*.038*fade*flow;
  }else if(k==='surprise'){
   v.blink=tide.blink;v.happy=0;
   p.y-=14*nod*flow;p.s+=.029*nod*flow;
  }else if(k==='heart'){
   v.blink=Math.max(v.blink,nod);v.happy=fade;p.a+=.051*fade*flow;
  }
 },
 cheeks(g,a){
  const k=this.near;
  if(k!=='shy'&&k!=='heart'&&k!=='wink')return;
  const f=gate(a/.25)*gate((2.21-a)/.62);
  if(f<.01)return;
  if(k==='shy'){
   for(const [x,y] of [[571,653],[794,622]]){
    glow(g,x,y,87,44,'#ff6477',.64*f);
    g.save();g.translate(x,y);g.rotate(-.15);g.globalAlpha=f*.55;
    g.lineCap='round';g.strokeStyle='#dd5269';g.lineWidth=2.2;
    for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(9*i,-8);g.lineTo(9*i-6,8);g.stroke()}
    g.restore();
   }
  }else if(k==='wink'){
   star(g,this.side===1?468:895,this.side===1?565:519,26,ivory,f,a);
  }else{
   glow(g,705,893,91,76,pink,.83*f);
   fleck(g,{type:'heart',x:705,y:893,r:(30+4*sin(9*a))*f,t:0,life:1,vx:0,vy:0,g:0,drift:0},0);
  }
 },
 draw(g){
  if(press?.kind&&press.doTap){
   g.save();g.strokeStyle='#fff4e4db';g.lineWidth=2.3;g.beginPath();g.arc(press.x,press.y,19,0,TAU);g.stroke();g.restore();
  }
  if(!this.puffs.length)return;
  const a=(tide.t-this.at)/.54;
  if(a<1){
   g.save();g.globalAlpha=(1-a)**1.5;g.strokeStyle=this.color;g.lineWidth=3.2;
   g.beginPath();g.arc(this.x,this.y,14+64*(1-(1-a)**2),0,TAU);g.stroke();g.restore();
  }
  for(let i=this.puffs.length-1;i>=0;i--){
   const o=this.puffs[i];
   if(tide.t-o.t>=o.life)this.puffs.splice(i,1);else fleck(g,o,tide.t);
  }
 }
};
