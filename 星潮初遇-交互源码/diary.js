// 鲸鱼日记仅接收实际发生的动作。每个时段收录一次同名动作，合并后续次数。
const diary=(()=>{
 const prefix='tide-journal-1/',switchKey=prefix+'off',dayMs=86400000;
 const periods=['夜深','清晨','上午','中午','下午','傍晚','夜晚'];
 const segment=t=>[300,540,660,840,1020,1140,1440].findIndex(edge=>t<edge);
 const keyOf=ms=>local8(ms).slice(0,10);
 const shortDate=d=>+d.slice(5,7)+' 月 '+ +d.slice(8)+' 日';
 const week=d=>'日一二三四五六'[new Date(d).getUTCDay()];
 const hhmm=t=>[Math.floor(t/60),t%60].map(n=>('0'+n).slice(-2)).join(':');
 const validId=s=>typeof s==='string'&&/^[a-z][a-z0-9_-]{0,31}$/i.test(s);
 const validTime=t=>Number.isInteger(t)&&t>=0&&t<1440;
 const lines=Object.create(null);
 let enabled=true,local=true,dates=[],selected='',book,midnight,tab,feed;
 const ref=name=>book.querySelector('#wj-'+name);
 function read(date){
  try{
   const raw=localStorage.getItem(prefix+date);
   if(!raw||raw.length>100000)return [];
   const list=JSON.parse(raw);
   if(!Array.isArray(list))return [];
   return list.slice(0,168).filter(o=>o&&validId(o.id)&&typeof o.label==='string'&&o.label.length<=48&&
    validTime(o.t)&&validTime(o.end)&&o.end>=o.t&&Number.isInteger(o.n)&&o.n>0&&o.n<=1440);
  }catch{return []}
 }
 function write(key,value){
  try{
   if(value===null)localStorage.removeItem(key);
   else localStorage.setItem(key,value);
  }catch{local=false}
 }
 function roll(now=Date.now()){
  const today=keyOf(now);
  if(dates[6]===today)return false;
  if(!selected||selected===dates[6])selected=today;
  dates=Array.from({length:7},(_,i)=>keyOf(now+(i-6)*dayMs));
  if(!dates.includes(selected))selected=today;
  for(const d of Object.keys(lines))if(!dates.includes(d))delete lines[d];
  for(const d of dates)if(!lines[d])lines[d]=read(d);
  // 清理未运行期间过期的本日记条目，不接触壁纸设置。
  try{
   for(let n=localStorage.length-1;n>=0;n--){
    const k=localStorage.key(n);
    if(k?.startsWith(prefix)&&/^\d{4}-\d{2}-\d{2}$/.test(k.slice(prefix.length))&&!dates.includes(k.slice(prefix.length)))localStorage.removeItem(k);
   }
  }catch{local=false}
  clearTimeout(midnight);
  midnight=setTimeout(()=>{if(roll())refresh(true)},dayMs-(now+28800000)%dayMs+100);
  return true;
 }
 function log(id,label){
  if(!enabled||document.hidden||!validId(id)||typeof label!=='string'||!label.trim())return;
  const now=Date.now(),changed=roll(now),date=dates[6],t=Math.floor((now+28800000)%dayMs/60000);
  label=label.trim().slice(0,48);
  const list=lines[date];
  const old=list.find(o=>o.id===id&&o.label===label&&segment(o.t)===segment(t));
  if(old){
   if(t<=old.end)return;
   old.end=t;old.n++;
  }else{
   // 各时段单独留位，凌晨的频繁互动不会挤掉白天和晚上的故事。
   if(list.filter(o=>segment(o.t)===segment(t)).length>=24)return;
   list.push({id,label,t,end:t,n:1});
  }
  write(prefix+date,JSON.stringify(list));
  if(book?.open)refresh(changed);
 }
 const css=`
 #whale-journal{width:min(438px,calc(100vw - 22px));max-width:none;height:min(628px,calc(100vh - 28px));max-height:none;overflow:hidden;padding:0;border:0;border-radius:23px;background:#f6f9fd;color:#203d68;box-shadow:0 22px 85px #0c1a4659;color-scheme:light;font-variant-numeric:tabular-nums}
 #whale-journal[open]{display:flex;flex-direction:column}
 #whale-journal::backdrop{background:#09163452}
 #whale-journal button{border:none;background:none;padding:0;color:inherit;line-height:1.4}
 #whale-journal button:focus-visible{outline:2px solid #758edd;outline-offset:-2px}
 #whale-journal button:hover{background:#668cd416}
 #whale-journal header{position:relative;padding:20px 24px 27px;background:linear-gradient(126deg,#214881,#447ab7 64%,#649cce);color:white;isolation:isolate}
 #whale-journal header svg{position:absolute;right:0;bottom:0;width:100%;height:100%;z-index:-1}
 #whale-journal h2{font-size:22px;font-weight:600;letter-spacing:3px;margin:0 0 5px}
 #wj-date{font-size:12px;letter-spacing:.4px;color:#ebf5ff}
 #whale-journal #wj-close{position:absolute;right:13px;top:13px;font:22px/28px Arial;border-radius:50%;width:29px;height:29px;color:white;background:#20396333}
 #whale-journal #wj-close:hover{background:#17336380}
 #whale-journal #wj-close:focus-visible{outline-color:white}
 #wj-days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;padding:10px 16px;background:white;border-bottom:1px solid #e2ebf7}
 #whale-journal #wj-days button{display:flex;align-items:center;flex-direction:column;padding:5px 0 4px;gap:1px;min-width:0;border-radius:13px;font-size:16px;font-weight:600}
 #wj-days small{display:block;font-size:11px;color:#64799c;font-weight:400}
 #wj-days button::after{content:'';width:4px;height:4px;border-radius:50%;margin-top:2px}
 #wj-days button.has::after{background:#4e8fd3}
 #whale-journal #wj-days button[aria-pressed=true]{background:#3566a8;color:white}
 #wj-days button[aria-pressed=true] small{color:#e3f0ff}
 #wj-days button.has[aria-pressed=true]::after{background:#ffda97}
 #wj-feed{flex:1;min-height:0;overflow:auto;scrollbar-width:thin;scrollbar-color:#aec2de transparent;touch-action:pan-y;overscroll-behavior:contain;background:radial-gradient(#7e9eca24 .7px,transparent .9px) 0 0/15px 15px;padding:6px 20px 20px}
 #wj-feed section{padding:10px 0 2px}
 #wj-feed h3{margin:0 0 5px;display:flex;align-items:center;gap:8px;font-size:14px;letter-spacing:1px;font-weight:600}
 #wj-feed h3 svg{width:23px;height:23px}
 #wj-feed h3::after{content:'';flex:1;border-bottom:1px dashed #c9d7ec;margin-left:6px}
 #wj-feed .wj-entries{background:#ffffffea;padding:2px 11px;border-radius:14px;border:1px solid #e3eaf6}
 #wj-feed .wj-item{display:flex;gap:10px;align-items:center;min-height:42px}
 #wj-feed .wj-item+.wj-item{border-top:1px solid #edf1f9}
 #wj-feed time{font-size:12px;color:#597399;letter-spacing:.4px}
 #wj-feed .wj-item span{overflow-wrap:anywhere;flex:1;padding:7px 0}
 #wj-feed .wj-item small{white-space:nowrap;font-size:11px;color:#567299}
 #whale-journal .wj-item button{display:flex;align-items:center;justify-content:center;gap:4px;color:#3c66a0;font-size:12px;padding:6px;white-space:nowrap}
 #wj-feed button:before{content:'';border-color:transparent transparent transparent #507ab6;border-style:solid;border-width:4px 0 4px 6px}
 #wj-empty{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;height:100%;min-height:85px;color:#55729c;font-size:14px}
 #wj-empty svg{width:86px;height:auto}
 #whale-journal footer{border-top:1px solid #dce6f2;background:white;display:flex;align-items:center;justify-content:space-between;padding:10px 15px;color:#5c7596;font-size:12px;gap:4px}
 #whale-journal footer button{font-size:12px;padding:7px 6px;border-radius:8px}
 #whale-journal #wj-record{display:flex;align-items:center;gap:6px;color:#264b80}
 #wj-record:before{content:'';width:29px;height:17px;border-radius:10px;background:radial-gradient(circle at 9px,#fff 6px,transparent 6.8px),#9baac0}
 #wj-record[aria-checked=true]:before{background:radial-gradient(circle at 20px,#fff 6px,transparent 6.8px),#3f77bb}
 #whale-journal #wj-confirm{color:#993d50;background:#fce7ea}
 #wj-warn{flex:1;color:#843649}
 @media(max-width:380px){#whale-journal header{padding-left:16px}#wj-feed{padding:5px 10px 12px}#wj-days{padding:9px 6px}#whale-journal footer{padding:8px}#wj-feed .wj-item{gap:6px}}
 @media(max-height:530px){#whale-journal header{padding-top:10px;padding-bottom:13px}#wj-days{padding-top:3px;padding-bottom:3px}#whale-journal footer{padding-top:4px;padding-bottom:4px}#whale-journal h2{font-size:18px;margin:0}}
 @media(max-height:330px){#whale-journal{overflow:auto;touch-action:pan-y}#wj-feed{flex:auto;min-height:112px}#wj-days small{display:none}}
 `;
 // 手账页眉和时间标记都是静态矢量画，合上时不创建动画或合成层。
 const whale=`<g transform="rotate(-11 59 43)">
 <path fill="#b6e0ff" d="M10 48 Q9 23 36 19 C65 14 68 42 91 44 Q106 46 110 29 C102 33 93 28 93 16 Q107 15 113 23 Q115 14 130 15 Q127 30 116 30 C113 64 72 73 43 72 Q13 70 10 48"/>
 <path fill="#f7fcff" d="M11 52 Q25 59 48 52 T83 57 Q96 58 104 51 Q90 72 47 72 Q16 71 11 52"/>
 <path fill="#82bbed" d="M58 46 Q57 59 72 63 Q77 52 67 46"/>
 <circle fill="#264572" cx="31" cy="44" r="3.2"/><circle fill="#fff" cx="30" cy="43" r="1.1"/>
 <path fill="none" stroke="#416096" stroke-width="1.6" stroke-linecap="round" d="M13 48 Q17 53 22 49"/>
 <ellipse fill="#f9b8bf" cx="39" cy="50" rx="5" ry="2.4"/>
 <path fill="#d7efff" d="M38 15 Q25 0 32 0 Q37 0 38 15 M42 14 Q46 -2 53 3 Q56 7 42 14"/>
 </g>`;
 const heading=`<svg aria-hidden="true" viewBox="0 0 438 111" preserveAspectRatio="xMaxYMax meet">
 <path fill="#ffdfaa" d="M211 35 Q211 26 202 26 Q211 26 211 17 Q211 26 220 26 Q211 26 211 35 M247 72 Q247 66 240 66 Q247 66 247 58 Q247 66 254 66 Q247 66 247 72 M369 23 Q369 17 362 17 Q369 17 369 11 Q369 17 376 17 Q369 17 369 23"/>
 <g fill="#c4e6ff"><circle cx="184" cy="49" r="1"/><circle cx="251" cy="30" r="1.7"/><circle cx="396" cy="67" r="2"/><circle cx="290" cy="21" r="1.5"/></g>
 <path fill="#91bdf0" d="M-450 104 H0 Q45 86 96 100 T245 95 Q310 78 375 90 T438 83 V111 H-450"/>
 <g transform="translate(261 14) scale(.93)">${whale}</g>
 <path fill="#c7e9ff" d="M-450 101 H0 Q64 91 119 102 T288 96 T438 92 V111 H-450"/>
 <path fill="#fff" d="M-450 104 H0 Q64 98 129 105 T295 102 T438 100 V111 H-450"/>
 </svg>`;
 function timeIcon(k){
  const lunar=k===0||k===6,sunset=k===1||k===5;
  const art=lunar?'<path d="M16 2 A10 10 0 1 0 30 20 Q15 23 16 2" fill="#8293de"/><path d="M23 4 Q23 10 28 10 Q23 10 23 16 Q23 10 18 10 Q23 10 23 4" fill="#db9b4d"/>':
   '<g stroke="#d49040" stroke-width="1.7" stroke-linecap="round"><path d="M16 2v3M2 16h3M27 16h3M6 6l2 2M26 6l-2 2'+(sunset?'':'M16 27v3M6 26l2-2M26 26l-2-2')+'"/></g>'+
   (sunset?'<path d="M8 18a8 8 0 0 1 16 0" fill="#ffb26c"/><path d="M4 20h24M9 24h14" fill="none" stroke="#6291c0" stroke-width="2" stroke-linecap="round"/>':'<circle cx="16" cy="16" r="8" fill="#ffca69"/>');
  return '<svg aria-hidden="true" viewBox="0 0 32 32">'+art+'</svg>';
 }
 function element(tag,parent,cls='',txt=''){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(txt)el.textContent=txt;
  parent.append(el);
  return el;
 }
 function renderFeed(){
  const list=lines[selected],entries=document.createDocumentFragment();
  for(let k=6;k>=0;k--){
   const group=list.filter(o=>segment(o.t)===k).sort((a,b)=>b.t-a.t);
   if(!group.length)continue;
   const section=element('section',entries);
   element('h3',section).innerHTML=timeIcon(k)+periods[k];
   const wrap=element('div',section,'wj-entries');
   for(const o of group){
    const row=element('div',wrap,'wj-item');
    element('time',row,'',hhmm(o.t));
    element('span',row,'',o.label);
    if(o.n>1)element('small',row,'',o.n+' 次').title='上一次 '+hhmm(o.end);
    // 仅重演可公开点选的动作，不回调时间、天气或历史状态。
    const act=document.querySelector('[data-act="'+o.id+'"]');
    if(act&&o.id!=='home'){
     const replay=element('button',row,'','重演');
     replay.setAttribute('aria-label','重演 · '+o.label);
     replay.onclick=()=>{
      close();
      const place=Object.keys(trail.names).find(k=>o.label.startsWith(trail.names[k]+' · '));
      if(place&&opt.trips!==2)trail.plan(place,o.id);else act.click();
     };
    }
   }
  }
  if(!list.length){
   const empty=element('div',entries);empty.id='wj-empty';
   empty.innerHTML='<svg aria-hidden="true" viewBox="0 -5 140 90">'+whale+'</svg>';
   element('span',empty,'',selected===dates[6]?(enabled?'今天的故事还没开始':'日记已暂停'):'这天没有留下记录');
  }
  feed.replaceChildren(entries);
 }
 function refresh(reset=false){
  if(!book?.open)return;
  ref('date').textContent=shortDate(selected)+'　星期'+week(selected);
  tab.forEach((b,i)=>{
   const d=dates[i],written=lines[d].length>0;
   b.setAttribute('aria-label',shortDate(d)+(written?' · 有记录':' · 空白'));
   b.title=shortDate(d);
   b.setAttribute('aria-pressed',String(selected===d));
   b.classList.toggle('has',written);
   b.innerHTML='<small>'+(i===6?'今天':'周'+week(d))+'</small>'+Number(d.slice(8));
  });
  ref('record').setAttribute('aria-checked',String(enabled));
  ref('store').textContent=local?'仅本机 · 近 7 天':'仅本次会话';
  ref('clear').disabled=!dates.some(d=>lines[d].length);
  const pos=feed.scrollTop;
  renderFeed();feed.scrollTop=reset?0:pos;
 }
 function ask(yes){
  ref('prompt').hidden=!yes;
  ref('bar').hidden=yes;
  if(yes)ref('cancel').focus();
 }
 function pick(index){
  if(!dates[index])return;
  selected=dates[index];ask(false);refresh(true);
 }
 function open(){
  if(!book||book.open)return;
  roll();
  hideMenu();
  if(typeof cancelHold==='function')cancelHold();
  selected=dates[6];ask(false);book.showModal();refresh(true);
 }
 function close(){if(book?.open)book.close()}
 function keys(e){
  if(road.away||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(e.code==='KeyJ'&&!/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)){
   if(!e.repeat)book.open?close():open();
   e.preventDefault();e.stopPropagation();return;
  }
  if(!book.open)return;
  if(e.key==='Escape'){
   // 让原有的静音快捷键继续接收 Esc。
   e.preventDefault();close();return;
  }
  e.stopPropagation();
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&ref('prompt').hidden){
   e.preventDefault();
   pick(dates.indexOf(selected)+(e.key==='ArrowLeft'?-1:1));
   tab[dates.indexOf(selected)].focus();
  }
 }
 function init(){
  if(book)return;
  try{enabled=localStorage.getItem(switchKey)!=='1'}catch{local=false}
  roll();
  element('style',document.head,'',css);
  book=element('dialog',document.body);book.id='whale-journal';
  book.setAttribute('aria-labelledby','wj-title');
  book.innerHTML=`<header>${heading}<h2 id="wj-title">鲸鱼日记</h2>
   <div id="wj-date" aria-live="polite"></div><button id="wj-close" aria-label="合上日记" autofocus>×</button></header>
   <nav id="wj-days" aria-label="最近七天"></nav>
   <div id="wj-feed" tabindex="0" aria-label="北京时间，最新在前"></div>
   <footer id="wj-bar"><button id="wj-record" role="switch" aria-label="记录动作">记录</button>
    <span id="wj-store"></span><button id="wj-clear">清空日记</button></footer>
   <footer id="wj-prompt" hidden><span id="wj-warn">清空七天的全部记录？</span>
    <button id="wj-cancel">取消</button><button id="wj-confirm">确认清空</button></footer>`;
  feed=ref('feed');
  tab=dates.map((_,i)=>{
   const btn=element('button',ref('days'));
   btn.onclick=()=>pick(i);return btn;
  });
  const button=document.getElementById('journal');
  if(button){button.onclick=open;button.setAttribute('aria-haspopup','dialog')}
  ref('close').onclick=close;
  ref('record').onclick=()=>{
   enabled=!enabled;
   write(switchKey,enabled?null:'1');refresh();
  };
  ref('clear').onclick=()=>ask(true);
  ref('cancel').onclick=()=>{ask(false);ref('clear').focus()};
  ref('confirm').onclick=()=>{
   for(const date of dates){lines[date]=[];write(prefix+date,null)}
   pick(6);ref('record').focus();
  };
  book.addEventListener('click',e=>{
   if(e.target!==book)return;
   const b=book.getBoundingClientRect();
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
  });
  window.addEventListener('keydown',keys,true);
  window.addEventListener('storage',e=>{
   if(!local||e.key&&!e.key.startsWith(prefix))return;
   if(e.key===switchKey||!e.key)enabled=e.newValue!=='1';
   for(const d of dates)if(!e.key||e.key===prefix+d)lines[d]=read(d);
   refresh();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&roll())refresh(true)});
 }
 return {init,log,open,close,get visible(){return !!book?.open}};
})();
