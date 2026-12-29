const PI=Math.PI, TAU=2*PI, sin=Math.sin,cos=Math.cos,cap=(v,m=0,M=1)=>Math.max(m,Math.min(M,v));
const ease=x=>x*x*(3-2*x), gate=x=>ease(cap(x)), mix=(a,b,x)=>a+(b-a)*x;
let seed=91205;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const blue='#9bdfff',ivory='#fff4d6',pink='#ffb8d3',white='#ffffff',violet='#bbbdff';
const radiance=new Map();
function glow(g,x,y,w,h,col,a){
 if(a<.003)return;
 if(!radiance.has(col)){
  const c=document.createElement('canvas'); c.width=c.height=160;
  const z=c.getContext('2d'),f=z.createRadialGradient(80,80,0,80,80,80);
  for(const [n,k] of [[0,'ff'],[.15,'c8'],[.5,'52'],[.78,'11'],[1,'00']])f.addColorStop(n,col+k);
  z.fillStyle=f;z.fillRect(0,0,160,160);radiance.set(col,c);
 }
 g.globalAlpha=cap(a);g.drawImage(radiance.get(col),x-w,y-h,2*w,2*h);g.globalAlpha=1;
}
const starShape=new Path2D('M0 -1 C.052 -.13 .092 -.08 .76 0 Q.03 .025 0 1 Q-.03 .025 -.76 0 C-.092 -.08 -.052 -.13 0 -1');
function star(g,x,y,r,c,a,rot=0){
 if(a<.025||r<=0)return;
 glow(g,x,y,r*2.6,r*2.6,c,.35*a);g.save();g.globalAlpha=cap(a);g.translate(x,y);g.rotate(rot);
 g.scale(r,r);g.fillStyle=white;g.fill(starShape);g.beginPath();g.arc(0,0,.127,0,TAU);g.fill();g.restore();
}
const stars=Array.from({length:73},(_,i)=>({x:random()*785,y:random()*random()*356,
 r:1.1+random()**3*5,phase:random()*TAU,speed:.65+random()*1.3,c:i%3?blue:pink}));
const lightDots=Array.from({length:58},(_,i)=>({x:random()*1672,y:624+random()*305,
 r:1+random()*3,phase:random()*TAU,speed:.92+random()*1.65,c:i%2?ivory:blue}));
const dust=Array.from({length:29},(_,i)=>({x:random()*1610,y:random()*730,dx:8+random()*21,
 dy:9+random()*30,r:1+random()**2*4.5,phase:random()*TAU,speed:.4+random()*.71,c:[ivory,blue,pink][i%3]}));
