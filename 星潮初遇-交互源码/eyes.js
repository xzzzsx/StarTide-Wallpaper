// 星潮初遇 · 眼睛动画。两眼的局部坐标沿头部倾角建立，眼睑、虹膜与反光各自运动。
(() => {
  'use strict';
  const angle = Math.atan(.5);
  const C = Math.cos(angle), S = Math.sin(angle);
  const clamp = n => Math.max(0, Math.min(1, n));
  const paths = new Map();
  function path(v) {
    if (typeof v !== 'string') return v;
    if (!paths.has(v)) paths.set(v, new Path2D(v));
    return paths.get(v);
  }
  const skinL = 'M 128 209 Q 146 202 161 203 Q 171 207 181 206 L 195 143 C 243 100 309 105 349 159 Q 373 197 413 235 Q 479 359 387 420 Q 306 469 211 444 Q 165 364 126 253 Z';
  const skinR = 'M 700 185 Q 731 105 806 97 Q 886 90 961 152 Q 1037 225 1086 232 L 1078 294 L 1065 365 Q 1038 442 930 438 Q 650 477 700 185 Z';
  const leftIris = 'M 257 214 C 210 256 212 340 248 383 Q 261 400 275 419 L 377 397 C 408 342 389 246 348 224 Q 308 191 257 214 Z';
  const rightIris = 'M 807 209 C 754 236 741 274 750 343 Q 755 371 776 397 L 906 410 C 964 358 965 276 926 226 Q 858 182 807 209 Z';
  const leftBase = 'M 222 296 C 228 206 294 161 355 226 C 394 267 404 355 380 401 C 358 439 302 452 271 418 C 232 377 218 340 222 296 Z';
  const rightBase = 'M 778 233 C 827 176 897 167 935 236 C 966 297 958 370 903 416 Q 824 464 775 404 C 744 360 733 281 778 233 Z';
  // 从外眼角至内眼角，开放、轻闭、笑眼三组曲线共用控制点。
  const eyeData = [
    {dir:1,
     top:[199,369,146,283,247,203,277,202,321,191,373,235,411,269],
     low:[213,396,255,420,276,430,314,420,358,411,382,404,402,365,408,322],
     close:[182,359,223,387,281,388,303,387,356,384,379,370,413,349],
     smile:[177,385,222,339,261,332,296,331,344,332,380,344,413,376]},
    {dir:-1,
     top:[1022,365,1066,281,918,205,857,199,810,191,744,227,713,257],
     low:[997,419,968,424,905,419,855,415,796,406,773,405,750,365,710,293],
     close:[1040,358,997,380,959,385,907,386,831,387,766,372,716,344],
     smile:[1048,390,1004,349,965,330,905,328,827,325,772,338,719,378]}
  ];
  function drawEyes(ctx, img, t, lookX=0, lookY=0, blink=0, delighted=0) {
    const b = clamp(blink), h = clamp(delighted);
    // 在局部坐标投影目光。边缘留出眼白，保持两眼会聚。
    const u = Math.max(-1,Math.min(1,lookX*C-lookY*S));
    const v = Math.max(-1,Math.min(1,lookY*C+lookX*S));
    const follow = Math.min(1,Math.hypot(u,v)*5 + b*18);
    if(follow < .001 && h < .001) return;
    ctx.save();
    ctx.translate(984,208);
    ctx.rotate(-angle);
    ctx.scale(.125,.125);
    ctx.translate(-560,-300);
    const mix=(x,y,a)=>x+(y-x)*a;
    const fill=(p,c)=>{ctx.fillStyle=c;ctx.fill(path(p))};
    const stroke=(p,c,w)=>{ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke(path(p))};
    function grad(g,cols) {
      cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g;
    }
    function linear(x,y,X,Y,...cols){ return grad(ctx.createLinearGradient(x,y,X,Y),cols) }
    function glow(x,y,w,z,color){
      ctx.save();ctx.translate(x,y);ctx.scale(w,z);
      ctx.fillStyle=grad(ctx.createRadialGradient(0,0,0,0,0,1),[color,color.slice(0,7)+'00']);
      ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    // 皮肤衬底在半闭时显露，发际、轮廓与脸颊各自保留原来的光向。
    function lidUnderlay(L) {
      ctx.save();
      ctx.clip(path(L?skinL:skinR));
      if(L){
        fill(skinL,linear(230,143,313,451,'#f9cdd6','#ffd6dd','#fcc1c6'));
        glow(420,378,144,177,'#fcd4daee');
        glow(157,205,52,127,'#ed98a0b8');
        glow(262,235,127,136,'#ffc1cc78');
        glow(236,436,200,110,'#ff9ea575');
        fill('M 111 246 L 125 257 C 136 303 155 329 191 426 L 120 368 Z','#601b2e');
        glow(168,257,43,102,'#de666958');
        glow(189,319,34,120,'#e1777b50');
      } else {
        fill(skinR,linear(909,101,918,440,'#f7cdd7','#f7cbd7','#ffb8c0'));
        glow(788,306,193,112,'#facfdaed');
        glow(895,159,166,134,'#ffb0bf73');
        glow(880,418,179,103,'#ff96a430');
        glow(719,305,219,188,'#f9d0dbff');
        glow(723,382,162,170,'#facbd496');
        glow(789,434,166,131,'#fac6ceae');
        glow(1069,247,97,107,'#ff8e8a80');
      }
      ctx.restore();
      if(L) {
        fill('M 87 286 Q 106 296 126 268 L 153 341 L 90 311 Z',linear(85,284,130,338,'#22234b','#1b1e43'));
        fill('M 122 240 C 136 300 175 368 189 430 C 179 396 132 304 122 240 Z','#531d2a');
        fill('M 151 173 L 154 170 Q 159 204 181 207 Q 165 208 159 202 Z','#505c96');
      } else {
        glow(818,430,136,62,'#ffbdc895');
        fill('M 1074 288 Q 1086 315 1119 331 L 1110 342 L 1062 359 Q 1071 312 1074 288 Z',linear(1070,300,1100,350,'#7a7ec2','#7b80c7'));
        fill('M 1083 262 Q 1082 307 1060 373 Q 1071 312 1083 262 Z','#262044');
      }
    }
    function iris(L,dx,dy) {
      const base=L?leftBase:rightBase;

      ctx.save();
      ctx.translate(dx,dy);
      fill(base,linear(0,205,0,430,'#211942','#3a4297','#74a8ff','#c7daec'));
      ctx.save();
      ctx.clip(path(base));
      glow(L?369:930,363,54,73,'#3358cce5');
      glow(L?227:756,325,65,116,'#22246fef');
      glow(L?320:844,382,89,52,'#f3ecf4ec');
      glow(L?260:765,401,38,39,'#3d62c7e8');
      glow(L?382:915,397,63,42,'#3860cbf5');
      glow(L?328:865,216,72,45,'#212348e5');
      // 保留原画的虹膜肌理与水晶高光，不缩放瞳孔。
      ctx.clip(path(L?leftIris:rightIris));
      ctx.translate(560,300);ctx.scale(8,8);ctx.rotate(angle);ctx.translate(-984,-208);
      const lx = L ? 918 : 980, ly = L ? 188 : 150;
      ctx.drawImage(img,(lx-904)*4,(ly-144)*4,300,280,lx,ly,75,70);
      ctx.restore();
      stroke(base,linear(0,221,0,419,'#151132','#353f93','#3458b0'),3.25);
      // 上下转动时，虹膜下缘的透射光沿弧面改变。
      ctx.save();ctx.clip(path(base));
      glow(L?314:853,396,86,44,'#e2f1ff9a');
      glow(L?320:856,407,73,35,'#dceefa9c');
      glow(L?271:771,401,43,56,'#4165c990');
      glow(L?376:912,389,45,67,'#3e6edf94');
      glow(L?310:853,211,115,40,'#1b173ecc');
      const lx0=L?308:842, ly0=L?252:242;
      glow(lx0-0.16*dx,ly0-0.16*dy,28,28,'#ffffff50');
      glow(lx0-.22*dx,ly0-.22*dy,14+2*Math.cos(2.7*t),12,'#ffffffbc');
      ctx.restore();
      ctx.restore();
    }
    function draw(d,L) {
      const dx=(L?24:30)*u, dy=16*v;
      const dir=d.dir;
      const H=d.close.map((z,i)=>mix(z,d.smile[i],h));
      const top=d.top.map((z,i)=>mix(z,H[i],b));
      const [x,y,ax,ay,bx,by,cx,cy,ex,ey,fx,fy,qx,qy]=top;
      let lid=new Path2D();
      lid.moveTo(x,y);
      lid.bezierCurveTo(ax,ay,bx,by,cx,cy);
      lid.bezierCurveTo(ex,ey,fx,fy,qx,qy);
      // 下睑轻抬，闭合时控制点与上睑相接。
      const low=d.low;
      const k=b;
      const bottom = new Path2D(), hole = new Path2D(lid);
      const lower = low.map((z,i) => mix(z, H[[2,3,4,5,6,7,6,7,6,7,6,7,8,9,10,11][i]], k));
      bottom.moveTo(x,y);
      bottom.bezierCurveTo(...lower.slice(0,6));
      bottom.bezierCurveTo(...lower.slice(6,12));
      bottom.bezierCurveTo(...lower.slice(12),qx,qy);
      hole.bezierCurveTo(...lower.slice(14,16),...lower.slice(12,14),...lower.slice(10,12));
      hole.bezierCurveTo(...lower.slice(8,10),...lower.slice(6,8),...lower.slice(4,6));
      hole.bezierCurveTo(...lower.slice(2,4),...lower.slice(0,2),x,y);
      hole.closePath();
      if (b>.001) lidUnderlay(L);
      if (b<.995) {
        ctx.save();ctx.clip(hole);
        const lam=linear(0,cy,0,cy+200,'#9479ac','#e1c9e5','#ffeef1');
        ctx.fillStyle=lam;ctx.fillRect(80,125,1040,352);
        ctx.fillStyle=linear(qx,0,qx-95*dir,0,'#ffd6db','#ffdde3e6','#ffecf700');
        ctx.fillRect(80,125,1040,352);
        iris(L,dx,dy);
        ctx.save();
        ctx.translate(dx,dy);
        ctx.clip(path(L?leftBase:rightBase));
        ctx.translate(-dx,-dy);
        stroke(bottom,linear(0,330,0,420,'#393872','#3461a4'),10);
        ctx.restore();
        stroke(lid,'#35134122',24);
        stroke(lid,'#18113140',6);

        ctx.restore();
      }
      if(b>.001){
        const e=1-b;

        // 双眼皮、睫线及外侧的笔锋跟随上睑弧度。
        let crease = new Path2D();
        const bend = mix(-78,22-75*h,b);
        crease.moveTo(cx-83*dir,cy-37-22*b);
        crease.quadraticCurveTo(cx-8*dir,cy-44+bend,cx+84*dir,cy-32-23*b);
        crease.quadraticCurveTo(cx-8*dir,cy-34+bend,cx-83*dir,cy-37-22*b);
        fill(crease,L?'#ae4358b8':'#d7657cce');
        let lashes=new Path2D(lid);
        lashes.bezierCurveTo(fx-5*dir,fy-17,ex,ey-31+5*b,cx,cy-31+5*b);
        lashes.bezierCurveTo(bx,by-31+5*b,ax-dir*(50-21*b),ay-38,x-dir*(55+18*e),y-27-4*b);
        lashes.quadraticCurveTo(x-dir*28,y-18,x+dir*10*e,y+17*e);
        lashes.closePath();
        const color=linear(x-60*dir,cy,qx,cy+8,'#5e1c3e','#1b102c','#302040','#a32b50');
        fill(lashes,color);
        // 外眼睫毛贴住眼线根部，两条短弧线在闭眼时自然转向。
        for(let i=0;i<2;i++){
          const r = new Path2D();
          const xx = x-dir*(23+11*i-10*b), yy = y-(23+e*(56-31*i));
          r.moveTo(xx+dir*26,yy+10+12*b);
          r.quadraticCurveTo(xx-dir*4,yy+4,xx-dir*(40+13*i),yy-22+16*i);
          r.quadraticCurveTo(xx-dir*7,yy-6,xx+dir*15,yy-8+b*6);
          r.quadraticCurveTo(xx+dir*22,yy+b*6,xx+dir*26,yy+10+12*b);
          r.closePath();
          fill(r,color);
        }
        ctx.save();ctx.clip(lashes);
        glow(cx+21*dir,cy-18,50,9,'#aeadff50');
        ctx.restore();
      }
    }
    if(follow>.001) {
      ctx.save();ctx.globalAlpha *= follow;
      draw(eyeData[0],true);
      draw(eyeData[1],false);
      ctx.restore();
    }
    if(h>0){
      ctx.globalAlpha*=h;
      glow(286,449,139,75,'#ff557158');glow(902,451,175,83,'#ff59745c');
      // 笑时脸颊的细碎暖色笔触。
      stroke('M 257 441 l -13 17 M 277 439 l -16 21 M 292 440 l -14 16 M 857 449 l -14 18 M 873 447 l -16 21 M 890 447 l -14 17','#ee5d732f',3);
    }
    ctx.restore();
  }
  window.drawEyes=drawEyes;
})();
