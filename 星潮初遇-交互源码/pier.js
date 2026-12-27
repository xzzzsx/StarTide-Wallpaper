// 潮汐乐园。岸边建筑在光线明显改变时更新，轮圈和吊舱分开投影。
(()=>{
 'use strict';
 const tau=2*Math.PI, {sin,cos}=Math, sat=n=>Math.max(0,Math.min(1,n));
 const left=307,top=401,W=463,H=216,cx=527,cy=504,R=87;
 const layer=()=>document.createElement('canvas').getContext('2d');
 const block=layer(), lights=layer(), frame=layer(), ripple=layer();
 let g,scale=0,cache='',n=1,snow=0;
 const col=(d,b,a=n)=>'rgb('+d.map((v,i)=>Math.round(v+(b[i]-v)*a)).join(',')+')';
 const grad=(y,h,c1,c2)=>{let f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,c1);f.addColorStop(1,c2);return f};
 function line(c,w,...xy){
  g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
  g.stroke();
 }
 function plane(c,...xy){
  g.fillStyle=c;g.beginPath();g.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
  g.closePath();g.fill();
 }
 function box(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function disc(c,x,y,r,h=r){g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,0,0,tau);g.fill()}
 function light(x,y,r,a){
  if(a<.01)return;
  let f=g.createRadialGradient(x,y,0,x,y,r);
  f.addColorStop(0,'rgba(255,221,156,'+a+')');f.addColorStop(.36,'rgba(255,164,99,'+(.4*a)+')');f.addColorStop(1,'#ff9b6800');box(f,x-r,y-r,2*r,2*r);
 }
 const wire='#434c827e';
 let deep,brick,glass,trim,shade,roof,wall,gold;
 function lamp(x,y,h){
  line(deep,.85,x,y,x,y-h);box(deep,x-1.8,y-h-3,3.6,3.6);box('#ffe6b7',x-1,y-h-2.6,2,2.7);
  plane(deep,x-2.6,y-h-3,x,y-h-5,x+2.6,y-h-3);
  light(x,y-h-1,8,.94*n);
 }
 function eaves(x,y,w,h){
  plane(grad(y,h,roof,deep),x-3,y,x+w+3,y,x+w-6,y-h,x+7,y-h);
  plane(grad(y,h,brick,roof),x-3,y,x+7,y-h,x+w*.43,y-h,x+w*.19,y);
  for(let a=2;a<w;a+=4)line('#e6d3ee59',.46,x+a,y,x+7+a*(w-13)/w,y-h);
  line(trim,1,x-3,y,x+w+3,y);line(gold,.9,x+6,y-h,x+w-5,y-h);
  line('rgba(246,252,255,'+snow+')',1+snow*2,x-2,y-1,x+7,y-h,x+w-6,y-h,x+w+2,y-1);
 }
 function arcade(x,y,w,h,num){
  box(grad(y,h,shade,wall),x,y,w,h);box(deep,x,y,w,2);box(shade,x+w*.82,y,w*.18,h);
  line(trim,1,x,y+2,x+w,y+2);
  const step=w/num;
  for(let j=0;j<num;j++){
   const u=x+step*(j+.5),r=step*.33,v=y+5+r;
   const c=sin(117*u)>-.72?glass:deep;
   disc(c,u,v,r);box(c,u-r,v,2*r,h-6-r);
   line(deep,.74,u,v-r,u,y+h,u,y+h-3);line(shade,.66,u-r,v,u+r,v);
   box(trim,u-step*.5,y+3,1,h-3);
   box(trim,u-step*.5-.45,v-1,1.95,1.5);
  }
  box(roof,x,y+h-2,w,2);box(trim,x,y+h-2.3,w,.59);
 }
 function tower(x,y,h){
  g.save();g.translate(x,y);
  arcade(-10,0,20,h,3);box(wall,-9,-16,18,16);box(shade,4,-16,5,16);
  box(roof,-11,-17,22,3);box(deep,-12,-.7,24,2.2);
  plane(deep,-13,-17,0,-44,13,-17);plane(roof,-13,-17,0,-44,3,-17);plane(brick,-13,-17,0,-44,-6,-17);
  line(trim,1,-12,-17,0,-44,7,-17);line(gold,.9,0,-43,0,-54);
  line('rgba(247,250,255,'+snow+')',1.6,-12,-18,-1,-43);
  disc(gold,0,-45,1.6);disc(deep,-1,-7.9,6.1);disc('#ffe9b7',-1,-7.9,5.1);
  for(let i=0;i<12;i++)disc(roof,-1+cos(i*tau/12)*4.15,-7.9+sin(i*tau/12)*4.15,.37);
  light(-1,-8,12,.48*n);
  g.restore();
 }
 function rebuild(){
  g=block;g.clearRect(left,top,W,H);
  deep=col([73,86,130],[35,47,87]);brick=col([209,127,125],[112,83,123]);
  trim=col([255,234,212],[158,155,189]);shade=col([138,138,172],[75,83,132]);
  glass=col([91,144,181],[255,196,121]);roof=col([102,123,166],[51,62,110]);
  wall=col([252,211,177],[135,112,146]);gold=col([255,199,133],[255,183,116]);
  // 远景错落屋脊、港口防波堤和支撑结构。
  for(let i=0;i<26;i++){
   const x=337+14.4*i,y=593-7*sin(i*13.3)-4*cos(i*5.2);
   box(roof,x,y,16,607-y);plane(shade,x-1,y,x+5,y-5,x+16,y-1);
   for(let j=0;j<3;j++)box(j===i%3?glass:shade,x+3+j*4,y+3,2.2,3.3);
  }
  for(let i=0;i<44;i++){
   let x=326+9.3*i;
   disc(i%3?deep:roof,x,602,10,6+3*sin(i*2.5));disc(shade,x-3,599,6,4);
  }
  for(const d of [-1,1]){
   line(deep,6,cx+d*49,602,cx-5,cy);line(trim,2,cx+d*49-1,602,cx-6,cy);
   line(roof,5,cx+d*43,601,cx+5,cy);line(gold,1.5,cx+d*43-1,601,cx+4,cy);
  }
  // 临海钟楼与拱廊车站。
  arcade(361,582,77,22,9);eaves(361,582,77,12);
  arcade(373,564,52,16,7);eaves(373,564,52,12);
  tower(398,547,55);
  for(let x of [367,421]){
   arcade(x,577,10,26,2);
   plane(roof,x-2,577,x+5,556,x+12,577);line(trim,1,x-2,577,x+5,556,x+7,577);disc(gold,x+5,556,1.7);
  }
  arcade(459,590,126,14,15);eaves(459,590,126,8);
  arcade(493,574,67,21,8);eaves(493,574,67,10);
  plane(wall,508,576,527,556,547,576);line(deep,3,507,576,527,556,548,576);
  line(trim,1.25,507,574,527,554,548,574);disc(deep,527,568,4.2);disc(glass,527,568,3.1);
  // 海边回旋木马亭，双层琉璃檐口和彩条帐篷。
  const mx=651;
  for(let i=-4;i<=4;i++){
   const x=mx+7*i;
   line(deep,2,x,577,x,603);line(gold,.78,x-.5,577,x-.5,603);
   if(i!==4){
    const y=594+(i%2)*3;
    disc(wall,x+3.5,y,2.8,1.6);disc(trim,x+5.6,y-2,1.15);
    line(trim,.72,x+1.3,y+2.9,x+3,y,x+5.6,y+2);
   }
  }
  box(roof,mx-31,598,62,6);box(trim,mx-30,598,60,1.4);
  for(let i=-5;i<5;i++){
   const a=mx+6.9*i,u=mx+1.7*i,c=i%2?trim:brick;
   plane(c,a,580,a+7,580,u+1.9,563,u,563);disc(c,a+3.4,580,3.45,2.6);
   line('rgba(250,250,255,'+snow+')',1.8,a,579,a+7,579);
  }
  box(deep,mx-10,561,20,3);
  plane(roof,mx-13,561,mx,536,mx+13,561);plane(brick,mx-13,561,mx,536,mx-4,561);
  line(trim,1,mx-12,561,mx,536,mx+4,561);line(deep,.9,mx,537,mx,528);
  plane(brick,mx,528,mx+12,531,mx,534);disc(gold,mx,536,2);
  // 栈桥栏杆、交叉桩、拉索灯串。
  plane(roof,311,605,329,603,330,608,311,608);
  line(trim,.84,311,605,329,603);
  for(let i=0;i<33;i++){
   const x=326+i*12.6;
   line(deep,2,x,606,x,616);line(roof,1.2,x+12.6,616,x,606,x+12.6,606,x,616);
   line(shade,.84,x,598,x,605);box(trim,x-.7,598,1.5,1.2);
  }
  box(deep,323,604,423,5);box(trim,321,603,427,1.4);
  for(let i=0;i<64;i++){
   let x=321+i*6.6;
   box((i%4)?deep:roof,x,614+(i%3)*.25,7,.7);
  }
  line(shade,1,326,599,730,599);line(roof,.7,326,601,730,601);
  for(let i=0;i<12;i++){
   const x=326+i*37.8;
   lamp(x,604,i%2?15:13);
   if(i===11)break;
   g.beginPath();g.moveTo(x,589);g.quadraticCurveTo(x+19,600,x+37.8,589);g.strokeStyle=wire;g.lineWidth=.74;g.stroke();
   for(let j=1;j<7;j++)disc(j%2?gold:trim,x+j*5.4,589+22*j*(7-j)/49,.8);
  }
  g=lights;g.clearRect(left,top,W,H);
  for(let i=0;i<48;i++){
   const x=333+i*8.5;
   if(i%3)light(x,598-2*cos(i*2.7),7,.45);
   disc(i%2?'#ffecc1':'#ffcf99',x,604,.95);
  }
  for(const [x,y] of [[398,539],[527,568],[651,583],[376,589],[418,590],[503,585],[551,585]])light(x,y,20,.46);
 }
 function wheel(t,flow){
  const angle=t*.042*(.6+.4*flow),tilt=.92;
  const rim=col([118,119,159],[166,148,199]),rimLight=col([248,222,198],[255,214,163]);
  g.save();g.translate(cx,cy);g.scale(tilt,1);g.rotate(angle);
  for(let i=0;i<4;i++){
   const r=[R,R-4,R-10,21][i];
   g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=[2.75,1,.89,1.25][i];g.strokeStyle=i===2?rimLight:rim;g.stroke();
  }
  const m=20,u=tau/m;
  g.beginPath();
  for(let i=0;i<m;i++){
   const a=u*i,s=sin(a),c=cos(a);
   g.moveTo(c*7,s*7);g.lineTo(c*R,s*R);
   g.lineTo((R-10)*cos(a+u/2),(R-10)*sin(a+u/2));g.lineTo(R*cos(a+u),R*sin(a+u));
   g.moveTo(c*21,s*21);g.lineTo((R-10)*cos(a+u),(R-10)*sin(a+u));
  }
  g.strokeStyle=rim;g.lineWidth=.83;g.stroke();
  for(let i=0;i<m*3;i++){
   const a=i*u/3,lit=sin(i*.42-t*.86);
   disc(lit>.28?'#fff6d6':rimLight,cos(a)*R,sin(a)*R,(.6+n*.52)+lit*.17);
  }
  g.restore();
  for(let i=0;i<m;i++){
   const a=u*i+angle,x=cx+tilt*R*cos(a),y=cy+R*sin(a);
   const coat=['#ea897e','#78bbe7','#f1b77f','#ad91ce'][i%4];
   line(deep,1.1,x,y,x,y+4);disc(rimLight,x,y,1.65);
   const e=.60+.39*sin(1.19*t-i*.63);
   g.save();g.translate(x,y+4);g.rotate(.016*sin(.94*t+i*.9)*flow);
   disc(deep,0,4.7,5.9,5.9);box(deep,-5.9,2.5,11.8,4.3);
   disc(coat,0,6.8,5.35,3.38);disc(coat,0,1.4,5.25,2.1);box(coat,-5.4,1.4,10.8,5.5);
   box(col([179,210,238],[255,238,157],sat(n*(e+.5))),-4.3,2.2,8.1,3.5);
   line(shade,.8,-.25,2,-.25,6);line(trim,.78,-4,1,3.6,1);line(deep,.7,-4,6,4,6);
   if(n>.35)light(0,4,10,.55*n*e);
   g.restore();
  }
  disc(deep,cx,cy,11.2);disc(rimLight,cx,cy,9.7);disc(roof,cx,cy,8.5);disc('#ffd79b',cx,cy,3.7);
  for(let i=0;i<8;i++)disc('#fff2be',cx+6*cos(angle+i*tau/8),cy+6*sin(angle+i*tau/8),1);
  light(cx,cy,18,.5*n);
 }
 window.paintPier=(out,t,a,flow,wide)=>{
  const s=out.getTransform().a>1.6?2.25:1.5;
  const lit=sat(1-a.day*.96-a.sunset*.36+a.rain*.45+a.fog*.21);
  const key=[s,Math.round(lit*10),Math.round(a.snow*6)].join(',');
  if(scale!==s){
   scale=s;
   for(const p of [frame,block,lights]){
    p.canvas.width=Math.ceil(W*s);p.canvas.height=Math.ceil(H*s);
    p.setTransform(s,0,0,s,-left*s,-top*s);p.lineJoin='round';
   }
   ripple.canvas.width=W;ripple.canvas.height=112;
  }
  if(cache!==key){cache=key;n=Math.round(lit*10)/10;snow=Math.round(a.snow*6)/6;rebuild()}
  g=frame;g.clearRect(left,top,W,H);
  wheel(t,flow);g.drawImage(block.canvas,left,top,W,H);
  // 大钟走北京时间，时针在分钟变化时平滑挪动。
  const min=(Date.now()/60000+480)%720,hm=min*tau/60,hh=min*tau/720;
  line(deep,.86,397+sin(hh)*2.67,539-cos(hh)*2.67,397,539,397+sin(hm)*3.8,539-cos(hm)*3.8);
  disc(deep,397,539,.59);
  g.globalAlpha=lit*(.89+.08*sin(t*1.4));g.drawImage(lights.canvas,left,top,W,H);g.globalAlpha=1;
  // 缩短并打断水面上的倒影，光带受微风和降雨影响。
  g=ripple;g.clearRect(0,0,W,112);g.save();g.translate(0,112);g.scale(1,-1);
  g.drawImage(frame.canvas,0,0,W,112);g.restore();
  const exposure=1-a.fog*.43-a.rain*.1;
  out.save();
  const opacity=out.globalAlpha*exposure;
  out.globalAlpha=opacity*(.78+.13*lit);out.drawImage(frame.canvas,left,top,W,H);
  const speed=t*(1.24+.43*flow+.26*a.rain);
  for(let y=0;y<110;y+=2.5){
   const k=(1-y/112),offset=(.8+.063*y)*(sin(1.19*y+speed)+.71*cos(y*3.51-.8*speed));
   out.globalAlpha=opacity*(.22+.1*lit)*k*(.86+.13*sin(speed+.73*y));
   out.drawImage(ripple.canvas,0,y,W,2.5,left+offset,616+y,W,2.8);
  }
  if(lit>.17){
   for(let i=0;i<11;i++){
    const x=326+i*37.8;
    out.fillStyle=i%4===0?'#ffe9b2':'#ffcc97';
    for(let j=0;j<11;j++){
     const m=sin(t*1.41+j*.94+i*2.58);
     out.globalAlpha=opacity*lit*(1-j/11)*(.31+.21*m);
     out.fillRect(x+2.4*m-2.3,618+j*2.1,4.8+2*m,.78);
    }
   }
  }
  out.restore();
 };
})();
