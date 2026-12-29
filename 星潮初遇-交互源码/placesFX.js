// 按每张画的坐标绘制在角色背后，窗外雨雪裁在玻璃内。房间不使用露天粒子。
const placeFX=(()=>{
 const garland=[[52,329],[94,305],[154,271],[251,193],[293,140],[355,128],[420,92],[502,45],[1408,44],[1465,116],[1518,147],[1559,178],[1602,213],[1650,245]];
 const lamps=[[283,153,116],[620,298,59],[768,373,41],[1335,347,48],[1258,378,35],[1211,412,27],[1185,425,21],[1168,436,17],[1151,444,17]];
 const ginkgo=new Path2D('M0 0Q-3 -5 -11 -7Q-8 -16 -2 -14L0 -10L1 -15Q7 -16 11 -10Q5 -7 0 0M0 0L1 6');
 const pane={};
 function rect(key,x,y,w,h){
  pane[key]??=new Path2D();pane[key].rect(x,y,w,h);
 }
 pane.bedroom=new Path2D();
 pane.bedroom.ellipse(918,304,222,208,0,0,TAU);
 for(const [x,w] of [[145,52],[220,214],[460,72]])rect('kitchen',x,112,w,258);
 for(const [x,w] of [[311,73],[426,89],[535,59],[615,88],[716,90],[852,83],[947,150],[1109,93],[1251,88],[1356,117],[1490,84]]){
  rect('sunroom',x,217,w,173);rect('sunroom',x,407,w,112);
  if(x>840&&x<1210)rect('sunroom',x,129,w,66);
 }
 function windowView(g,key,t,flow){
  const night=key==='bedroom',rain=atmo.rain,snow=atmo.snow;
  g.save();g.clip(pane[key]);
  if(night){
   glow(g,1021,193,93,95,blue,.28+.11*sin(.64*t));
   for(let i=0;i<16;i++){
    const flicker=(.5+.5*cos(t*(.71+i*.053)+i*36))**5;
    star(g,774+(i*97)%301,116+(i*37)%148,2+4*flicker,blue,.79*flicker*(1-rain));
   }
   const u=((t+3)%24)/1.75;
   if(u<=1)meteor(g,1092-274*u,124+135*u,sin(u*PI)*.82,75);
  }
  if(rain+snow>.015){
   g.globalAlpha=cap(rain*.35+snow*.13);
   g.fillStyle=night?'#243461':'#5b729c';g.fillRect(0,0,1672,573);g.globalAlpha=1;
   const left=night?698:key==='kitchen'?145:312,w=night?442:key==='kitchen'?389:1269;
   const n=Math.round((w*.18+66)*Math.max(rain,snow));
   g.lineWidth=1.28;g.strokeStyle=night?'#cef6ffe0':'#f6fbffeb';g.fillStyle='#ffffff';g.beginPath();
   for(let j=0;j<n;j++){
    const x=left+w*((.619537*j+.13)%1);
    const v=(t*(snow>.03?.075:.91)*(.79+j%7*.082)+j*.4173)%1,y=v*550;
    if(night&&(Math.abs(x-923)<10||Math.abs(y-306)<13))continue;
    if(snow>.03){
     const a=x+14*sin(2*v+j)*flow;
     g.moveTo(a+2.6,y);g.arc(a,y,1+j%4*.44,0,TAU);
    }else{
     g.moveTo(x,y);g.lineTo(x-3+6*atmo.wind,y+9+j%8);
    }
   }
   if(snow>.03)g.fill();else g.stroke();
  }
  g.restore();
 }
 function room(g,key,t,flow){
  windowView(g,key,t,flow);
  if(key==='bedroom'){
   const k=trail.lights?1:.2;
   glow(g,211,405,193,130,'#ffbe68',k*(.34+.07*cos(t*1.45)));
   glow(g,1464,411,56,39,'#ffb55a',.26+.05*sin(t*3));
   for(const [x,y] of garland)glow(g,x,y,38,36,'#ffbd61',k*(.28+.15*cos(t*1.8+x*.017)));
   for(const [x,y] of [[517,119],[613,218],[644,147],[558,181]])star(g,x,y,7,'#fff9b4',k*(.5+.5*sin(t*1.51+x))**6);
  }
  if(key==='kitchen'){
   for(const [x,y] of [[940,92],[1278,84]])glow(g,x,y,110,99,'#ffce6b',.21+.045*sin(.96*t));
   g.save();g.lineWidth=3.4;g.lineCap='round';g.strokeStyle='#fff8e9';
   for(const [x,y] of [[1034,366],[1450,339],[902,352]])for(let i=0;i<4;i++){
    const v=(t*.36+i*.25+x*.005)%1,dx=x+7*sin(v*6+i+x),dy=y-82*v;
    g.globalAlpha=.44*sin(v*PI);g.beginPath();g.moveTo(dx,dy);g.bezierCurveTo(dx+15,dy-14,dx-13,dy-21,dx+5,dy-30);g.stroke();
   }
   g.restore();
  }
  if(key==='sunroom'){
   const s=(.5+.5*sin(t*1.97))**6;
   star(g,1162,279,8+17*s,white,.39+.57*s,t*.4);
   for(let j=0;j<3;j++)glow(g,893+56*j+34*sin(t*.39),668+16*j,73,11,[pink,blue,ivory][j],.05+.14*s);
  }
  for(let j=0;j<(key==='bedroom'?13:29);j++){
   const u=(t*(.025+.003*(j%5))+j*.61973)%1,c=sin(PI*u);
   const x=52+j*613%1490+27*sin(t*.42+j)*flow,y=772-609*u;
   glow(g,x,y,2.6+j%4,2.6+j%4,ivory,c*.46);
  }
 }
 function dusk(g,t,flow){
  const gust=.6+atmo.calm*.7;
  glow(g,1131,345,165,69,'#ffc68b',.23+.05*cos(.61*t));
  glow(g,1574,168,94,83,'#ffc16e',.32+.09*sin(1.7*t));
  g.save();
  for(let i=0;i<17;i++){
   const u=(t*(.071+.014*(i%4))+i*.61803)%1;
   const x=12+i*387%908+u*(421+72*sin(t*.63+i))*gust+26*sin(12*u+i)*flow,y=790*u+40*sin(u*5+i);
   g.save();g.globalAlpha=.94*gate(u*10)*gate((1-u)*5);g.translate(x,y);g.rotate(.6+u*4+sin(t*2+i));
   g.scale(.65+.16*(i%4),cos(7*u+i));g.fillStyle=i%3?'#fdb444':'#eba23b';g.fill(ginkgo);
   g.lineWidth=.68;g.strokeStyle='#a8582f9c';g.stroke(ginkgo);g.restore();
  }
  g.restore();
 }
 function press(x,y){
  const key=trail.key;x-=trail.offset;
  if(key==='bedroom'&&(((x-197)/102)**2+((y-405)/53)**2<1||Math.hypot(x-559,y-155)<52||Math.hypot(x-1021,y-193)<46)){
   trail.lights=!trail.lights;needsDraw=true;return true;
  }
  if(key==='post'&&x>304&&x<424&&y>420&&y<708){daily.user();road.play('letter');twinkle(380+trail.offset,510);return true}
  if(key==='grove'&&x>204&&x<328&&y>287&&y<497){daily.user();trail.plan('grove','read');return true}
  if(key==='lane'&&lamps.some(([a,b,w])=>Math.hypot(a-x,b-y)<w*.55)){
    lit=tide.landscape;twinkle(x+trail.offset,y);return true;
  }
  if(key==='sunroom'&&Math.hypot(x-1162,y-274)<42){twinkle(1162,274);twinkle(1014,704);return true}
  return false;
 }
 let lit=-20;
 function draw(g,t,flow){
  const key=trail.key;
  g.save();
  if(!['grove','meadow','summit'].includes(key))g.translate(trail.offset,0);
  if(trail.inside)room(g,key,t,flow);
  else if(key==='post')dusk(g,t,flow);
  else if(key==='lane'){
   for(const [i,[x,y,r]] of lamps.entries()){
    const a=.19+.067*sin(t*2+i*.86)+.56*Math.exp(-(((t-lit-i*.092)/.45)**2));
    glow(g,x,y,r,r,'#ffab4e',a);
    glow(g,x,612+(x%105),r*.46,r*.21,'#ffad68',a*.69);
   }
  }else if(key==='snow'){
   for(const [x,y] of [[534,446],[227,448],[431,251],[1107,484],[1369,420]])glow(g,x,y,66,58,'#ffb666',.21+.075*cos(t*1.47+x*.18));
   for(let j=0;j<8;j++){
    const p=(.17*t+j/8)%1,r=17+44*p;
    glow(g,239+p*74+9*sin(2*t+p*7),115-131*p,r,r,white,.36*sin(PI*p));
   }
  }else breeze(g,key,t,flow);
  g.restore();
 }
 return {draw,press};
})();
