// 木筏局部坐标，所有特效仅由本段动作的时钟和手绘帧驱动。
const pastime=(()=>{
 const shapes=new Map();
 function paint(g,d,fill,stroke=null,w=1){
  if(!shapes.has(d))shapes.set(d,new Path2D(d));
  const p=shapes.get(d);
  if(fill){g.fillStyle=fill;g.fill(p)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
 }
 function oval(g,x,y,rx,ry,c,rot=0){
  g.beginPath();g.ellipse(x,y,rx,ry,rot,0,TAU);g.fillStyle=c;g.fill();
 }
 function cut(g,x,y,X,Y,c,w){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke();
 }
 function tw(g,x,y,r,k,c=ivory){
  if(k<=.004)return;
  g.save();star(g,x,y,r,c,k*g.globalAlpha);g.restore();
 }
 function koi(g,a){
  const outline='#853d48',cream='#fff5cc';
  g.save();g.translate(-16,0);g.rotate(.46*sin(a*12));
  paint(g,'M1 0Q-6-11-25-12Q-16-5-16 0Q-17 7-24 13Q-9 11 1 0Z','#ff8854',outline,1.3);
  paint(g,'M-7 0L-19-9M-8 1L-19 9',null,cream,1);g.restore();
  paint(g,'M-8-8Q-5-19 7-15L9-7M-10 7Q-10 17-2 16L7 7','#ffae4a',outline,1.2);
  const h=g.createLinearGradient(0,-12,0,10);
  h.addColorStop(0,'#ffbb3f');h.addColorStop(.55,'#ff7036');h.addColorStop(1,cream);
  paint(g,'M-19 0C-6-17 13-16 18-3Q21 5 13 9Q-1 17-19 0Z',h,outline,1.2);
  paint(g,'M-12-5Q-9 5-4 8L0 10Q-6 1-5-9Z','#fff3d3');
  paint(g,'M2 1Q-3-3-8 1Q-3 8 2 3','#ffce56',outline);
  oval(g,9,-3,4.5,5,cream);oval(g,10,-3,3.25,3.9,'#31254c');oval(g,11,-4.25,1.29,1.29,white);
  oval(g,8,3,3.75,1.4,'#fc8790');oval(g,17,1,1.8,2.1,outline);
 }
 function wake(g,x,y,k){
  if(k<0||k>1)return;
  g.save();g.translate(x,y);
  g.globalAlpha*=1-k*k;
  for(let i=0;i<13;i++){
   const s=(i%2?-1:1)*(i*3+13),h=24+25*cos(i*3.7);
   oval(g,s*(k+.29),-4*h*k*(1-k),1.5,3.1,'#e1fcff',s*.019);
  }
  for(let j=0;j<3;j++){
   g.beginPath();g.ellipse(0,0,11+k*(62-j*12),1.4+k*(8-j*2),0,.24,2.96);
   g.strokeStyle=j===1?'#96e9ff':'#fff7d9';g.lineWidth=2-j*.6;g.stroke();
  }
  g.restore();
 }
 function fishing(g,a,u,n){
  const rise=gate((u-.57)/.117),dip=gate((u-.77)/.17);
  const tug=gate((u-.39)/.055)*(1-gate((u-.53)/.05));
  const anchor=-337+9*sin(2*a);
  const yWater=58+1.15*sin(a*4);
  const bob=yWater+2.3*sin(a*5.3)+tug*(4.6-6*cos(a*20));
  const x=mix(anchor,-251+sin((u-.613)*32)*16,rise)-dip*21;
  const y=mix(bob,-152+8*sin(a*8),rise)+159*dip*dip;
  const rodX=n?-137:-149,rodY=n?-280:-250;
  const lineX=x-19-18*(1-rise),lineY=mix(rodY,y,.4)-11;
  if(!n){
   // 近水的鱼影和浮漂下的水纹。
   const fx=mix(-513,anchor,gate((u-.09)/.42));
   g.save();g.globalAlpha*=gate((u-.03)/.07)*.45*(1-gate((u-.5)/.06));
   g.translate(fx,66+sin(a*5)*2);g.scale(.98,.55);koi(g,a);g.restore();
   for(let i=0;i<3;i++){
    const r=(a*.73+i/3)%1;
    g.save();g.globalAlpha*=(1-r)*.8;
    g.strokeStyle='#f6ffff';g.lineWidth=1.4;
    g.beginPath();g.ellipse(anchor,yWater,11+r*29,2+r*4,0,.2,6.1);g.stroke();g.restore();
   }
  }
  g.beginPath();g.moveTo(rodX,rodY);g.quadraticCurveTo(lineX,lineY,x,y);
  g.strokeStyle='#2535538a';g.lineWidth=2.36;g.stroke();
  g.strokeStyle='#fff7e6';g.lineWidth=1.08;g.stroke();
  g.save();g.translate(x,y);g.rotate(-.28+.08*sin(a*3.1)+.22*tug*sin(a*12));
  cut(g,0,-16,0,5,'#723f54',2.3);
  oval(g,0,-4,5.4,8.4,'#733853');oval(g,0,-4,4.3,7.3,'#fff5cc');
  paint(g,'M-4.3-4C-4.3-13 4.3-13 4.3-4Z','#ff555b');oval(g,-1.7,-7,1.15,1.2,white);
  g.restore();
  if(u>.575&&u<.926){
   const f=cap((u-.769)/.149);
   const launch=gate((u-.766)/.12);
   const fx=mix(x-5,-263-157*f,launch),fy=mix(y+25,-126-102*f+305*f*f,launch);
   g.save();g.globalAlpha*=gate((u-.575)/.028)*(1-gate((u-.908)/.015));
   g.translate(fx,fy);g.rotate(-1.36+.18*sin(a*12)-launch*(1.12+2.03*f));g.scale(1.31,1.31);koi(g,a);g.restore();
   if(f<.25)tw(g,fx-29,fy-12,10,gate((u-.63)/.046));
  }
  wake(g,anchor,yWater,(u-.573)/.16);wake(g,-420,58,(u-.908)/.094);
 }
 function stargaze(g,a,u,n){
  // 小鲸座从头到尾点亮，弧线随呼吸上下浮动。
  const points=[[-90,5],[-81,-19],[-54,-33],[-20,-30],[9,-10],[39,0],[62,-12],[54,-36],[72,-27],[80,-13],[105,-17],[94,0],[69,3],[49,24],[9,36],[-21,31],[-38,43],[-41,25],[-74,22],[-90,5]];
  const fade=gate((u-.043)/.18)*(1-gate((u-.86)/.135)),pos=cap((u-.089)/.56)*19;
  const lo=(box[0]*1672-road.x)/road.scale;
  const x=Math.max(lo+134,-395+18*sin(a*.62)),y=Math.max(104-road.y/road.scale,-380+9*sin(a*1.58));
  const lx=n?-133:-122,ly=n?-199:-218;
  tw(g,lx,ly,6+5*gate(u/.18),.57+.26*sin(a*6),blue);
  if(fade<.005)return;
  g.save();g.globalAlpha*=fade;
  const beam=g.createLinearGradient(lx,ly,x,y);beam.addColorStop(0,'#fffef4a9');beam.addColorStop(.91,'#a1c6ff00');
  g.beginPath();g.moveTo(lx,ly);g.lineTo(x-55,y+49);g.lineTo(x+47,y-53);g.fillStyle=beam;g.fill();
  g.translate(x,y);g.rotate(-.17+.038*sin(a*2));const span=cap((-lo-123)/215,.65,1.29);g.scale(span,span);
  g.save();glow(g,0,0,182,82,'#93cbff',.27*g.globalAlpha);g.restore();
  g.beginPath();g.moveTo(...points[0]);
  for(let i=0;i<19&&i<=pos;i++){
   const [p,q]=points[i],[X,Y]=points[i+1],v=cap(pos-i);
   g.lineTo(mix(p,X,v),mix(q,Y,v));
  }
  g.strokeStyle='#c1f0ffed';g.lineWidth=1.06;g.stroke();
  if(pos>18){
   g.save();g.globalAlpha*=gate(pos-18);
   g.fillStyle='#8fceff42';g.fill();
   oval(g,-61,2,3,3,white);
   paint(g,'M-41-37Q-41-56-54-53M-37-38Q-32-56-22-51',null,'#f8fffc',1.6);g.restore();
  }
  for(let i=0;i<19&&i<=pos;i++){
   const [px,py]=points[i];
   tw(g,px,py,3.7+1.97*cos(i*2+a*4)+((i%3===0)?3:0),.89,i%2?blue:ivory);
   oval(g,px,py,1.26,1.26,white);
  }
  g.restore();
  if(n){
   const f=cap((u-.57)/.31);
   if(f>0&&f<1){
    g.save();meteor(g,-298-327*f,-451+131*f,sin(f*PI)*g.globalAlpha,81);g.restore();
   }
  }
 }
 function mail(g,a,u,n){
  if(!n){
   const p=sin(a*11);
   tw(g,-19+p*3,-86+cos(a*12)*3,4,.63+.24*sin(a*9));
   return;
  }
  const f=cap((u-.584)/.40);
  if(f<=0)return;
  const t=gate(f),fade=gate(f/.06)*(1-gate((f-.861)/.137));
  // 信笺的心形封蜡化成纸飞机，飞向邮筒。
  function path(q){
   const curl=sin(q*TAU);
   const post=trail.key==='post',left=box[0]*1672;
   const tx=post?(Math.max(left+52,382+trail.offset)-road.x)/road.scale:Math.max(-594,(left+60-road.x)/road.scale);
   const ty=post?(512-road.y)/road.scale:-419;
   return [mix(-20,tx,q)-23*curl-70*sin(PI*q)*Math.exp(-q*6)*4,mix(-140,ty,q)-170*sin(PI*q)-32*sin(3*PI*q)];
  }
  const [x,y]=path(t);
  g.save();g.globalAlpha*=fade;
  for(let i=0;i<38;i++){
   const z=t-.0085*i;if(z<=0)break;
   const [cx,cy]=path(z),s=1-i/38;
   oval(g,cx,cy,1.2*s,1.2*s,'#fff7ddcb');
   if(i%7===3)tw(g,cx+sin(i*5+a*4)*7,cy+cos(i+a*4)*10,5*s,s,pink);
  }
  g.translate(x,y);const zoom=1.07-.42*t;
  g.scale(zoom,zoom);
  if(f<.27){
   g.rotate(-.33*sin(f*7));g.scale(1+3*f,1+3*f);
   paint(g,'M0 6Q-12-4-5-6Q-2-7 0-4Q5-10 7-4Q8-1 0 6Z','#ff869b','#fff7dc',1.15);
   oval(g,-3,-4,.9,.7,white);
  }else{
   const [dx,dy]=path(t+.003);
   g.rotate(Math.atan2(y-dy,x-dx));
   paint(g,'M-46 0L31-19L22 0L30 21Z','#fff3d1','#8c5771',1.5);
   paint(g,'M-46 0L17-5L22 0L30 21L11 9Z','#bdddfa','#586999',1.06);
   paint(g,'M-46 0L29 20L34 3L10-1Z','#fffaf2','#776187',1.1);
   paint(g,'M-46 0L17-5L30-18Z','#ffe1c3');
   paint(g,'M9 11Q-1 1 5 2L9 5Q15 0 15 6Z','#ee7293');
  }
  tw(g,0,0,34,Math.exp(-((f-.27)**2)/.0016));
  g.restore();
 }
 return function pastime(g,id,a,u,n){
  g.save();g.lineJoin='round';g.lineCap='round';
  if(id==='fish')fishing(g,a,u,n);
  if(id==='stars')stargaze(g,a,u,n);
  if(id==='letter')mail(g,a,u,n);
  g.restore();
 };
})();
