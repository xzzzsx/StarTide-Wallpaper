// 画面以水平海岸线为锚点。保留原画左侧的桌面图标空间。
const coastMap=new Image();
const port=(()=>{
 const names=['自动','风车港','灯笼水乡','雪松钟楼','星轮码头','原海岸'];
 const bounds=[[0,327],[329,337],[671,334]];
 const lamps=[
  [[558,228],[612,225],[674,233],[710,229],[749,286],[898,268],[981,274],[1060,280],[1133,284],[1075,291],[1186,282],[361,247],[303,239],[856,195],[952,146]],
  [[213,553],[240,547],[267,544],[308,533],[378,538],[417,548],[448,555],[510,562],[566,583],[662,544],[711,554],[760,559],[940,553],[970,553],[996,554],[1034,565],[1064,552],[1113,564],[1148,583],[1206,540],[1283,592],[1320,492],[1320,448],[1320,410]],
  [[220,937],[278,930],[274,900],[386,901],[433,956],[586,947],[650,949],[676,951],[662,905],[790,921],[885,945],[879,816],[915,898],[961,953],[1059,929],[1151,941],[1188,961],[1236,964],[1297,928],[1344,934]]
 ];
 let state=0,old=0,since=-10,angle=0,lastT=0,boost=-20,special=0,visit=0;
 let still=null,prev=null;
 const base=620,origin=208,span=600,K=span/1536;
 const pick=()=>opt.coast||(nowScene.snow>.12?3:nowScene.rain>.08||nowScene.fog>.53?2:nowScene.night>.34||nowScene.sunset>.44||(nowScene.day<.2&&nowScene.sunset<.25)?4:1);
 function build(id,tone){
  const c=document.createElement('canvas');const [sy,h]=bounds[id-1];
  c.width=1536;c.height=h;
  const x=c.getContext('2d');
  x.drawImage(coastMap,0,sy,1536,h,0,0,1536,h);
  x.globalCompositeOperation='source-atop';
  const {night,day,cloud,sunset,snow}=atmo;
  const tint=(col,a)=>{x.globalAlpha=cap(a);x.fillStyle=col;x.fillRect(0,0,c.width,h)};
  tint('#adc9ff',.16+.15*cloud);
  tint('#faad87',.17*sunset);
  tint('#263f86',.05+.12*(1-day)+night*.34);
  tint('#bedcfc',snow*.16);
  return {id,c,h,sy,tone};
 }
 function switchTo(id,t){
  old=state;state=id;since=old?t:t-2;prev=still;still=null;
  const out=document.querySelector('#shoreText');if(out)out.textContent=names[id];
 }
 function mirror(g,b,alpha,t){
  // 十道不同相速的反光带，靠近堤岸清晰，远处随水波稀释。
  const {h,c}=b;
  const haze=(1-atmo.fog*.61)*alpha;
  for(let j=0;j<14;j++){
   const u=j/14,v=(j+1)/14;
   const y=h*K*.65*u*u,dy=h*K*.65*(v*v-u*u);
   const s=h*(1-v*v),p=h*(v*v-u*u);
   const sway=(.8+u*6)*sin(t*(.77+u*.61)+j*2.3);
   g.globalAlpha=.39*(1-u)**1.6*haze;
   g.save();g.translate(origin+sway,base+y+dy);g.scale(1,-1);
   g.drawImage(c,0,s,1536,p,0,0,span,dy+.7);g.restore();
  }
 }
 function rotor(g,t){
  g.save();g.translate(313,108);g.rotate(angle);g.transform(.88,-.042,0,1,0,0);
  for(let i=0;i<4;i++){
   g.rotate(PI/2);
   g.lineWidth=5;g.strokeStyle='#634d50';g.beginPath();g.moveTo(0,0);g.lineTo(0,-155);g.stroke();
   const a=g.createLinearGradient(-26,-120,0,-120);a.addColorStop(0,'#f5e2c0');a.addColorStop(.73,'#fff5d4');a.addColorStop(1,'#bfa691');
   g.fillStyle=a;g.lineWidth=1.75;g.beginPath();g.moveTo(-3,-47);g.lineTo(-25,-50);g.lineTo(-33,-149);g.lineTo(0,-153);g.closePath();g.fill();g.stroke();
   g.strokeStyle='#9c7f6a';g.lineWidth=1.7;g.beginPath();
   for(let y=60;y<151;y+=15){g.moveTo(-2,-y);g.lineTo(-22-y*.07,-y-1)}g.stroke();
  }
  g.fillStyle='#644950';g.strokeStyle='#ffdf9d';g.lineWidth=3;g.beginPath();g.arc(0,0,10,0,TAU);g.fill();g.stroke();
  g.restore();
 }
 function lamp(g,x,y,power,t,phase){
  const p=power*(.82+.18*sin(1.7*t+phase));
  glow(g,x,y,7.4,6.8,'#ffbc6b',p*.65);glow(g,x,y,2.7,2.6,'#fff7ca',p);
  if(phase%2===0){
   glow(g,x+sin(phase+t)*1.24,base+6,2.5,13,'#ffc37b',p*.45);
   glow(g,x+2.1*cos(phase+t),base+11+3.3*sin(t+phase),5.8,1.1,ivory,p*.81);
  }
 }
 function village(g,id,b,t,alpha,boosted){
  if(!b||id>3||id<1)return;
  const A=alpha*(.92-.39*atmo.fog-.069*atmo.rain),{sy,h,c}=b;
  const y0=base-h*K,lit=cap(.16+atmo.night*.86+atmo.sunset*.66+atmo.snow*.4+atmo.rain*.5+boosted);
  mirror(g,b,A,t);
  g.globalAlpha=A;g.drawImage(c,origin,y0,span,h*K);
  g.save();g.translate(origin,y0-sy*K);g.scale(K,K);
  if(id===1)rotor(g,t);
  if(id===3){
   g.fillStyle='#ffdf94';g.beginPath();g.arc(879,816,13,0,TAU);g.fill();
   const z=new Date(Date.now()+28800000);
   g.lineCap='round';g.lineWidth=2.9;g.strokeStyle='#442e4b';
   for(let [theta,len] of [[(z.getUTCHours()+z.getUTCMinutes()/60)*TAU/12,7.9],[z.getUTCMinutes()*TAU/60,11.4]]){
    g.beginPath();g.moveTo(879,816);g.lineTo(879+len*sin(theta),816-len*cos(theta));g.stroke();
   }
   for(let j=0;j<4;j++)for(let i=0;i<6;i++){
    const u=(t*.15+i/6+.21*j)%1;
    const x=[312,556,774,1287][j]+u*(atmo.wind*54+14)+7*sin(7*u+j);
    const y=[836,841,827,857][j]-u*99;
    glow(g,x,y,9+u*20,11+u*23,'#ffefde',A*(1-u)*.49);
   }
  }
  if(id===2){
   // 桥下灯影与升起的祈愿灯。
   const n=boosted>.04?12:4;
   for(let i=0;i<n;i++){
    const u=(t*.070+i*.277)%1;
    const x=274+((i*213)%821)+52*sin(4*u+i*1.75)+50*atmo.wind*u,y=536-u*478;
    const v=(i<4?1:boosted)*A*sin(u*PI)*(.74+boosted*.26);
    glow(g,x,y,38,43,'#ffb363',.46*v);
    g.globalAlpha=v;g.fillStyle='#ff8f4c';g.beginPath();g.moveTo(x-9,y-11);g.lineTo(x+9,y-11);g.lineTo(x+6,y+10);g.lineTo(x-6,y+10);g.closePath();g.fill();
    glow(g,x,y+5,9,11,'#fff8bb',v);
   }
  }
  g.restore();
  const points=lamps[id-1];for(let j=0;j<points.length;j++){
   const [x,y]=points[j];lamp(g,origin+K*x,y0+(y-sy)*K,lit*A,t,j);
  }
  g.globalAlpha=1;
 }
 function fireworks(g,t){
  const age=t-boost;
  if(age<0||age>3.75)return;
  for(let k=0;k<3;k++){
   const u=cap((age-k*.51)/2.42);if(u<=0||u>=1)continue;
   const x=[474,658,356][k],y=[307,218,185][k],col=[ivory,pink,blue][k];
   if(u<.26){const h=516-(516-y)*(u/.26);star(g,x,h,8,col,1);glow(g,x,h+16,3,27,col,.87);continue}
   const v=(u-.26)/.74,r=(1-(1-v)**3)*82;
   for(let j=0;j<26;j++){
    const a=j*TAU/26,r1=r*(j%2?.62:1);
    const X=x+r1*cos(a),Y=y+r1*sin(a)+v*v*39;
    glow(g,X,Y,5,5,col,(1-v)*.85);glow(g,X,Y,1.94,1.94,white,(1-v)*.96);
   }
  }
 }
 return {
  hit(x,y){return state>0&&state!==5&&x>263&&x<794&&y<621&&y>(state===4?415:497)},
  react(){boost=tide.landscape;special=state;visit++;if(state!==4)twinkle(state===1?330:615,502)},
  get current(){return !trail.dry&&state?state:pick()},
  get name(){return names[state]},
  draw(g,t,flow){
   const dt=Math.min(.12,Math.max(0,t-lastT));lastT=t;
   const id=(!daily.tour&&trail.pinCoast)||pick();if(id!==state)switchTo(id,t);
   const p=gate((t-since)/1.18),extra=1-gate((t-boost-1.54)/3.36);
   angle+=dt*(.23+.37*atmo.calm+1.96*extra)*flow;
   const tone=Math.round(atmo.night*7)+Math.round(atmo.day*6)*10+Math.round(atmo.sunset*4)*100+Math.round(atmo.cloud*3)*1000;
   if(id<4&&(!still||still.tone!==tone))still=build(id,tone);
   const part=(key,b,amount)=>{
    if(!key||key===5||amount<.001)return;
    g.save();g.globalAlpha=amount;
    if(key===4)window.paintPier(g,t,atmo,flow,trail.openSea);
    else village(g,key,b,t,amount,extra);
    g.restore();
   };
   if(p<1)part(old,prev,1-p);else prev=null;
   part(state,still,p);
   if(special===4&&id===4)fireworks(g,t);
  }
 }
})();
