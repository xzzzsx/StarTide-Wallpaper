// 母版空间 6688 × 3764。曲线坐标相对小鲸所在的 880 × 760 局部区域。
const shape=new Path2D(
'M165 79 C171 82 177 93 175 105 C174 116 212 118 224 143 Q231 156 228 182 Q273 128 337 154 Q356 168 382 154 C365 200 327 259 250 262 C208 264 193 269 187 303 C182 356 219 409 293 402 C386 384 410 301 557 268 Q709 244 781 343 Q817 394 806 466 L813 475 Q809 506 761 541 C705 593 623 655 481 640 Q431 674 454 646 L458 636 L399 623 C377 639 336 655 311 655 Q294 653 304 613 C139 563 70 379 154 263 C149 244 114 234 107 183 Q101 123 165 79Z');
// 底图按实测的暮色渐变补光，手指和飞溅的水珠留在景深之外。
function makeLayers(img, glMax){
 const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const k=Math.min(4,glMax/1672, img.naturalWidth/1672);
 const bg=sheet(Math.floor(1672*k),Math.round(941*k)), whale=sheet(880,760);
 const w=whale.getContext('2d'),b=bg.getContext('2d',{alpha:false});
 w.save(); w.clip(shape);w.drawImage(img,-2280,-560,6688,3764); w.restore();
 b.drawImage(img,0,0,bg.width,bg.height);
 const sky=sheet(880,760),s=sky.getContext('2d');
 const base=s.createLinearGradient(0,0,0,760);
 for (const [y,col] of [[0,'#324c9b'],[110,'#3e56a4'],[255,'#465eac'],[400,'#526ab6'],[580,'#6076bf'],[760,'#6479c6']]) base.addColorStop(y/760,col);
 s.fillStyle=base;s.fillRect(0,0,880,760);
 const east=s.createLinearGradient(0,0,880,0);
 east.addColorStop(0,'rgba(2,19,75,0.133)');east.addColorStop(.32,'rgba(2,19,75,0)');east.addColorStop(1,'rgba(194,165,219,.163)');
 s.fillStyle=east;s.fillRect(0,0,880,760);
 s.save();s.globalCompositeOperation='destination-in';
 const mask=sheet(880,760),m=mask.getContext('2d');m.fillStyle='white';m.strokeStyle='white';m.lineJoin='round';
 m.lineWidth=119;m.filter='blur(31px)';m.fill(shape);m.stroke(shape);
 m.filter='none';m.lineWidth=16;m.stroke(shape);m.fill(shape);
 m.save();m.translate(524,470);m.scale(445,339);
 const halo=m.createRadialGradient(0,0,0,0,0,1);halo.addColorStop(0,'#fff');halo.addColorStop(.7,'#fff');halo.addColorStop(1,'#ffffff00');
 m.fillStyle=halo;m.fillRect(-1,-1,2,2);m.restore();
 s.drawImage(mask,0,0);s.restore();
 // 羽化天空接缝。只沿真正的指尖保留原有的轮廓光。
 s.save();s.globalCompositeOperation='destination-in';
 for(const [x1,y1,x2,y2,w] of [[0,0,880,0,.065],[0,0,0,760,.093]]){
  const fade=s.createLinearGradient(x1,y1,x2,y2);
  fade.addColorStop(0,'#ffffff00');fade.addColorStop(w,'white');fade.addColorStop(1-w,'white');fade.addColorStop(1,'#ffffff00');
  s.fillStyle=fade;s.fillRect(0,0,880,760);
 }
 s.restore();
 const palm=new Path2D('M882 522 C841 509 851 522 797 526 C795 551 825 556 860 557 Q885 559 897 580 Q862 632 788 641 Q774 632 752 652 C733 636 696 612 681 638 L711 659 Q664 654 655 673 L715 687 L780 705 L882 735 Z');
 s.save();s.globalCompositeOperation='destination-out';s.fillStyle='white';s.fill(palm);s.filter='blur(9px)';s.fill(palm);s.restore();
 const handGlow=s.createRadialGradient(741,652,0,741,652,146);
 handGlow.addColorStop(0,'#ffc1b54a');handGlow.addColorStop(1,'#ffc1b500');
 s.globalCompositeOperation='source-atop';s.fillStyle=handGlow;s.fillRect(0,0,880,760);
 b.save(); b.scale(k/4,k/4);b.translate(2280,560);
 b.drawImage(sky,0,0);b.restore();
 // 暖色余光会随小鲸一起移动，原处只留下指尖的微光。
 const land=sheet(1350,590),l=land.getContext('2d'); l.scale(2,2);l.translate(-710,-600);
 l.fillStyle='white';l.filter='blur(4px)';
 const guard=new Path2D('M790 584 H1355 L1350 600 Q1310 657 1242 671 Q1255 695 1257 747 Q1259 791 1223 784 Q1208 775 1205 719 L1174 707 L1176 697 L1108 679 L1054 698 L1006 777 L1011 791 L1002 809 L995 824 L989 871 L941 880 L916 877 Q905 865 924 848 L939 828 L956 799 L949 785 L966 767 L990 699 L904 669 L838 647Z');
 l.strokeStyle='white';l.lineWidth=12;l.stroke(guard);l.fill(guard);
 l.fillRect(795,750,105,93);
 return {bg,whale,land};
}
const seaVertex=`#version 300 es
precision highp float;
uniform vec4 bounds;
out vec2 uv;
void main(){
 vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(v*2.-1.,0.,1.);
 uv=bounds.xy+vec2(v.x,1.-v.y)*bounds.zw;
}`;
const seaFragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D backdrop,land;
uniform float t,wind;
uniform vec4 phase,weather,orbit,place;
uniform float roam;
uniform vec4 rings[8];
uniform int count;
float sat(float a){return clamp(a,0.,1.);}
void main(){
 if(place.x>.5){
  vec3 c=texture(backdrop,uv).rgb;
  float haze=place.w;
  float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(c,vec3(.072,.09,.17)+l*vec3(.71,.75,.83),haze*.61);
  vec3 amber=c*vec3(1.1,.85,.81)+vec3(.064,.028,.029);
  c=mix(c,amber,place.z*.83);
  vec3 night=c*vec3(.32,.44,.67)+vec3(.016,.038,.112);
  c=mix(c,night,place.y);
  color=vec4(c,1.);
  return;
 }
 vec2 p=uv*vec2(1672.,941.);
 vec2 q=p;
 float glint=0.;
 if(p.y>615.){
  float shore=smoothstep(615.,635.,p.y);
  float protect=texture(land,clamp((p-vec2(710.,600.))/vec2(675.,295.),0.,1.)).a;
  float surface=shore*(1.-protect*(1.-roam));
  float d=sat((p.y-612.)*.00305);
  float y=202.*log(.33+d);
  float a=sin(.024*p.x + y*.91 + t*1.38 + 1.8*sin(y*.14-t*.44));
  float b=sin(.042*p.x - y*1.63 + t*1.89 + .76*sin(p.x*.014+t*.6));
  float c=sin(.017*p.x + y*.38 - t*.96 + 2.1*sin(.005*p.x-y*.07));
  float h=a*.46+b*.32+c*.52;
  vec2 shift=vec2((a-b)*.51+h*1.51,h*(1.+1.62*d))*(.32+.7*d);
  float sparkle=pow(max(0.,(a+b+c)*.333),9.)*.16;
  for(int i=0;i<8;i++){
   if(i>=count)break;
   vec4 r=rings[i]; vec2 dxy=p-r.xy;
   float sy=.068+.00049*max(0.,r.y-615.);
   float u=r.z;
   float rad=(1.-exp(-u*1.1))*r.w;
   if(abs(dxy.x)>rad+53.||abs(dxy.y)>(rad+53.)*sy)continue;
   dxy.y=(dxy.y+dxy.x*.029)/sy;
   float travel=length(dxy)-rad+h*2.3;
   float fade=smoothstep(0.,.1,u)*(1.-smoothstep(.36,2.3,u));
   float z=travel/(7.+u*4.);
   float e=exp(-z*z*.5)*fade;
   float amp=cos(travel*.26)*e;
   shift+=vec2(.56*sign(dxy.x),1.35*sign(dxy.y))*amp;
   sparkle+=(.28*pow(max(0.,cos(travel*.37)),6.)-.061)*e*(1.1+a*.5);
  }
  q+=surface*shift*wind;
  glint=surface*sparkle*wind;
 }
 if(p.y<545.){
  float left=1.-smoothstep(248.,600.,p.x);
  float right=smoothstep(1440.,1590.,p.x)*(1.-smoothstep(85.,200.,p.y));
  float cloud=(left+right)*(1.-smoothstep(430.,545.,p.y));
  q.x-=cloud*wind*(6.*sin(t*.096)+.9*sin(t*.24));
 }
 vec3 tex=texture(backdrop,clamp(q/vec2(1672.,941.),0.,1.)).rgb;
 float day=phase.x,night=phase.y,dusk=phase.z,morn=phase.w;
 float cloud=weather.x,fog=weather.y,rain=weather.z,snow=weather.w;
 float outside=1.-smoothstep(595.,1010.,p.x)+smoothstep(1300.,1740.,p.x)*.68;
 float panel=smoothstep(722.,938.,p.y);
 float water=smoothstep(612.,642.,p.y);
 float place=mix(max(max(outside,panel),.43*(1.-smoothstep(0.,176.,p.y))),1.,roam);
 float air=1.-smoothstep(539.,615.,p.y);
 float horizon=sat(1.-abs(p.y-601.)/541.);
 float blue=smoothstep(-.05,.23,tex.b-tex.r);
 float l=dot(tex,vec3(.252,.61,.138));
 float strength=(.15+.85*place);
 vec3 noon=tex*vec3(.83,1.,1.)+vec3(.045,.146,.132)*blue+vec3(.072,.077,.09)*(1.-blue);
 noon=mix(noon,vec3(.6,.811,1.),(.15+.20*horizon)*blue);
 noon+=vec3(.025,.023,.011)*(1.-cloud);
 vec3 scene=mix(tex,noon,day*strength);
 vec3 peach=mix(vec3(1.,.42,.146),vec3(1.,.611,.575),morn);
 scene+=strength*dusk*(peach*vec3(.4,.395,.216)*(.42+.78*horizon)-vec3(.017,.066,.143));
 vec3 nightColor=tex*vec3(.30,.40,.65)+vec3(.005,.025,.06);
 nightColor+=smoothstep(.8,.96,l)*vec3(.47,.37,.26);
 nightColor+=vec3(.031,.106,.16)*horizon*blue;
 scene=mix(scene,nightColor,night*(.11+.89*place));
 float gray=dot(scene,vec3(.24,.65,.11));
 float grayAmt=cloud*.46+rain*.32+snow*.24;
 scene=mix(scene,vec3(.82,.949,1.06)*gray,grayAmt*strength);
 scene*=1.-(.14*cloud+.16*rain)*strength;
 scene+=vec3(.191,.209,.248)*snow*strength;
 scene=mix(scene,vec3(.63,.74,.86)*(.91-.52*night),fog*strength*(.19+.53*horizon*horizon));
 vec2 v=p-orbit.xy;
 float d=length(v);
 float sunrad=mix(28.,36.,dusk);
 float orb=1.-smoothstep(sunrad-3.,sunrad+2.,d);
 float moon=(1.-smoothstep(29.,30.,d))*smoothstep(25.,26.,length(v-vec2(12.,-9.)));
 float share=day+.98*dusk;
 float clear=(1.-.96*cloud)*(1.-fog*.72);
 vec3 fire=mix(vec3(1.,.899,.658),vec3(1.,.584,.25),dusk);
 vec3 light=mix(fire,vec3(.61,.805,1.),night);
 float refl=exp(-abs(p.x-orbit.x+9.*glint)/(12.+.195*max(p.y-616.,0.)));
 float ray=share*(.52/(1.+d*d*.00061)+.24/(1.+d*d*.000053)) + night*.3/(1.+d*d*.00022);
 float flicker=.31+.29*sin(q.y*1.44+.77*sin(p.x*.167)+t*.82);
 scene+=light*clear*(ray*air+water*refl*(.17+.43*flicker)*(share+night)*(.68-.45*smoothstep(615.,903.,p.y)));
 scene=min(scene,vec3(.998));
 scene=mix(scene,vec3(1.,.986,.948),clear*orb*share*air);
 scene+=clear*air*share*vec3(.15,.083,.019)*exp(-d*.027);
 scene=mix(scene,vec3(.883,.942,1.),sqrt(clear)*moon*night*air);
 scene+=orbit.z*strength*vec3(.62,.76,1.);
 color=vec4(scene+glint*vec3(.72,.89,1.),1.);
}`;
