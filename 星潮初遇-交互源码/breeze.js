// 草地、林间与山顶的微风。只读取主时钟和光标，预览、暂停及重放都不另开动画。
const hillside = (()=>{
 const tuft=new Path2D('M0 0Q-4 -8 -20 -12Q-8 -13 0 -5Q8 -13 20 -12Q4 -8 0 0M0 0Q-1 -10 0 -17Q1 -10 0 0');
 const leaf=new Path2D('M-9 0Q-2 -7 9 0Q-1 7 -9 0');
 const vein=new Path2D('M-10 0Q-3 0 5 -.6');
 // 各层采用固定分布，切换地点不影响日程或角色的随机数序列。
 const motes=Array.from({length:64},(_,i)=>({
  x:(i*.61803399+.027)%1,y:(i*.419431+.171)%1,
  s:(i*.754877+.031)%1,a:i*2.89297,v:.72+.58*((i*.34417)%1)
 }));
 const flock=[[0,0,1],[-57,-10,.79],[-89,14,.70],[-138,21,.57]];
 function birds(g,t,flow,light){
  const p=(t+4.7)%24/14;
  if(p>=1||light<.03)return;
  g.strokeStyle='#244967';g.lineCap='round';
  g.globalAlpha=.68*light*gate(p*7)*gate((1-p)*6);
  for(const [dx,dy,k] of flock){
   const x=233+p*1520+dx,y=201+dy-64*sin(p*PI)+13*sin(8*p+k*6);
   // 滑翔时张翼，隔几秒扇动两三下。
   const flap=gate((cos(t*1.7+k*4)+.23)*2)*cos(t*12+k*19)*flow;
   const tip=(4+5.7*flap)*k;
   g.lineWidth=1.93*k;g.beginPath();g.moveTo(x-12*k,y-tip);
   g.quadraticCurveTo(x-6*k,y-5*k-tip*.34,x,y);
   g.quadraticCurveTo(x+5*k,y-6*k-tip*.34,x+10*k,y-tip-.9);
   g.stroke();
  }
  g.globalAlpha=1;
 }
 function grasses(g,t,flow,left,width,light,mouse){
  // 前景根部始终藏在窗口下沿，窄屏也保留两侧随风摇曳的草穗。
  const cursor=tide.cursor;
  const groups=width<960?6:10;
  g.globalAlpha=.64*light;
  for(let i=0;i<groups;i++){
   const d=(i>>1)*.046+.024,m=motes[i];
   const x=left+(i%2?1-d:d)*width+13*sin(m.a);
   const h=(32+m.s*43)*(1-d*1.85);
   const dx=x-cursor.x,dy=927-h*.51-cursor.y;
   const bend=mouse*cap(1-(dx*dx+dy*dy)/16900)*cap(dx/36,-1,1);
   const wind=flow*(atmo.wind*.21+.14*sin(t*1.84-x*.009)+.066*sin(t*3.27-x*.013)+.39*bend);
   g.lineWidth=1.45;
   for(let j=-1;j<=1;j++){
    const root=x+8*j,len=h*(j===0?1:.7+.16*sin(i+4*j));
    const tx=root+(j*.54+wind)*len,ty=944-len*(1-.19*Math.abs(wind));
    g.fillStyle=j?'#538142':'#b3cf59';
    g.beginPath();g.moveTo(root-2,947);
    g.quadraticCurveTo(root-3,947-.69*len,tx,ty);
    g.quadraticCurveTo(root+3,947-.48*len,root+2,947);g.fill();
    if(!j){
     g.fillStyle=i%3?'#fff4ac':'#fffef0';
     g.beginPath();g.ellipse(tx+wind*6,ty-4,2,8,.12+wind*1.32,0,TAU);g.fill();
    }
   }
  }
  g.globalAlpha=1;
 }
 function field(g,t,flow,left,width,light,mouse){
  birds(g,t,flow,light);
  grasses(g,t,flow,left,width,.41+.59*light,mouse);
  const cursor=tide.cursor;
  for(let i=0;i<17;i++){
   const m=motes[i],u=(m.x+t*.043*m.v)%1;
   const x=u*1832-80,y=325+m.y*447+flow*(35*sin(t*.74+m.a)+12*sin(t*1.17-i));
   if(x<left-25||x>left+width+25)continue;
   const s=.14+.36*m.s*m.s;
   const dx=x-cursor.x,dy=y-cursor.y;
   const gust=mouse*flow*gate(1-(dx*dx+dy*dy)/28800);
   g.save();g.translate(x+dx*gust*.7,y-48*gust);g.rotate(.43+.34*sin(t*1.45+i)+gust*.62);
   g.scale(s,s);g.globalAlpha=(.45+.4*m.s)*light;g.strokeStyle='#fffde1';g.lineWidth=2.5;
   g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-1,15,-9,23);g.stroke();
   g.fillStyle='#fffef3';g.fill(tuft);g.stroke(tuft);g.restore();
  }
 }
 function woods(g,t,flow,left,width,mouse){
  const cursor=tide.cursor;
  for(let i=0;i<37;i++){
   const m=motes[i],v=t*m.v;
   const x=m.x*1672+flow*47*cos(v*.7+m.a),y=260+m.y*579+flow*33*sin(v*.92+m.a);
   if(x<left-26||x>left+width+26)continue;
   const dx=cursor.x-x,dy=cursor.y-y;
   const pull=mouse*gate(1-(dx*dx+dy*dy)/62500);
   const px=x+dx*pull*.64,py=y+dy*pull*.64;
   const f=(.5+.5*cos(v*2.3+m.a))**2,r=1.36+1.72*m.s;
   glow(g,px,py,r*5,r*5,i%3?'#fff68b':'#baffc5',f*.32+pull*.28);
   glow(g,px,py,r,r,ivory,.08+f*.76+pull*.33);
  }
  for(let i=0;i<9;i++){
   const m=motes[i],v=t*m.v,p=(v*.078+m.y)%1;
   const x=1672*m.x+flow*(74*sin(v*1.43+m.a)+atmo.wind*181*p);
   if(x<left-24||x>left+width+24)continue;
   const y=76+780*p+flow*18*cos(v*2.86+2*m.a);
   const s=.49+.61*m.s;
   g.save();g.translate(x,y);g.rotate(.57*cos(v*1.43+m.a)-.18);
   g.scale(s,s*cos(v*3.31+i));g.globalAlpha=.76*gate(p*8)*gate((1-p)*5);
   g.fillStyle=i%3?'#b7da64':'#ffe592';g.fill(leaf);
   g.strokeStyle='#638b3c';g.lineWidth=.86;g.stroke(vein);g.restore();
  }
 }
 function ridge(g,t,flow,left,width,light,mouse){
  const cursor=tide.cursor;
  for(const m of motes){
   const x=m.x*1672,y=17+m.y*315;
   if(x<left-16||x>left+width+16)continue;
   const dx=x-cursor.x,dy=y-cursor.y;
   const near=mouse*gate(1-(dx*dx+dy*dy)/28900);
   const pulse=(.5+.5*sin(t*m.v*1.85+m.a))**4;
   const a=(.05+pulse*.74+near*.65)*light;
   if(a>.11)star(g,x,y,1.3+m.s**3*5.6+flow*(pulse*1.2+near*4),m.v>1?blue:ivory,a,m.a*.015);
  }
  const p=(t+13.2)%17/1.57;
  if(p<1)meteor(g,1235-565*p,52+226*p,.82*sin(PI*p)*light,137);
 }
 return {field,woods,ridge};
})();

function breeze(g,key,t,flow){
 const left=1672*box[0],width=1672*box[2],mouse=1-gate((tide.t-tide.cursor.time-.47)/1.7);
 const light=1-.87*cap(atmo.rain+atmo.snow);
 g.save();
 if(key==='meadow')hillside.field(g,t,flow,left,width,light*(1-.8*atmo.night),mouse);
 else if(key==='grove')hillside.woods(g,t,flow,left,width,mouse);
 else if(key==='summit')hillside.ridge(g,t,flow,left,width,light,mouse);
 g.restore();
}