function sky(g,t,f,flow){
 const flash=(.5+.5*cos(t*1.02))**14;
 glow(g,280,557,62+110*flash,5,ivory,.1+.20*flash);glow(g,280,557,38,31,'#ffc290',.14+.54*flash);
 glow(g,281,643,11,40,ivory,.04+.16*flash);
 const clear=(1-.95*atmo.day)*(1-.84*atmo.cloud);
 if(clear>.08)for(const o of stars){
  const pulse=(.5+.5*sin(t*o.speed+o.phase))**3;
  star(g,o.x,o.y,o.r*(.58+.55*pulse),o.c,(.14+.7*pulse)*clear);
 }
 star(g,674.7,79,11+4*sin(t*2),white,(.71+.24*sin(t*2))*clear);
 for(const o of dust){
  if(o.x>842&&o.x<1120&&o.y<342)continue;
  const a=t*o.speed*.65+o.phase,u=o.x+o.dx*sin(a),v=o.y+o.dy*cos(a*.95);
  const pulse=.5+.5*sin(a*2.36);
  glow(g,u,v,o.r*3.1,o.r*3.1,o.c,.15*pulse);glow(g,u,v,o.r,o.r,white,.62*pulse);
 }
 for(const o of lightDots){
  if(o.x>824&&o.x<1301&&o.y<805||o.x>903&&o.x<1034)continue;
  const p=(.5+.5*sin(t*o.speed+o.phase))**7;
  if(p<.01)continue;
  let x=o.x+6*sin(t*.71+o.phase),y=o.y+1.29*cos(t*.71+o.phase);
  glow(g,x,y,o.r*6,.85+o.r*.45,o.c,p*.64);glow(g,x,y,o.r*1.6,1,white,p);
  if(o.r>3.15)star(g,x,y,4.7*p,white,p*.94);
 }
 if(!trail.openSea)for(const [x,y,r,phase] of [[1056.3,296.3,8,1],[1186,585,4,4],[946,586,5,8],[1094,137,3,6],[1265,507,5,13],[489,286,7,4],[552,244,7,3],[561,306,5,7],[676,369,4,5],[810,763,6,1.4],[840,795,4,5.3],[581,878,9,4.5],[1142,879,6,3.2],[1325,824,5,9]]){
  let pulse=(.5+.5*sin(t*1.44+phase))**10;star(g,x,y,r*pulse,ivory,pulse*.91,.14*sin(t));
 }
 // 微风吹拂细发的自由端，固定发根不动。
 for(const [x,y,dx,dy,u,v,bx,by,k] of [[1277,159,39,-133,116,-61,104,-34,1],[1324,191,86,-52,154,-11,124,16,2],[1320,226,97,-32,139,43,88,57,3],[1262,241,94,7,92,126,28,107,4],[854,177,-23,37,-35,53,-59,39,6],[1250,139,28,-67,7,-97,-35,-49,7]]){
  if(trail.openSea)break;
  const a=flow*(3*sin(t*1.78+k)+1.1*sin(t*2.8)),b=flow*5*sin(t*1.47+k);
  g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+dx,y+dy+a,x+u+b,y+v+a*1.6,x+bx+b*1.52,y+by+a*2.09);
  g.lineWidth=.68;g.strokeStyle='rgba(255,228,234,.53)';g.stroke();
 }
 // 远空的划星，循环之间留出安静的间隙。
 const m=((t+12)%18)/1.8;
 if(m<1&&clear>.1)meteor(g,621-437*m,13+175*m,sin(PI*m)*clear,99);
 const m2=((t+11.7)%18)/1.66;
 if(m2<1&&clear>.1)meteor(g,626-402*m2,34+161*m2,sin(PI*m2)*.59*clear,65);
 if(!f)return;
 if(!road.on)glow(g,777,288,44,38,ivory,.16+.055*sin(t*2));
 if(road.on&&road.carry)return;
 glow(g,f.x-4,f.y+30,75,43,'#ffe5ba',.23+.06*sin(t*2)+.21*f.light);
 glow(g,f.x-1,f.y-18,105,70,blue,.085+.08*f.light);
 star(g,f.x+5,f.y-39,7,blue,(.5+.5*sin(t*2))**4);
}
function meteor(g,x,y,p,len){
 const grad=g.createLinearGradient(x,y,x+len,y-.4*len);
 grad.addColorStop(0,'#fff9ef');grad.addColorStop(.32,'#b9deffb0');grad.addColorStop(1,'#9dcbff00');
 g.save();g.globalAlpha=p;g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y-.4*len);g.lineWidth=1.25;g.strokeStyle=grad;g.stroke();g.restore();
 star(g,x,y,5,white,p);
}
function wave(g,t,r){
 const age=t-r.start,fade=gate(age/.12)*(1-gate((age-.32)/2)),sy=.068+.00049*(r.y-615);
 if(fade<.001)return;
 const radius=(1-Math.exp(-age*1.1))*r.radius;
 g.save();g.translate(r.x,r.y);g.rotate(-.029);
 for(let j=0;j<2;j++){
  const rw=radius-17*j;if(rw<.3)continue;
  for(let n=0;n<7;n++){
   let a=.9*n+.21*sin(.83*t+n*4)+j*2;
   const energy=fade*(.46+.38*sin(1.3*t+3.1*n))*(1-.43*j);
   g.globalAlpha=cap(energy*(r.radius<95?.45:.9));
   g.strokeStyle=(n%3===1)?'#ffe4c6':'#daeeff';
   g.lineWidth=.54+.6*energy;
   g.beginPath();g.ellipse(0,0,rw,rw*sy,0,a,a+.54+.15*sin(1.6*n+2*t));g.stroke();
   if(n%3===0)glow(g,rw*cos(a),rw*sy*sin(a),7,2.5,white,energy*.69);
  }
 }
 g.restore();
}
const heartPath=new Path2D('M0 .71C-.16 .54 -1.19 -.07 -.65 -.56 Q-.34 -.83 0 -.41 Q.34 -.83 .65 -.56 C1.19 -.07 .16 .54 0 .71');
function fleck(g,o,t){
 const u=(t-o.t)/o.life;if(u<0||u>1)return;
 const a=1-gate(u),x=o.x+o.vx*u+o.drift*sin(u*4.15),y=o.y+o.vy*u+o.g*u*u,r=o.r*(1-.36*u);
 if(o.type==='star'){star(g,x,y,r,o.c,a,o.vx*.02*u);return}
 if(o.type==='drop'){
  g.save();g.translate(x,y);g.rotate(o.vx*.014*(1-u));g.globalAlpha=a;
  const grad=g.createLinearGradient(-r,-r,r,r);grad.addColorStop(0,'#fffdf5');grad.addColorStop(.26,'#d3f5ff77');grad.addColorStop(.65,'#a5c8ff29');grad.addColorStop(1,'#fff6de');
  g.fillStyle=grad;g.lineWidth=Math.min(.97,r*.16);g.strokeStyle='#e1f3ffce';g.beginPath();g.ellipse(0,0,.87*r,1.04*r,0,0,TAU);g.fill();g.stroke();
  g.beginPath();g.ellipse(-.27*r,-.55*r,.31*r,.17*r,-.52,0,TAU);g.fillStyle=white;g.fill();g.restore();return;
 }
 if(o.type==='heart'){
  glow(g,x,y,2.7*r,2.7*r,pink,.52*a);
  g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(.24*sin(u*4+o.vx));g.scale(r,r);
  const h=g.createLinearGradient(-.3,-.8,.3,.9);h.addColorStop(0,'#fff5e9');h.addColorStop(.53,'#ffa6c4');h.addColorStop(1,'#ff80b6');
  g.fillStyle=h;g.fill(heartPath);g.lineWidth=.091;g.strokeStyle='#fff1eb';g.stroke(heartPath);g.restore();return;
 }
 glow(g,x,y,r*2,r*2,o.c,a*.45);glow(g,x,y,r,r,white,a);
}
