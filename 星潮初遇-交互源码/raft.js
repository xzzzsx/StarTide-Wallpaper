// 海上生活小屋。以甲板上的坐垫为原点，静物只绘制一次，暖灯、白汽和浪花按秒更新。
const raft=(()=>{
 'use strict';
 const {sin,cos,PI}=Math, circle=PI*2, clip=x=>Math.max(0,Math.min(1,x));
 const ink='#463e64',rim='#fff3d4',navy='#304479',brass='#ed9a5c',cream='#f8e6bf';
 let g,cache='',canvas,cover,top,light,depth;
 const stroke=(p,c,w)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(p)};
 const fill=(p,c,s,w=1.5)=>{if(c){g.fillStyle=c;g.fill(p)}if(s)stroke(p,s,w)};
 const path=(data,...a)=>fill(new Path2D(data),...a);
 const line=(data,c,w=1.5)=>stroke(new Path2D(data),c,w);
 function oval(x,y,r,h,c,s,w,a=0){
  const p=new Path2D();p.ellipse(x,y,r,h,a,0,circle);fill(p,c,s,w);
 }
 function rect(x,y,w,h,r,c,s,d){
  const p=new Path2D();p.roundRect(x,y,w,h,r);fill(p,c,s,d);
 }
 function grad(x,y,X,Y,...colors){
  const f=g.createLinearGradient(x,y,X,Y);
  colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f;
 }
 function mist(x,y,r,h,alpha){
  if(alpha<.01)return;
  g.save();g.translate(x,y);g.scale(r,h);g.globalAlpha*=alpha;
  const f=g.createRadialGradient(0,0,0,0,0,1);
  f.addColorStop(0,'#fff9bd');f.addColorStop(.43,'#ffb95a90');f.addColorStop(1,'#ff8b5700');
  g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
 }
 function star(x,y,r,a){
  const p=new Path2D();
  for(let j=0;j<10;j++){
   const h=a+PI*j/5,b=(j%2?.54:1)*r;
   p.lineTo(x+b*sin(h),y-b*cos(h));
  }
  p.closePath();fill(p,grad(x,y-r,x,y+r,'#fffde9','#ffe497','#ff9c54'),'#bb705d',1.35);
  oval(x-r*.18,y-r*.26,.21*r,.12*r,'#fffde7');
 }
 function whale(x,y,s,c){
  g.save();g.translate(x,y);g.scale(s,s);
  path('M-15 4C-13-10 2-10 7 1Q12 5 12-3Q5-6 9-10Q14-10 15-7Q17-11 22-10Q23-4 16-3C15 12-14 13-15 4Z',c);
  line('M-7-10q0-7-5-6M-5-10q2-7 5-4',c,2.1);oval(-8,1,1.25,1.25,navy);g.restore();
 }
 function mooring(x,y){
  g.save();g.translate(x,y);
  rect(-10,-37,20,49,5,grad(-10,0,10,0,'#ffda96','#d8855c','#80546b'),ink);
  oval(0,-35,10,3.6,cream,ink);oval(0,-35,6.2,1.8,null,'#cf885b',1);
  for(let j=0;j<3;j++)rect(-12,-26+j*5,24,5,2.5,grad(-10,0,10,0,'#fff9ca','#f9bd74','#b7725f'),'#7d4b50',1);
  g.restore();
 }
 function buoy(x,y){
  g.save();g.translate(x,y);g.rotate(.31);
  oval(0,0,25,24,null,ink,4);oval(0,0,25,24,null,cream,1.9);
  oval(0,0,18,18,null,ink,14);
  oval(0,0,18,18,null,grad(0,-23,0,23,'#fff9e0','#fff2ea','#bcaac6'),11);
  const red=grad(0,-24,0,23,'#ffccb1','#fb7969','#bc4860');
  for(let j=0;j<4;j++){
   const a=PI*.5*j,p=new Path2D();p.arc(0,0,18,a-.37,a+.37);g.lineCap='butt';stroke(p,red,11);g.lineCap='round';
  }
  line('M-18-5Q-14-18 1-18','#fffefaab',2.6);g.restore();
 }
 function platform(){
  oval(0,49,266,18,'#12306362');
  path('M-256 22L-231 53Q-227 58-218 58H218Q228 58 233 51L256 22Z',grad(0,24,0,60,'#9d6565','#684a63','#384876'),ink,2);
  rect(-247,27,494,23,9,grad(0,30,0,51,'#814c55','#be7061','#9c5859'),ink,2);
  line('M-235 44H235','#ffc4807a',1);
  // 透视收窄的六道原木板，纹理固定在各自的木板上。
  for(let i=0;i<6;i++){
   const y=-40+11*i,w=222+6*i;
   path('M-'+w+' '+y+'h'+(w*2)+'q4 0 6 5l2 5q2 4-5 4h-'+(2*w+6)+'q-7 0-5-4l2-5q2-5 6-5Z',grad(-w,y,w,y+7,'#ffe0a7',i%2?'#f6bc88':'#ffd19a','#d58e75',i%2?'#fac88d':'#f4b983'),'#895468',1.6);
   line('M-'+w+' '+(y+1.6)+' h'+w*2,'#fff3c7bb',1.3);
   for(let j=0;j<8;j++){
    const x=-w+12+2*w*j/8+sin(i*9+j)*8,h=4.5+sin(i+j)*2;
    line('M'+x+' '+(y+h)+'q18 1 27 0t29 0',j%2?'#b561554e':'#ffedbfab',.95);
   }
   for(const d of [-1,1])oval(d*(w-11),y+6,2.55,1.3,'#875368','#ffeac0',.76);
   if(i%2===1)oval(159*cos(i*5),y+7,10,1.7,'#dc866454','#c0696066',.9);
  }
  rect(-259,25,518,10,5,grad(0,25,0,34,'#fff4c4','#efaa70','#bc6c5d'),'#663e5b',1.8);
  for(const d of [-1,1]){
   g.save();g.scale(d,1);
   mooring(229,16);
   const cord='M230-4 Q221 16 207 27C183 49 150 53 112 34Q74 55 18 36';
   line(cord,ink,7);line(cord,'#edb36a',4.5);line(cord,'#fff4c6',2.4);
   g.setLineDash([1.4,5]);line(cord,'#b2765eb3',3.5);g.setLineDash([]);
   for(const x of [111,207]){
    rect(x-4,27,8,15,3,'#d98c58',ink,1.1);oval(x,31,2,2,rim);
   }
   g.restore();
  }
  buoy(-186,32);
  rect(-38,28,76,24,11,navy,ink,2);rect(-36,30,72,20,10,null,'#f6c17f',1.4);
  whale(-1,42,.65,cream);star(-24,40,4.5,.16);star(24,40,4.5,-.13);
  for(let j=0;j<3;j++){
   const x=162+j*17,y=43+(j%2)*3;
   line('M'+x+' 33v9',ink,2);
   oval(x,y,8,10,grad(x-7,y-4,x+7,y+5,'#d8faff','#6dbce1','#335385'),ink,1.7);
   oval(x-3,y-4,2.5,1.45,'#fff9c4');line('M'+(x-7)+' '+y+'q7 3 14 0',rim,2.6);
  }
  oval(0,1,167,12,'#693c603b');
 }
 function canopy(snow){
  // 海军条纹小篷，睡觉时压低檐口。雨天与积雪天撑起高篷，避开头饰。
  g.save();g.translate(0,top);
  const h=-top-31;
  for(const side of [-1,1]){
   g.save();g.scale(side,1);
   rect(204,-16,11,h+19,5,grad(204,0,215,0,'#ffd699','#a16964','#734764'),ink,2);
   const curtain='M139 -7Q141 65 212 '+h*.58+' Q192 '+h*.88+' 192 '+h+'Q221 '+(h+16)+' 255 '+h+'Q241 '+h*.94+' 226 '+h*.58+' Q263 88 225 -7Z';
   path(curtain,grad(145,0,249,0,'#fff8de','#fff0d8','#acc3e4','#fdf4e2'),ink,1.9);
   path('M166 4 Q154 34 213 '+h*.58+'Q184 35 186 4Z','#7ca6de85');
   path('M224 4 Q245 57 223 '+h*.58+'Q235 69 234 12Z','#436baab0');
   path('M216 '+h*.58+'Q211 '+h*.83+' 203 '+h+'L216 '+(h+5)+'Z','#6e91bd80');
   path('M224 '+h*.58+'Q224 '+h*.91+' 229 '+(h+6)+'L243 '+(h+4)+'Z','#7094d592');
   line('M192 '+(h-7)+'Q227 '+(h+7)+' 251 '+(h-10),'#618cc6',4);
   g.translate(218,h*.58);
   rect(-13,-4,26,11,5,navy,ink);
   path('M0 0Q-29-16-20 8L-16 12L0 5Q15 15 19 10Q28-13 0 0Z','#6798d1',navy);
   path('M0 4Q-15 27-8 44L-3 35L4 40Q-1 27 4 4Z','#4172b2',navy);
   star(0,2,10,-.15);g.restore();
  }
  // 挂灯绳垂度随跨度改变，暖光在画布上另行闪动。
  line('M-215 -2Q-144 78 0 4Q144 78 215-2','#514469',2.8);
  for(const d of [-1,1])for(let j=1;j<8;j++){
   const a=j/8,x=d*(215*a*a+288*a*(1-a)),y=4+146*a-152*a*a;
   rect(x-2.7,y,5.4,6,1.4,navy);
   oval(x,y+7,4.3,5.6,j%2?'#fff6be':'#ffe4c8','#c68a69',1);
   if(light>.1)mist(x,y+7,20,18,.77*light);
  }
  path('M-248 0Q-228-21-211-31L-189-48Q-180-55-156-55H156Q180-55 189-48L211-31Q228-21 248 0Z',navy,ink,2);
  for(let j=0;j<11;j++){
   const l=(j-5.5)*45,r=l+45;
   const w=171/247.5,blue=j%2===0;
   const c=blue?grad(l,-53,l,0,'#9bddf8','#6daced','#426aba'):grad(l,-53,l,0,'#fff9e5','#fff6ef','#d7ddf7');
   path('M'+l+' 0 Q'+(l*.91)+' -31 '+(l*w)+' -53H'+(r*w)+'Q'+(r*.91)+' -31 '+r+' 0Z',c,'#605781',.92);
   path('M'+l+' 0h45v8q-1 11-22.5 13Q'+l+' 20 '+l+' 8Z',blue?grad(0,0,0,21,'#4665ad','#588adc','#4162a7'):grad(0,0,0,20,'#f3e7d0','#f9f4df','#bcbfdf'),ink,1.4);
   line('M'+(l+2)+' 8q6 17 41 3',blue?'#ffe2a3':'#ffffff',1.6);
  }
  line('M-246 1H246','#ffe2b2',2.8);
  line('M-170 -53H170','#fbe5c7',3);
  if(snow>.12){
   g.save();g.globalAlpha*=clip(snow*1.5);
   path('M-178-50Q-173-62-141-58C-99-63-80-54-47-58Q-30-61 5-57Q50-62 85-59Q165-62 179-51Q153-52 144-44Q134-40 131-51Q66-46 27-49Q12-46 8-40Q-4-35-10-49Q-40-47-105-51Q-110-43-122-46Q-130-54-178-50Z','#f6fcff','#cce1fb');
   g.restore();
  }
  oval(0,-20,28,24,navy,ink,2.5);oval(0,-20,25,21,null,'#ffe3a8',2.2);whale(-2,-17,1.02,'#fff8db');
  star(-40,-18,7,.24);star(40,-18,7,-.24);
  g.restore();
 }
 function daisies(){
  g.save();g.translate(187,-7);
  oval(0,8,26,4,'#653c5e57');
  for(const [x,y] of [[-12,-50],[13,-43],[6,-62]]){
   line('M0-8Q'+(x*.14)+' -39 '+x+' '+y,'#365d70',2.5);
   oval(x*.53-6,y+18,11,4,'#7ec4aa','#345c72',1.1,.72);
   oval(x*.53+8,y+14,10,4,'#accf7a','#345c72',1.1,-.68);
   for(let i=0;i<7;i++){
    const a=i*circle/7;
    oval(x+sin(a)*7,y-cos(a)*7,3.25,5,'#fff8da','#9e726d',.85,a);
   }
   oval(x,y,5,5,'#ffd563','#c77742',1);
  }
  path('M-10-24Q-8-20-16-12Q-22 0-11 7Q0 11 11 7Q22 0 16-12Q8-20 10-24Z',grad(-19,0,18,0,'#addef9','#fffffa','#6ba5d9'),navy,1.6);
  rect(-11,-26,22,5,2.5,'#6696d6',navy,1.4);
  whale(-1,-3,.52,'#38579c');g.restore();
 }
 function lamp(){
  g.save();g.translate(186,-14);
  oval(0,10,34,5,'#68305f4a');
  const metal=grad(-23,0,23,0,'#52669a','#334577','#262c59');
  line('M-15-46C-37-100 37-100 15-46',ink,5);
  line('M-15-46C-37-100 37-100 15-46','#dfa46d',2.6);
  path('M-16-43Q-25-19-16-6H16Q25-19 16-43Z',grad(0,-43,0,-7,'#fca96c','#fff4a1','#ffa462'),ink,2.4);
  for(const a of [-1,1])line('M'+(14*a)+' -44q'+(7*a)+' 16 0 37',navy,3.2);
  path('M-7-10Q-12-15-6-25Q-5-18-2-19Q3-22 0-33Q16-17 6-10Z','#fffbd2');
  path('M-23-45Q-6-50-8-57H8Q6-50 23-45V-40H-23Z',metal,ink,2);
  rect(-9,-61,18,6,3,brass,ink);rect(-20,-43,40,4,2,'#ffcc75',ink,1.1);
  rect(-20,-8,40,6,3,'#f3ab69',ink);
  rect(-24,-4,48,13,5,metal,ink,2);line('M-21 4H21','#fbd396',1.8);
  star(0,0,5,0);g.restore();
 }
 function tea(){
  g.save();g.translate(-190,-7);
  const porcelain=grad(0,-34,0,6,'#fffdf7','#eaf4ff','#82abe1');
  oval(3,6,39,6,'#6c3a5c61');
  line('M-14-9C-50-1-40-54-8-29',ink,7);
  line('M-14-9C-50-1-40-54-8-29','#d6ebff',4);
  path('M13-20Q26-18 32-31L42-30C27-22 36-7 14-8Z',porcelain,ink);
  oval(0,-16,23,20,porcelain,ink,1.8);oval(0,-32,16,5,navy,ink);
  oval(0,-36,14,4,'#f3faff',navy);oval(0,-41,5,4,'#5684bd',ink);
  whale(-2,-13,.65,'#33569f');oval(-13,-23,4,2,'#fff');
  oval(29,13,22,5,porcelain,ink);
  path('M15-5Q15 13 29 13Q43 13 43-5Z',porcelain,ink,1.5);
  oval(29,-5,14.5,4.5,'#fff5e0',ink,1.5);oval(29,-4.6,11.5,3,'#c6794f');
  line('M19 3q12 5 20 0','#598bcc',1.9);g.restore();
 }
 function slippers(){
  for(const v of [0,1]){
   g.save();g.translate(-166+v*32,9+v*4);g.rotate(.33);
   oval(0,1,14,16,'#61395366');
   oval(0,-2,13,17,'#fff0dc',ink,1.6);oval(0,-4,11,13,'#c9dff8',navy,1.2);
   path('M-11-5Q-17-18-9-17L-5-12Q0-15 9-10L16-12Q17-6 12-5C22 14-10 21-13 9Q-15 0-11-5Z',grad(0,-6,1,14,'#a7eaff','#579fdf','#3869af'),ink);
   oval(-5,-2,1.5,2,navy);oval(5,-2,1.5,2,navy);oval(0,7,10,4.6,'#fff7e6');
   g.restore();
  }
 }
 function props(id){
  if(id==='rice'||id==='tea'){tea();return}
  if(id==='sleep')return;
  g.save();g.translate(-186,-6);
  oval(0,7,38,5,'#70446b69');
  if(id==='read'||id==='letter'||id==='stars'){
   for(let j=0;j<3;j++){
    const hue=['#516cb7','#be6a67','#4b97ac'][j];
    g.translate(0,-10);g.save();g.rotate(.04*cos(j*4));
    rect(-32,2,64-3*j,13,3,hue,ink,1.7);
    rect(-30,5,49,7,1,cream,ink,1);line('M-28 9H12','#bd8d69',.9);
    line('M22 5V12','#fccc91',2);g.restore();
   }
   if(id==='letter'){
    g.rotate(.16);rect(-20,-21,39,25,3,'#fff5db','#965662');
    path('M-19-20L0-4L18-20Z','#fae0b6','#b56e6c',1);oval(0,-6,4,4,'#d56462');
   }else if(id==='stars'){
    oval(0,-16,21,21,'#87c8ec9e','#46386f');star(-2,-16,14,.21);
    oval(-9,-27,5,2.3,'#ffffed');
    rect(-17,-5,34,8,3,'#f8b969',ink);mist(0,-13,46,44,.35);
   }else{
    line('M-18-10h14q7 18-10 13q-8-3-4-13h36q4 17-10 13q-9-3-5-13',ink,2.5);
   }
  }else if(id==='paint'){
   for(let j=0;j<4;j++){
    g.save();g.translate(-8+6*j,-22);g.rotate((j-1.5)*.26);
    rect(-2,-32,4,30,2,brass,ink,1);rect(-3,-36,6,9,1,cream,ink,1);
    path('M-3-36Q-6-39 1-49Q6-38 3-36Z',['#3465a6','#ef9778','#49b69c','#ffb740'][j],ink);
    g.restore();
   }
   path('M-17-29L-13 4Q1 12 15 4L19-29Z',grad(-16,0,19,0,'#fff2be','#f99068','#af5864'),ink);
   rect(-19,-32,40,6,2,'#fff3df',ink);star(2,-12,8,0);
  }else if(id==='fish'){
   line('M-22-25C-32-76 32-76 22-25',ink,3);
   path('M-27-33L-21 2Q0 12 21 2L27-33Z',grad(-27,0,27,0,'#c1e6f5','#73b5e7','#35588f'),ink,2);
   oval(0,-33,28,6,navy,ink);oval(0,-32,25,4,'#d2f4fc');
   line('M-21-2Q0 5 21-2',rim,2.8);whale(-2,-16,.76,'#fbf3de');
  }
  g.restore();
 }
 function rebuild(id,s,snow){
  canvas??=document.createElement('canvas');
  const w=Math.ceil(556*s),h=Math.ceil((74-depth)*s);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g=canvas.getContext('2d');
  g.setTransform(s,0,0,s,278*s,-depth*s);g.clearRect(-278,depth,w/s,h/s);
  g.lineJoin=g.lineCap='round';
  platform();if(cover)canopy(snow);props(id);
  if(light>.03||id==='sleep'){
   g.save();if(id==='sleep')g.translate(18,0);lamp();g.restore();
  }else daisies();
  // 在静物自身的透明度内落下夜色，保持镜面反光和暖光的层次。
  g.save();g.globalCompositeOperation='source-atop';
  g.globalAlpha=light*.27;g.fillStyle='#102459';g.fillRect(-278,depth,556,74-depth);
  g.restore();
 }
 function froth(t){
  for(const d of [-1,1]){
   g.save();g.scale(d,1);g.translate(0,1.7*sin(t*1.4+d));
   const swell=sin(t*1.77+d);
   path('M4 57Q33 54 50 56Q88 59 102 58Q152 54 164 55Q189 58 223 51Q246 52 252 44Q257 38 268 45L260 47Q258 52 248 53Q230 64 191 62Q126 61 98 65Q74 63 4 61Z','#78d4ff9c');
   line('M8 59Q27 56 51 58M120 58Q138 56 149 57M174 57Q227 60 253 46','#fff7e7c8',1.65);
   for(let j=0;j<10;j++){
    const u=(t*.45+j*.42+d*.2+1)%1,a=j*21.6;
    const x=49+a+u*18,y=61+sin(a+u*5)*4;
    g.save();g.globalAlpha*=sin(PI*u)*.72;
    oval(x,y,4.7+3.9*cos(a),.86,'#fff9e8');g.restore();
   }
   for(let j=0;j<4;j++){
    const v=(.79*t+.258*j+.36*d+1)%1;
    g.save();g.globalAlpha*=sin(PI*v)*.86;
    oval(246+v*35,48-v*(1-v)*(52+21*sin(j*5)+18*swell),1.6,2.4,'#dbfcff',null,0,.48);g.restore();
   }
   g.restore();
  }
 }
 function steam(t){
  for(let j=0;j<3;j++){
   const u=(t*.52+j/3)%1;
   g.save();g.translate(-160+5*sin(j*2+t),-13-47*u);g.scale(.58+u,.41+u*.7);
   g.globalAlpha*=.61*sin(u*PI);
   line('M0 0C-12-12 14-17 3-28','#fffbea',2.6);
   g.restore();
  }
 }
 return {
  accessories(out,id,t){
   g=out;g.save();g.lineCap=g.lineJoin='round';
   if(id==='sleep')slippers();
   else{
    props(id);
    if(id==='rice'||id==='tea')steam(t);
   }
   g.restore();
  },
  draw(out,id,t,front){
  out.save();out.lineCap=out.lineJoin='round';
  if(!front){
   const {night=0,rain=0,snow=0}=atmo;
   cover=id==='sleep'||rain>.14||snow>.17;
   top=id==='sleep'?-267:-344;
   depth=cover?top-64:-113;
   light=Math.round(clip(Math.max(night,.48*rain,.36*snow,id==='sleep'?.35:0))*8)/8;
   const m=out.getTransform(),s=Math.hypot(m.a,m.b)>1.67?2.5:1.5;
   const key=[id,cover,s,light,Math.round(5*snow)].join('/');
   if(cache!==key){rebuild(id,s,snow);cache=key}
   out.drawImage(canvas,-278,depth,canvas.width/s,canvas.height/s);
   g=out;
   if(light>.03||id==='sleep'){
    const flicker=.93+.055*sin(t*3.28)+.033*sin(t*6.1);
    const x=id==='sleep'?204:186;
    mist(x,-38,89,82,(.41+.26*light)*flicker);
    mist(x,-38,28,31,.78*flicker);mist(x-6,-3,63,14,.46*flicker);
   }
   if(cover)for(const d of [-1,1]){
    g.save();g.translate(161*d,top+35);g.rotate(.107*sin(t*1.79+d));
    line('M0 0V45',cream,1.5);oval(0,21,3.4,4.2,rim,brass,1.2);
    star(0,49,13,.1*d);mist(0,49,38,38,light*(.38+.12*cos(t*2+d)));g.restore();
   }
  }else{
   g=out;
   if(id==='sleep')slippers();
   if(id==='tea'||id==='rice')steam(t);
   froth(t);
  }
  out.restore();
 }};
})();
