// 只在内容、窗口或桌面布局发生变化时寻找空位。坐标统一用网页逻辑像素。
const safeUI={
 icons:[],area:null,gear:null,bar:null,stamp:'',desktop:false,hot:null,
 frame(){
  return this.area||[0,0,innerWidth,innerHeight];
 },
 // 在理想锚点、桌面边缘以及各障碍物的两侧搜索。对每个横坐标，合并遮挡的纵向区间。
 find(w,h,points,avoid=this.icons,gap=11,bottom=0){
  const [l,t,r,b]=this.frame(),xmin=Math.ceil(l+13),ymin=Math.ceil(t+13);
  const xmax=Math.max(xmin,Math.floor(r-w-13)),ymax=Math.max(ymin,Math.floor(b-h-13-bottom));
  const xs=new Set([xmin,xmax]);
  const put=x=>xs.add(cap(Math.round(x),xmin,xmax));
  for(const p of points)put(p.x);
  const blocks=avoid.map(([x,y,a,c])=>[Math.floor(x-gap),Math.floor(y-gap-bottom),Math.ceil(x+a+gap),Math.ceil(y+c+gap)]);
  for(const [left,,right] of blocks){put(left-w);put(right)}
  blocks.sort((a,b)=>a[1]-b[1]);
  let best=null;
  for(const x of xs){
   let top=ymin;
   function tryGap(edge){
    if(edge<top)return;
    for(const aim of points){
     const y=cap(Math.round(aim.y),top,edge);
     const loss=(x-aim.x)**2+1.35*(y-aim.y)**2+(aim.bias||0);
     if(!best||loss<best.loss)best={x,y,loss,flip:aim.flip};
    }
   }
   for(const [left,up,right,down] of blocks){
    if(right<=x||left>=x+w||down<=top||up>=ymax+h)continue;
    tryGap(Math.min(ymax,up-h));
    top=Math.max(top,down);
    if(top>ymax)break;
   }
   tryGap(ymax);
  }
  return best;
 },
 set(rects,area,desk){
  const stamp=JSON.stringify([rects,area,desk,innerWidth,innerHeight]);
  if(this.stamp===stamp)return false;
  this.stamp=stamp;this.icons=rects;this.area=area;this.desktop=desk;
  this.tools();return true;
 },
 tools(){
  const [l,t,r,b]=this.frame(),k=$('knob');
  this.gear=null;this.bar=null;this.hot=null;
  if(!this.desktop){
   k.style.left=k.style.top=k.style.right='';
   const bar=$('daytrip');bar.style.width=bar.style.left=bar.style.top=bar.style.bottom=bar.style.transform='';
   return;
  }
  const w=k.offsetWidth,h=k.offsetHeight;
  const spot=this.find(w,h,[{x:r-w-18,y:t+17}]);
  if(spot){
   k.style.right='auto';k.style.left=spot.x+'px';k.style.top=spot.y+'px';
   this.gear=[spot.x,spot.y,w,h];this.hot=[spot.x+w/2,spot.y+h/2];
  }
  this.tour();
 },
 tour(){
  this.bar=null;
  const el=$('daytrip');
  if(!this.desktop||el.hidden)return;
  const [l,t,r,b]=this.frame(),blocks=this.gear?[...this.icons,this.gear]:this.icons;
  let w,h,aim,pos;
  // 横向空间不够时让标题换行，给结束按钮留出完整的点击区。
  for(const limit of [404,340,280,224]){
   el.style.width=Math.min(limit,r-l-26)+'px';
   w=el.offsetWidth;h=el.offsetHeight;
   aim={x:(l+r-w)/2,y:b-h-20};
   pos=this.find(w,h,[aim],blocks)||this.find(w,h,[aim],blocks,5);
   if(pos)break;
  }
  if(!pos)pos=aim;
  this.bar=[pos.x,pos.y,w,h];
  Object.assign(el.style,{left:pos.x+'px',top:pos.y+'px',bottom:'auto',transform:'none'});
 },
 bubble(el){
  const near=visit.stage==='front',wide=outing.active()&&outing.boat;
  const x=near?visit.goal:road.on?road.x:1010,s=road.scale||1;
  const gap=near||!road.on?286:(wide?175:119)*s;
  const h=near?208:!road.on?122:wide&&road.state==='sleep'?road.y-226*s:road.y-283*s;
  const ww=parseFloat(surface.style.width);
  const cx=(innerWidth-ww)/2+(x/1672-box[0])/box[2]*ww,dx=gap/1672/box[2]*ww;
  const target=(h/941-box[1])/box[3]*innerHeight;
  const right=x<box[0]*1672+box[2]*1672*.42;
  const obstacles=this.icons.slice();
  if(this.gear)obstacles.push(this.gear);
  if(this.bar)obstacles.push(this.bar);
  const [l,t,r,b]=this.frame();
  let w,height,points,spot;
  el.style.maxWidth='';
  for(const limit of [0,246,190]){
   if(limit){
    if(w<=limit)continue;
    el.style.maxWidth=Math.min(limit,r-l-26)+'px';
   }
   w=el.offsetWidth;height=el.offsetHeight;
   const y=target-height-8;
   points=[{x:cx-dx-w,y,flip:false,bias:right?3600:0},{x:cx+dx,y,flip:true,bias:right?0:3600}];
   // 另一侧有空位时，优先让整句和喇叭一起过去，保留气泡尾巴的空间。
   spot=this.find(w,height,points,obstacles,12,19)||this.find(w,height,points,obstacles,5);
   if(spot)break;
  }
  if(!spot){
   // 极密的桌面放不下整句时，优先让播放按钮可点击。
   const play=$('speakBubble'),sw=play.offsetWidth||44,sh=play.offsetHeight||44;
   const sx=w-sw-11,sy=(height-sh)/2;
   const hit=this.find(sw,sh,points.map(p=>({...p,x:p.x+sx,y:p.y+sy})),
     [...obstacles,[l,t,sx,b-t],[l,t,r-l,sy],[l,b-sy,r-l,sy],[r-11,t,11,b-t]],4);
   spot=hit?{x:hit.x-sx,y:hit.y-sy,flip:hit.flip}:this.find(w,height,points,[]);
  }
  const {x:px,y:py,flip}=spot;
  el.classList.toggle('right',!!flip);
  el.style.transform='translate3d('+Math.round(px)+'px,'+Math.round(py)+'px,0)';
  return {x:px,y:py,w,h:height,flip};
 }
};
