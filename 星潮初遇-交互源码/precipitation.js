// 三个景深的降水层，坐标与原画一致。粒子长期复用，不对整屏做后处理。
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  const cap = n => Math.min(1, Math.max(0, n));
  let seed = 102833, last = -1, clock = 0;
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed / 4294967296;
  }

  function group(n,z,ice) {
    const points = [];
    for(let i=0;i<n;i++){
      const h = random();
      const ground = ice ? 979 : 632 + (h*.59+z*.41)*326;
      const speed = ice ? (21+z*44)*(.8+.52*random()) : (530+540*z)*(.83+.29*random());
      points.push({
        x:random()*1800-64, y:random()*(ground+40)-40,
        h:ground, v:speed, q:random()*TAU, k:random(), a:0, b:0,
        size:ice ? (1.08+z*2.65)*(.63+.72*random()) : (10+z*19)*(.62+.62*random()),
        splash:!ice && random()<.31, radius:4+z*7+random()*4, active:false
      });
    }
    return points;
  }
  const snow = [group(128,.08,true),group(82,.54,true),group(32,1,true)];
  const rain = [group(160,.10,false),group(123,.52,false),group(58,1,false)];
  // 按画面近远关系保留脸、掌心和发带前的净空。
  function protectedArea(x,y) {
    if(road.away)return false;
    if(visit.active&&visit.stage==='front')return !!visit.hit(x,y);
    if(road.on)return road.hit(x,y);
    return (x>857 && x<1110 && y>77 && y<306 && ((x-983)/133)**2+((y-197)/113)**2<1) ||
      (x>447 && x<839 && y>87 && y<358 && ((x-661)/191)**2+((y-221)/119)**2<1);
  }
  function openWater(x,y) {
    if(!trail.wet)return false;
    if(road.away)return y>622&&y<947;
    if(road.on)return y>622&&y<947&&!road.hit(x,y);
    return y>622 && y<947 && !(x>805 && x<1380 && y<698) &&
      !(x>896 && x<1054 && y<884) && !(x>1137 && x<1269 && y<791);
  }
  function wrap(p) {
    if (p.x>1736) p.x-=1800;
    if (p.x< -64) p.x+=1800;
  }
  function showers(g,set,i,r,storm,wind,dt,base) {
    const z = i/2;
    const lean = wind*(.23+.22*storm)+.021*Math.sin(clock*1.4+i*.18);
    // 一次合批绘制此层的雨丝，落水后保留坐标直至波纹消退。
    g.lineWidth=.55+.57*z;
    g.strokeStyle=i===2?'#f5faff':'#d4eaff';
    g.globalAlpha=base*r*(.23+.17*z+.15*storm);
    g.beginPath();
    for(const p of set){
      const s=1+storm*.19;
      const tilt=lean+(.5-p.k)*.052;
      const life=p.splash?.43:0;
      const elapsed=(p.y-p.h)/p.v;
      if(elapsed>=life) {
        p.y=-44+(p.y-p.h-life*p.v);
        p.x=random()*1800-64;
      }
      const dy=p.v*dt*s;
      p.x+=Math.min(dy,Math.max(0,p.h-p.y))*tilt;
      p.y+=dy;
      wrap(p);
      p.active=p.k<.35+.38*r+.26*storm;
      if (!p.active || p.y>=p.h) continue;
      const len=p.size*s;
      if(protectedArea(p.x,p.y-len*.5) && (i!==0||p.k>.09))continue;
      g.moveTo(p.x-len*tilt,p.y-len);
      g.lineTo(p.x,p.y);
    }
    g.stroke();
    // 两段错开的扁弧模拟波峰反光，近处波纹更大、更圆。
    g.lineWidth=.58+.34*z;
    for(let j=0;j<2;j++){
      g.globalAlpha=base*r*(j?.23:.52);
      g.beginPath();
      for(const p of set) {
        if(!p.active || !p.splash || p.y<p.h || !openWater(p.x,p.h)) continue;
        const u=(p.y-p.h)/(.43*p.v);
        if(u>=1 || (u>.49?1:0)!==j) continue;
        const a=p.radius*(1-(1-u)**2)+.6;
        const b=a*(.074+.096*z);
        const x=p.x,y=p.h;
        g.moveTo(x-a,y);
        g.bezierCurveTo(x-a,y+b*1.3,x+a*.5,y+b*1.3,x+a*.88,y+b*.42);
        g.moveTo(x+a,y);
        g.bezierCurveTo(x+a,y-b*1.2,x-a*.28,y-b*1.25,x-a*.82,y-b*.41);
        if(u<.23){
          g.moveTo(x-1,y-.7);g.lineTo(x-1.7,y-1.9-z);
          g.moveTo(x+1,y-.6);g.lineTo(x+2.4,y-3.1-z);
        }
      }
      g.stroke();
    }
  }
  function powder(g,set,i,r,wind,dt,eff,base,mouse,awake) {
    const z=i/2, drag=Math.exp(-3.1*dt);
    const weight=r*(.44+.37*z);
    const gust=(wind*(40+44*z)+Math.sin(clock*.61)*10+Math.sin(clock*1.37+z)*5)*eff;
    g.fillStyle=['#d1e8ff','#eff7ff','#ffffff'][i];
    g.globalAlpha=base*weight;
    g.beginPath();
    for (const p of set) {
      const flutter=clock*(1.23+.75*p.k)+p.q;
      p.a*=drag;p.b*=drag;
      if(awake>.001){
        const x=p.x-mouse.x, y=p.y-mouse.y;
        const d2=x*x+y*y;
        if(d2<13500){
          const kick=(660+z*400)*dt*awake*(1-d2/13500)**2/Math.sqrt(d2+39);
          p.a+=(x-y*.31)*kick;
          p.b+=(y+x*.31-6)*kick;
        }
      }
      p.x+=dt*(gust+Math.cos(flutter)*(11+17*z)*eff+p.a);
      p.y+=dt*(p.v+Math.sin(flutter*.82)*6+p.b);
      if(p.y>p.h || p.y< -64){
        p.y=p.y>p.h ? p.y-p.h-35 : -24;
        p.x=random()*1800-64;
        p.a=p.b=0;
      }
      wrap(p);
      p.active=p.k<.39+.61*r && (!protectedArea(p.x,p.y)||i===0&&p.k<.11);
      if(!p.active)continue;
      const a=p.size;
      g.moveTo(p.x+a,p.y);
      if(i===0) g.arc(p.x,p.y,a,0,TAU);
      else g.ellipse(p.x,p.y,a,a*(.74+.24*Math.sin(flutter)),flutter*.42,0,TAU);
    }
    g.fill();
    if(i!==2)return;
    // 近景冰晶只在转向光源的一瞬出现六角亮边。
    g.beginPath();g.lineWidth=.72;
    g.globalAlpha=base*r*.59;g.strokeStyle='#ffffff';
    for(const p of set){
      if(!p.active || p.size<2.32)continue;
      const turn=clock*.83+p.q;
      const a=p.size*(1.02+Math.max(0,Math.sin(turn*1.81))*1.08);
      for(let n=0;n<3;n++){
        const theta=turn+n*Math.PI/3, dx=Math.cos(theta)*a, dy=Math.sin(theta)*a;
        g.moveTo(p.x-dx,p.y-dy);g.lineTo(p.x+dx,p.y+dy);
      }
    }
    g.stroke();
  }
  // 落在白色褶边、发箍与缎带上的小雪粒缓慢化开。
  const lace=[[943,53],[1001,41],[1043,58],[1085,92],[837,517],[884,494],[1376,470]];
  function settle(g,s,base,wind) {
    g.fillStyle='#fff';
    for(let i=0;i<lace.length;i++) {
      const k=(clock*.133+i*.376)%1;
      if(k>.65) continue;
      const h=cap(1-k/.37), amount=Math.min(1,(.65-k)*5,k*7);
      const x=lace[i][0]+h*(6*Math.sin(10*k+i)-19*wind);
      const y=lace[i][1]-h*93;
      const size=(1.55+.45*Math.cos(i))*amount;
      g.globalAlpha=base*s*.88;
      g.beginPath();g.ellipse(x,y,size*(h>0?1:1.4),size*(.52+h*.55),0,0,TAU);g.fill();
    }
  }
  window.precipitation=function(g,t,atmo,flow,pointer){
    const r=cap(atmo.rain||0),s=cap(atmo.snow||0),storm=cap(atmo.storm||0);
    const dt=last<0?0:Math.min(.14,Math.max(0,t-last))*(.60+.40*flow);
    last=t;
    if(s<.001 && r<.001)return;
    clock+=dt;
    const w=Math.max(-1,Math.min(1,atmo.wind||0));
    const awake=pointer?cap(1-(tide.t-pointer.time)*1.9):0;
    g.save();
    const base=g.globalAlpha;
    g.lineCap='round';
    for(let i=0;i<3;i++){
      if(r>.001)showers(g,rain[i],i,r,storm,w,dt,base);
      if(s>.001)powder(g,snow[i],i,s,w,dt,flow,base,pointer,awake);
    }
    if(s>.001&&!trail.openSea)settle(g,s,base,w);
    g.restore();
  };
})();
