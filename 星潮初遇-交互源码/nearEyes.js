// 近景眼睛。虹膜采用原画纹理，上下眼睑按脸部透视分别绘制。
(() => {
  'use strict';
  const lim=x=>Math.min(1, Math.max(0,x));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const paths=new Map();
  const path=s=>{
    if (!paths.has(s))paths.set(s,new Path2D(s));
    return paths.get(s);
  };
  const sides=[
    {
      d:1, cx:568,cy:576,
      // 路径从外眼角开始，依次经过虹膜上方和内眼角。
      open:[513,614,475,577,538,534,560,536,582,535,601,547,616,561],
      low:[523,623,539,625,552,621,569,615,591,610,606,608,616,601,619,576],
      shut:[500,592,516,600,536,602,557,598,581,593,601,585,616,573],
      joy:[499,610,514,584,539,574,556,571,577,568,598,573,616,585],
      skin:path('M 471 560 L 486 530 Q 496 541 505 543 L 510 540 L 506 527 L 518 519 Q 555 489 581 507 Q 595 536 608 542 Q 635 551 625 595 Q 620 609 610 614 Q 511 659 479 594 Z'),
      rim:path('M 551 621 Q 582 610 607 608 Q 580 611 550 622 Q 547 623 546 626 Z'),
      base:path('M 527 592 C 512 533 573 510 600 552 C 619 580 610 615 590 625 C 562 639 533 617 527 592 Z'),
      iris:path('M 527 591 C 519 558 538 537 560 538 C 599 535 621 582 604 607 Q 573 611 554 619 C 537 615 530 599 527 591 Z'),
    },{
      d:-1,cx:787,cy:548,
      open:[844,576,876,539,819,505,789,507,768,506,748,523,735,544],
      low:[838,585,825,589,812,590,793,589,775,589,759,591,744,584,733,559],
      shut:[853,549,842,562,817,569,793,570,771,571,753,564,737,555],
      joy:[851,566,832,549,815,540,792,542,771,544,750,556,738,573],
      skin:path('M 730 532 Q 735 529 737 503 Q 752 465 790 469 Q 822 469 831 485 L 866 521 Q 870 553 846 582 Q 823 605 770 597 Q 732 596 731 560 Z'),
      rim:path('M 759 590 Q 790 587 816 590 L 819 593 Q 815 589 759 591 Z'),
      base:path('M 746 544 C 750 492 814 494 827 537 C 842 595 784 624 755 585 Q 743 569 746 544 Z'),
      iris:path('M 747 547 C 749 494 816 495 828 542 Q 837 572 813 588 Q 789 586 761 589 Q 744 575 747 547 Z')
    }
  ];
  function nearEyes(g,img,t,lookX=0,lookY=0,blink=0,happy=0,wink=0){
    const h=lim(happy), active=lim(4*Math.hypot(lookX,lookY)+blink*20+Math.abs(wink)*20+h*2);
    const driftX=Math.max(-1,Math.min(1,lookX)),driftY=Math.max(-1,Math.min(1,lookY));
    const fill=(p,c)=>{g.fillStyle=c;g.fill(p)};
    const stroke=(p,c,w)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(p)};
    const grad=(x,y,X,Y,...colors)=>{
      const q=g.createLinearGradient(x,y,X,Y);
      colors.forEach((c,k)=>q.addColorStop(k/(colors.length-1),c));
      return q;
    };
    const glow=(x,y,w,z,color)=>{
      g.save();g.translate(x,y);g.scale(w,z);
      const tint=g.createRadialGradient(0,0,0,0,0,1);
      tint.addColorStop(0,color);tint.addColorStop(1,color.slice(0,7)+'00');
      g.fillStyle=tint;g.fillRect(-1,-1,2,2);g.restore();
    };
    // 眉毛与刘海在原画中有交叠，关闭眼睑时仅补画被上睫线遮住的短发梢。
    function underlay(o){
      const L=o.d===1;
      g.save();
      g.clip(o.skin);
      if(L){
        fill(o.skin,grad(559,505,576,626,'#f8cccc','#ffd6d2','#ffc2bd'));
        glow(608,583,79,78,'#fbd4d5d4');
        glow(508,590,32,63,'#f7999f78');
        glow(539,631,63,29,'#ffafb271');
      }else{
        fill(o.skin,grad(790,475,800,600,'#fccbc8','#fdd5d2','#ffbcb9'));
        glow(742,574,59,94,'#fad3d4df');
        glow(856,528,27,65,'#f7888e75');
        glow(802,606,76,33,'#ffb3b2ac');
      }
      g.restore();
      if(L){
        glow(562,627,65,22,'#ffb9b4bc');
        glow(597,616,42,25,'#ffc4c2d1');
        fill(path('M 457 602 Q 471 597 476 588 L 484 601 Q 472 605 463 604 Z'),grad(468,604,478,594,'#6571bf','#414c86'));
        fill(path('M 470 565 Q 476 598 493 612 Q 481 593 470 565 Z'),'#492344');
        fill(path('M 509 517 Q 511 535 518 537 Q 514 530 515 517 Z'),grad(510,516,516,516,'#515994','#797fbd','#384275'));
      }else{
        glow(796,593,62,16,'#ffc1bcb8');
        fill(path('M 866 531 Q 878 541 891 549 L 864 555 Z'),grad(867,533,883,555,'#6070bd','#7382da'));
        fill(path('M 864 509 Q 873 541 854 578 Q 870 541 864 509 Z'),'#3a1843');
        fill(path('M 806 459 Q 815 486 805 497 Q 810 480 806 459 Z'),'#646aab');
      }
    }
    function iris(o,dx,dy){
      const {cx,cy}=o;
      const qx=img.naturalWidth/1254,qy=img.naturalHeight/1254;
      g.save();
      g.translate(dx,dy);g.clip(o.base);
      fill(o.base,grad(cx,cy-40,cx,cy+46,'#191649','#21428e','#4597ef','#badeff'));
      g.save();g.clip(o.iris);
      g.drawImage(img,(cx-48)*qx,(cy-48)*qy,96*qx,96*qy,cx-48,cy-48,96,96);
      g.restore();
      glow(cx+7,cy+37,34,23,'#ece9ffd8');
      glow(cx-19,cy+38,21,19,'#5296f5f8');
      glow(cx+31,cy+32,22,24,'#6096f7ec');
      glow(cx,cy-42,54,16,'#19184bf4');
      glow(cx+4,cy+42,29,16,'#e0e4faab');
      stroke(o.base,grad(cx,cy-40,cx,cy+45,'#121332','#162145','#304996'),2.2);
      // 光斑随视线做小幅反向移动，触碰时亮起。
      const hx=cx-(o.d===1?0:1)-.16*dx,hy=cy-24-.15*dy;
      const v=.5+.5*Math.cos(t*2.83);
      glow(hx,hy,10+5*v+10*h,10+5*v+10*h,'#e3fcffb2');
      glow(hx,hy,6,6,'#ffffffe6');
      if(h>.01){
        g.globalAlpha*=h;
        glow(cx,cy+17,37,27,'#a0ffff88');
        glow(hx,hy,21,2,'#f4ffffce');
        glow(hx,hy,2,21,'#f4ffffce');
      }
      g.restore();
    }
    function eye(o){
      const {d}=o,b=lim(Math.max(blink,d*wink));
      const close=o.shut.map((z,i)=>lerp(z,o.joy[i],h));
      const [x,y,ax,ay,bx,by,cx,cy,ex,ey,fx,fy,nx,ny]=o.open.map((z,i)=>lerp(z,close[i],b));
      const lid=new Path2D();
      lid.moveTo(x,y);
      lid.bezierCurveTo(ax,ay,bx,by,cx,cy);
      lid.bezierCurveTo(ex,ey,fx,fy,nx,ny);
      if(b>.01)underlay(o);
      if(b<.994){
        const hole=new Path2D(lid);
        const keys=[2,3,4,5,6,7,6,7,6,7,6,7,8,9,10,11];
        const a=o.low.map((z,i)=>lerp(z,close[keys[i]],b));
        hole.bezierCurveTo(a[14],a[15],a[12],a[13],a[10],a[11]);
        hole.bezierCurveTo(a[8],a[9],a[6],a[7],a[4],a[5]);
        hole.bezierCurveTo(a[2],a[3],a[0],a[1],x,y);
        hole.closePath();
        g.save();g.clip(hole);
        fill(hole,grad(x,cy,x,cy+82,'#aa8ba9','#dac8df','#fff4f3'));
        fill(hole,grad(nx,0,nx-d*38,0,'#ffd5d2','#ffeed5aa','#fffbf300'));
        iris(o,driftX*10.4,driftY*7.8);
        stroke(lid,'#320c471c',12);stroke(lid,'#17052231',5);
        g.restore();
        if(b<.01)fill(o.rim,'#b54143da');
        else {
          const rim=new Path2D();
          rim.moveTo(a[4],a[5]);
          rim.bezierCurveTo(a[6],a[7],a[8],a[9],a[10],a[11]);
          g.save();g.globalAlpha*=1-b;
          stroke(rim,'#ab4849c9',1.1);g.restore();
        }
      }
      if(b>.01){
        // 上睑线、眼尾和分开的睫毛一起转动。
        const a=1-b;
        const crease=new Path2D();
        crease.moveTo(cx-37*d,cy-16-5*b+4*d);
        const yy=cy-37+21*b-19*b*h;
        crease.quadraticCurveTo(cx-d*3,yy,cx+d*30,cy-17-5*b-5*d);
        crease.quadraticCurveTo(cx-d*3,yy+4,cx-37*d,cy-16-5*b+4*d);
        fill(crease,'#bc5a5bab');
        const lashes=new Path2D(lid);
        lashes.bezierCurveTo(fx-3*d,fy-6,ex,ey-13,cx,cy-13);
        lashes.bezierCurveTo(bx,by-13,ax-d*(14+6*a),ay-15,x-d*(23+5*a),y-12);
        lashes.quadraticCurveTo(x-d*10,y-7,x+d*5*a,y+2*a);
        lashes.closePath();
        const ink=grad(x-23*d,y,nx,ny,'#742e3e','#2b1225','#130c24','#241529','#ab4a46');
        fill(lashes,ink);
        for(let j=0;j<2;j++){
          const u=x-d*(12+j*4+7*a),v=y-8-a*(25-j*14);
          const lash=new Path2D();
          lash.moveTo(u+10*d,v+6);
          lash.quadraticCurveTo(u-3*d,v+2,u-d*(16+j*6),v-8+j*7);
          lash.quadraticCurveTo(u-4*d,v-3,u+d*3,v-3);
          lash.quadraticCurveTo(u+6*d,v-3,u+10*d,v+6);fill(lash,ink);
        }
        g.save();g.clip(lashes);
        glow(cx+3*d,cy-9,16,4,'#a6afff62');g.restore();
      }
    }
    g.save();
    if(active>.001){
      g.save();g.globalAlpha*=active;
      eye(sides[0]);eye(sides[1]);g.restore();
    }
    if(h>.001){
      g.globalAlpha*=h;
      glow(568,643,61,36,'#ff5f717d');
      glow(799,615,55,34,'#ff62727d');
      glow(546,635,22,6,'#fff1ec5f');
      glow(821,606,21,6,'#fff3ee67');
    }
    g.restore();
  }
  window.nearEyes=nearEyes;
})();
