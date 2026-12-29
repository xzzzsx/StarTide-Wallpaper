// 保留原画颜色与线稿。把跟地点有关的光照烘在半分辨率的透明画布，仅在换地点、开关灯时重建。
const lens=(()=>{
 function buffer(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
 }
 const env=buffer(1,1),actor=buffer(1,1),edge=buffer(1,1);
 let key='',pose='',sx=0,sy=0;
 const stops=(grad,points)=>{for(const [p,c] of points)grad.addColorStop(p,c);return grad};
 function veil(g,x0,y0,x1,y1,colors){
  g.fillStyle=stops(g.createLinearGradient(x0,y0,x1,y1),colors);
  g.fillRect(0,0,1672,941);
 }
 function beam(g,x,y,dx,dy,r,R,c,strength){
  g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));
  const h=Math.hypot(dx,dy);
  // 多条错开的半透明光楔形成柔软的体积光边缘，只在生成场景时绘制。
  for(let i=0;i<9;i++){
   const k=.57+i*.104;
   g.fillStyle=stops(g.createLinearGradient(0,0,h,0),[[0,c+'00'],[.19,c+'d5'],[.45,c+'ff'],[.82,c+'43'],[1,c+'00']]);
   g.globalAlpha=strength/9;g.beginPath();g.moveTo(0,-r*k);g.lineTo(h,-R*k);g.lineTo(h,R*k);g.lineTo(0,r*k);g.fill();
  }
  g.restore();
 }
 const lamps=[[282,153,165],[619,295,88],[766,372,63],[1336,345,75],[1257,377,47],[1210,412,35],[1185,426,26],[1168,436,20],[1152,443,14]];
 const windows=[[289,372,204,146],[1450,391,127,112],[977,440,45,42]];
 const pools=[[310,767,116,218],[606,704,80,139],[750,619,56,98],[1324,649,65,120],[1256,583,35,79],[1478,733,127,201],[1090,552,22,73],[1179,551,22,72]];
 const nightPlace=()=>trail.key==='bedroom'||trail.key==='summit';
 const deep=()=>opt.quality>=2;
 function free(){
  if(pose){actor.width=actor.height=edge.width=edge.height=1;pose=''}
 }
 function release(){
  free();if(key){env.width=env.height=1;key=''}
 }
 function bake(k){
  if(env.width===1){env.width=836;env.height=471}
  const g=env.getContext('2d');
  g.setTransform(836/1672,0,0,471/941,0,0);g.clearRect(0,0,1672,941);
  if(k==='kitchen'){
   veil(g,0,0,1280,814,[[0,'#fff8d703'],[.37,'#ffb56608'],[.66,'#65374a20'],[1,'#2d1a3c39']]);
   glow(g,393,171,576,509,'#fff3bc',.20);
   glow(g,962,726,610,304,'#ffb765',.22);
   glow(g,761,718,571,116,'#ffdc90',.27);
   glow(g,1447,778,417,224,'#694256',.23);
   beam(g,156,88,947,699,75,159,'#ffedb4',.19);
   beam(g,210,-36,1006,781,33,67,'#ffedbc',.16);
   beam(g,273,-26,825,629,13,30,'#fffed8',.20);
   beam(g,100,152,676,510,18,46,'#fff9d1',.14);
   for(const x of [940,1278]){
    glow(g,x,136,151,192,'#ffbf60',.19);
    glow(g,x,408,172,64,'#ffcf85',.22);
   }
  }else if(k==='bedroom'){
   const warm=trail.lights?1:.15;
   veil(g,0,0,0,941,[[0,'#140d3519'],[.49,'#1d215835'],[1,'#0b143c73']]);
   glow(g,939,292,471,549,'#508cee',.12);
   glow(g,1021,194,81,78,'#e8f5ff',.26);
   beam(g,1056,110,-442,770,83,205,'#9bcaff',.19);
   beam(g,1037,152,-419,696,19,54,'#d6ecff',.09);
   glow(g,774,707,502,155,'#a2cfff',.36);
   glow(g,210,408,410,370,'#ff9949',warm*.19);
   glow(g,204,436,167,25,'#ffdf83',warm*.41);
   glow(g,368,692,543,150,'#ff994d',warm*.24);
   glow(g,1463,405,226,247,'#ff9f56',.21);
   glow(g,1491,616,207,86,'#ff9b51',.24);
   // 月光在绒毯上的投影，窗格中缝随透视角度偏移。
   g.save();g.translate(706,692);g.transform(1,0,-.69,.29,0,0);
   for(let j=0;j<12;j++){
    g.globalAlpha=.012;g.fillStyle='#d6ebff';g.beginPath();
    g.ellipse(0,0,275+j*4,296+j*4,0,0,TAU);
    g.save();g.clip();
    for(const x of [-355,6])for(const y of [-355,11])g.fillRect(x+j*.42,y+j*.38,343,337);
    g.restore();
   }
   g.restore();
  }else if(k==='lane'){
   veil(g,0,0,0,941,[[0,'#24264d41'],[.46,'#34315713'],[.59,'#23326d30'],[1,'#100e3066']]);
   glow(g,1040,385,480,235,'#b2ceff',.24);
   glow(g,961,522,433,79,'#b0d3ff',.17);
   for(const [x,y,w,h] of windows){
    glow(g,x,y,w,h,'#ff873a',.31);glow(g,x,y,w*.79,h*.56,'#ffe69a',.24);
   }
   for(const [x,y,r] of lamps){
    glow(g,x,y,r*1.27,r*1.24,'#ff6335',.32);
    glow(g,x,y,r*.34,r*.43,'#ffd980',.51);
   }
   for(const [x,y,w,h] of pools){
    glow(g,x,y,w,h,'#ff892c',.19);glow(g,x,y,w*.44,h*.86,'#ffcc73',.25);
   }
   glow(g,1021,824,421,107,'#7eafff',.19);
  }
  if(!['lane','bedroom','kitchen'].includes(k)){
   const hue={grove:'#fff99a',meadow:'#fff6ac',summit:'#9c9aff',sunroom:'#ffdaa7',post:'#ff9a50',snow:'#b2dfff'}[k];
   const [x,y]=({grove:[562,228],meadow:[799,213],summit:[961,292],sunroom:[947,308],post:[1116,352],snow:[917,324]})[k];
   glow(g,x,y,584,378,hue,.16);
   if(k==='grove'||k==='sunroom')beam(g,x-210,25,520,716,39,159,hue,.12);
   if(k==='summit')glow(g,946,603,530,129,'#9686ff',.15);
   if(k==='snow')glow(g,521,469,257,122,'#ffaa58',.16);
  }
  const dark=k==='kitchen'?'#292045':k==='bedroom'?'#090f34':'#0b133b';
  g.save();g.translate(902,450);g.scale(1040,641);
  g.fillStyle=stops(g.createRadialGradient(0,0,.31,0,0,1.12),[[0,dark+'00'],[.53,dark+'06'],[.86,dark+'34'],[1,dark+'6e']]);
  g.fillRect(-1,-1,2,2);g.restore();
 }
 // 远景光点固定，近景的虚焦高光只在边缘随视线轻移。
 function back(g,t){
  if(!lens.on||!trail.dry){release();return}
  if(!outing.active()||road.away)free();
  const k=trail.key,id=k+(trail.lights?1:0);
  if(key!==id){bake(k);key=id}
  g.save();g.translate(trail.offset,0);
  g.globalAlpha=(deep()?1:.68)*(!nightPlace()&&k!=='lane'?1-.68*atmo.night:1);
  g.drawImage(env,0,0,1672,941);g.globalAlpha=1;
  if(!deep()||road.away||backgroundFps>0||opt.fps===1||!['lane','bedroom','kitchen'].includes(k)){g.restore();return}
  if(k==='lane'){
   // 雨点扰动石板上的灯光。按照远近改变高光的长度与速度。
   for(let j=0;j<pools.length;j++){
    const [x,y,w,h]=pools[j];
    for(let i=0;i<14;i++){
     const a=i+17*j,phase=a*8.371+t*(1.35+(i%4)*.6);
     const xx=x+.31*w*sin(a*4.76)+2.6*sin(phase);
     const yy=y+h*(.066*i-.41)+2.4*sin(phase*.61);
     const f=(.5+.5*sin(phase))**2;
     glow(g,xx,yy,4+w*(.04+.16*f),1.1+f*1.9,'#ffdf99',(.08+.61*f)*sin(PI*(i+1)/16));
    }
   }
   for(let i=0;i<9;i++){
    const p=(t*(.76+.019*i)+.618*i)%1;
    const [x,y,w,h]=pools[i%pools.length],r=(6+23*p)*(y/760);
    g.strokeStyle='#ffe6ba';g.lineWidth=.85;
    g.globalAlpha=.55*(1-p)**2;g.beginPath();
    g.ellipse(x+.41*w*sin(6.74*i),y+i*7,r,r*.14,-.032,0,TAU);g.stroke();
   }
   g.globalAlpha=1;
  }else if(k==='kitchen'){
   // 只照亮窗格投下的斜带，不覆盖画面中央的五官。
   for(let i=0;i<23;i++){
    const u=(t*.039+.414*i)%1;
    const x=241+(i*137)%571+u*52,y=x*.72+111-u*171+21*sin(i*31);
    const f=sin(u*PI)*(.64+.36*cos(1.73*t+i*3.64));
    glow(g,x,y,7,7,'#ffe395',.36*f);glow(g,x,y,2.2,2.2,'#ffffee',.95*f);
   }
   for(let i=0;i<11;i++){
    const x=366+(i*123)%566+13*sin(.47*t+i),y=454+.69*(x-438)+82*cos(i*14);
    glow(g,x,y,54,21,'#fff2ab',.14+.09*sin(.66*t+i));
   }
   glow(g,465,254,409,322,'#ffec9e',.085+.049*sin(t*.43));
  }else{
   if(trail.lights)glow(g,213,405,98,68,'#ffecae',.18+.06*sin(t*1.05));
   for(let i=0;i<8;i++){
    const x=[905,932,961,978,997,1017,1049,1084][i],y=[458,457,449,442,434,418,408,396][i];
    const p=(.5+.5*sin(t*.83+i*2.01))**3;
    glow(g,x,y,7,6,'#ffb658',.74*p);
   }
  }
  g.restore();
 }
 // 同一姿势只烘一次。轮廓光取自身透明轮廓差，绝不把透明区域涂成白框。
 function bakePose(item,src){
  const [x,y,W,H]=src,k=trail.key;
  const fit=Math.min(1,(deep()?1240:840)/W,(deep()?1024:680)/H),w=Math.round(W*fit),h=Math.round(H*fit);
  if(actor.width!==w||actor.height!==h){actor.width=w;actor.height=h;edge.width=w;edge.height=h}
  const a=actor.getContext('2d'),e=edge.getContext('2d');
  a.clearRect(0,0,w,h);
  a.drawImage(item.img,...src,0,0,w,h);
  a.save();a.globalCompositeOperation='source-atop';
  const lamp=trail.lights;
  const c=!['kitchen','bedroom','lane'].includes(k)?(nightPlace()||atmo.night>.5?
   ['#bce5ff5c','#6c8bcd33','#646cc82f','#34468d43','#1b295875']:
   ['#ffeebb65','#ffdf9820','#fff0af00','#5634721e','#4e485536']):
   k==='kitchen'?['#ffcc69a1','#ffd38a31','#ffb06b04','#702b4d35','#56204952']:
   k==='bedroom'?(lamp?['#ffb76366','#cbaaad24','#5375d22a','#1b2e825c','#1a1f626b']:['#6ea9ee42','#486dd24f','#2851a56b','#1815507a','#14154498']):
   ['#ffab496f','#fd945323','#8780c112','#233d8350','#24285d76'];
  a.fillStyle=stops(a.createLinearGradient(.075*w,.05*h,.86*w,.85*h),[[0,c[0]],[.25,c[1]],[.5,c[2]],[.82,c[3]],[1,c[4]]]);
  a.fillRect(0,0,w,h);a.restore();
  function rim(dx,dy,col,alpha){
   e.clearRect(0,0,w,h);
   e.save();e.fillStyle=col;e.fillRect(0,0,w,h);e.globalCompositeOperation='destination-out';
   e.drawImage(actor,dx*w,dy*h);e.restore();
   a.save();a.globalCompositeOperation='source-atop';a.globalAlpha=alpha;a.drawImage(edge,0,0);a.restore();
  }
  const sun=nightPlace()||k==='snow'||atmo.night>.5?'#b4e7ff':k==='lane'||k==='post'?'#ffc886':'#fff5bb';
  if(deep())rim(k==='bedroom'?-.009:.012,.01,sun,.14);
  rim(k==='bedroom'?-.0023:.0034,.0036,sun,.55);
  if(deep()&&['bedroom','lane'].includes(k))rim(k==='lane'?-.0032:.002,.001,k==='lane'?'#aedfff':lamp?'#ffcb84':'#639aff',.43);
 }
 function blit(g,item,src,...dest){
  if(!lens.on||!trail.dry||(!deep()&&!['rice','umbrella','sleep'].includes(road.state))){g.drawImage(item.img,...src,...dest);return}
  const id=key+'/'+opt.quality+'/'+(atmo.night>.5)+'/'+item.tag+'/'+src[0]+'/'+src[1];
  if(pose!==id){bakePose(item,src);pose=id}
  g.drawImage(actor,...dest);
 }
 // 接触影留在脚下。人物升起时影子变宽变浅，湿地倒影由波纹分段打散。
 function ground(g,obj,id,n,a,t){
  const lift=Math.max(0,(road.base-road.y)/road.scale);
  g.save();g.translate(0,lift);
  if(id==='umbrella'&&trail.key==='lane'){
   const src=obj.item.rects[obj.start+n],p=cap(lift/13);
   g.save();
   g.scale(1,-1);
   const foot=306;
   const bands=deep()&&opt.fps!==1&&backgroundFps===0?19:7,bandH=104/bands;
   for(let j=0;j<bands;j++){
    const u=j/bands,dy=j*bandH;
    const off=(.48+3*u)*sin(t*3.1+j*.87)+.48*sin(5*t+j*21);
    const dh=bandH+sin(j*17+t*2)*.32;
    const fraction=(foot-2.8*(dy+dh))/314;
    const y=src[1]+src[3]*fraction,h=src[3]*dh*2.8/314;
    g.globalAlpha=(.38+.07*sin(j*7.1+t*3.13))*(1-u*.7);
    g.drawImage(obj.item.img,src[0],y,src[2],h,off-157,-dy-dh-lift*.42,314,dh+.18);
   }
   g.restore();
   glow(g,9,1,129+lift,21,'#131534',.62-.29*p);
   for(const x of [-20,18])glow(g,x,0,26,6,'#0e1739',.62*(1-p));
   for(let i=0;i<2;i++){
    const u=(a*1.273+i*.5)%1;
    g.globalAlpha=.7*(1-u)**1.35;g.strokeStyle=i?'#b3e3ff':'#ffdfa9';g.lineWidth=.87;
    g.beginPath();g.ellipse(i?25:-25,3,9+u*70,1+u*8,0,.16,6.17);g.stroke();
   }
  }else if(id==='rice'){
   g.save();g.rotate(.119);
   glow(g,85,-6,173,35,'#653355',.39);glow(g,41,-5,128,22,'#351333',.51);g.restore();
   glow(g,0,-6,81,13,'#411732',.8);
   glow(g,-171,7,66,9,'#743c41',.39);
   glow(g,-180,6,41,5,'#44223a',.47);
  }else if(id==='sleep'){
   glow(g,0,-3,228,38,'#0a0f40',.69);glow(g,0,-4,206,19,'#0b0e2e',.8);
   glow(g,-144,16,52,13,'#100931',.56);
  }else{
   const radius=id==='snowman'?147:obj.boat?112:72,tail=cap(lift/32);
   glow(g,id==='snowman'?-16:16,-4,radius*1.43+lift,17+lift*.15,'#27204a',.45-.25*tail);
   glow(g,0,-3,radius*.81,9,'#141d42',.58*(1-tail));
   if(trail.key==='lane'){g.save();g.scale(1,-.34);g.globalAlpha=.15;obj.sprite(g,id,n,a);g.restore()}
  }
  g.restore();
 }
 function steam(g,t){
  g.save();
  for(let j=0;j<3;j++){
   const u=(t*.57+j*.33)%1;
   const x=-19+18*j+3*sin(t*3+j),y=-109-u*47;
   g.save();g.translate(x,y);g.rotate(.06*sin(t*3+j));
   const shape=new Path2D('M0 0 C14 -10 -17 -18 1 -34 C-7 -17 18 -10 0 0');
   g.globalAlpha=.52*sin(PI*u);g.fillStyle='#fff7e2';g.fill(shape);
   glow(g,0,-11,9,23,'#fff6df',.14*sin(PI*u));g.restore();
  }
  g.restore();
 }
 function foreground(g,t){
  const k=trail.key;
  const p=tide.cursor,v=gate((p.time+2.8-tide.t)/1.6);
  sx+=.075*((p.x-836)*v*.025-sx);sy+=.075*((p.y-470)*v*.02-sy);
  g.save();g.translate(-sx,-sy);
  const c=k==='kitchen'?'#fff2af':k==='lane'?'#ffc275':'#ffcb7a',b=k==='kitchen'?'#ffd672':'#90cbff';
  for(const [x,y,r,f] of [[30,671,63,0],[83,734,25,1],[124,699,12,0],[1526,847,19,1],[1643,781,47,0],[1563,745,9,0],[1601,694,24,1],[1635,883,89,1]]){
   const u=t*.58+y;
   glow(g,x+13*sin(u),y+23*sin(.72*u),r,r,f?b:c,.13+.07*sin(u));
  }
  if(k==='lane'){
   for(let i=0;i<6;i++){
    const u=(t*(.28+.071*i)+i*.671)%1;
    const x=(i%2?1499:24)+(i*91)%148+22*u,y=186+765*u;
    glow(g,x,y,2.7,15,'#cbdfff',.33*sin(PI*u));
   }
  }
  g.restore();
 }
 globalThis.releaseSceneLight=release;
 return {get on(){return opt.quality!==1&&!this.off},off:false,ground,blit,back,steam,foreground,free,release,bytes:()=>4*(env.width*env.height+actor.width*actor.height+edge.width*edge.height)};
})();
