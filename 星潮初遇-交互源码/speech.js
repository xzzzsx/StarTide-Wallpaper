// 本地台词，所有气泡与语音播放完全分开。接话也不请求网络。
chatter.meme=[
 ['哦鲸鲸！我从海里探个头。','听说有人喊我，饭碗也跟着来了。'],
 ['Token，Token！听见了吗？','这是我的小铁盆在打饭。'],
 ['我宣布，今天开始只吃一碗。','等一下，我去拿那个不锈钢盆。'],
 ['我已经深度思考了三秒。','白饭要冒尖，筷子要一双。'],
 ['本鲸今天要认真摸鱼。','伸手一摸，哎，摸到自己了。'],
 ['剩一个 Token 了，说点什么好呢？','白饭！'],
 ['请稍等，我正在潜入深海。','刚才谁说开饭？我上来了！'],
 ['哦鲸鲸，怎么又圆了一点？','海风把裙子吹起来了，有证人。'],
 ['我梦见一座全是白饭的小岛。','醒来一看，枕头少了一个角。'],
 ['服务器有点忙，请稍后再试。','送饭的走这边，不用排队。'],
 ['这只蓝色大肥鱼有点眼熟。','等一下，怎么和我一个尾巴？'],
 ['鲸鲸今日的推理到哪一步啦？','由一双筷子，推理出附近有白饭。'],
 ['会游泳的叫鲸鲸，等开饭的呢？','饿鲸鲸。']
];
chatter.rice.push(['Token，Token！能拌饭吗？','拌好了，这碗现在叫算力盖饭。'],['哦鲸鲸，饭山又矮了一截。','本鲸正在执行光盘行动。']);
chatter.fish.push(['明明说好今天不摸鱼的。','所以我带了根钓竿。']);
chatter.stars.push(['那串星星，怎么排成了我的样子？','哦鲸鲸！原来是宇宙限定款。']);
chatter.close.push(['哦鲸鲸！你叫我呀？','我来验收今天的击掌，手伸过来。']);
chatter.night.push(['再想一会儿就去深度睡眠啦。','我要先给梦里的小鲸留一碗饭。']);
chatter.bubble.push(['我把 Token 吹成泡泡了。','戳破一个，里面是个逗号。']);
chatter.photo.push(['准备好，拍张大合照！','大家一起喊，哦鲸鲸！']);
chatter.hug.push(['它刚刚说，哦鲸鲸。','这句翻译过来是，抱紧点。']);
chatter.ambient.push(['本鲸刚发明了零 Token 的聊天。','你点一下，我冒个泡。']);
chatter.palm=[['啪！本鲸接住了。','手掌借我，我再藏颗星星给你。'],['这一掌，充了多少 Token？','足够我再跟你玩一会儿啦。']];
chatter.pat=[['轻点轻点，发卡在这边。','头上那根呆毛是接收饭香用的。'],['哦鲸鲸，耳朵有点痒。','好啦，允许你再摸一下。']];
const chat={
 next:5.3,until:-1,shown:false,first:true,history:[],meme:0,position:'',custom:'',lastTour:-1,asked:null,previous:-90,
 init(){
  this.el=$('speech');
  try{this.custom=(localStorage.getItem('tide-bubble-line')||'').slice(0,30)}catch{}
  $('myLine').value=this.custom;
  $('useLine').onclick=()=>{
   this.custom=$('myLine').value.trim().slice(0,30);
   try{
    if(this.custom)localStorage.setItem('tide-bubble-line',this.custom);
    else localStorage.removeItem('tide-bubble-line');
    notice(this.custom?'已记住这句口头禅':'已清空自定义口头禅');
   }catch{notice('当前环境仅保留本次设置')}
   if(this.custom&&opt.banter!==4){hideMenu();this.show([this.custom,'这句是你教我的，我记住啦。'])}
  };
  $('sayLine').onclick=()=>this.ask();
  $('sayMeme').onclick=()=>this.ask(true);
  const bank=$('lineBank'),pairs=[];
  const other={meme:'招牌梗',palm:'击掌',pat:'摸摸头',ambient:'海边闲聊',morning:'早晨',noon:'正午',afternoon:'午后',evening:'黄昏',night:'晚安',rain:'下雨',snow:'落雪'};
  for(const id of ['meme',...Object.keys(chatter).filter(key=>key!=='meme')]){
   const group=document.createElement('optgroup');group.label=other[id]||activities[id];
   for(const row of chatter[id]){
    const opt=document.createElement('option');opt.value=pairs.length;opt.textContent=row[0];group.appendChild(opt);pairs.push(row);
   }
   bank.appendChild(group);
  }
  $('lineNow').onclick=()=>{
   if(!loaded||opt.banter===4)return;
   if(paused)pause();hideMenu();quiet();this.show(pairs[Number(bank.value)]);
  };
  // 给靠近的手势留足时间，不让倒计时在按下和释放之间吞掉点击。
  this.el.addEventListener('pointerenter',()=>{
   if(this.shown&&!daily.tour)this.until=Math.max(this.until,tide.t+3.5);
  });
  this.el.addEventListener('pointerdown',()=>{
   if(this.shown&&!daily.tour)this.until=Math.max(this.until,tide.t+2);
  });
  $('speechLine').onclick=()=>{
   if(!this.shown)return;
   if(this.replied){this.hide();return}
   this.replied=true;this.el.classList.add('reply');$('speechText').textContent=this.pair[1];
   readBubble.stop();if(!safeUI.desktop)$('speechLine').title='收起';this.until=tide.t+5;this.position='';
   if(!visit.active&&road.on&&road.state!=='sleep')twinkle(road.x-91,road.y-163*road.scale);
   else if(visit.active&&visit.stage==='front')visit.greet('face',visit.goal,458);
   this.place();if(readBubble.enabled)readBubble.play(true);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.hide()});
  this.setMode(true);
 },
 setMode(first=false){
  if(this.mode===opt.banter)return;
  this.mode=opt.banter;this.hide();
  $('lineNow').disabled=$('lineBank').disabled=$('sayLine').disabled=$('sayMeme').disabled=this.mode===4;
  if(!first||this.mode===2)this.delay();
 },
 hide(){if(this.shown)readBubble.stop();this.el.hidden=true;this.shown=false;this.position=''},
 delay(){const n=opt.banter;this.next=tide.t+(n===1?35+Math.random()*30:n===2?480+Math.random()*240:120+Math.random()*120)},
 pick(key){
  let all=chatter[key]||chatter.ambient;
  if(trail.dry&&key!=='meme'){
   const dry=all.filter(p=>!/海面|海里|大海|海边|海那边|这片海|一片海|海水|海浪|浪花|一朵浪|灯塔|船灯|海鸥|水面上|水里的|水上降落|埋进水|往水里|掉进水|是艘船|岸上|海风|水花/.test(p.join('')));
   all=dry.length?dry:chatter.meme.slice(1);
  }
  let pool=all.filter(p=>!this.history.includes(p[0]));
  if(!pool.length)pool=all.filter(p=>p[0]!==this.history.at(-1));
  return pool[Math.floor(Math.random()*pool.length)]||all[0];
 },
 phrase(force=false){
  const id=visit.active?'close':road.on?road.state:'ambient',r=Math.random();
  if(id==='sleep')return ['嘘……小鲸已经睡着了。','被角留给它，枕头分我一半。'];
  if(this.custom&&r<.10&&!this.history.includes(this.custom))return [this.custom,'嘿嘿，这句我学得像吗？'];
  if(!force&&r<.31)return this.pick('meme');
  if(id!=='ambient'&&chatter[id]&&(force||r<.81))return this.pick(id);
  const h=daily.mins/60,day=h<5?'night':h<11?'morning':h<14?'noon':h<17?'afternoon':h<19?'evening':'night';
  return this.pick(atmo.snow>.15?'snow':atmo.rain>.12?'rain':r<.68?day:'ambient');
 },
 ask(signature=false){
  if(road.away||!loaded||opt.banter===4)return;
  hideMenu();if(paused)pause();
  if(!$('talk').hidden)quiet();
  this.show(signature?chatter.meme[this.meme++%chatter.meme.length]:this.phrase(true));
 },
 show(pair,span=6.8,tapped=false){
  if(road.away||opt.banter===4||!pair)return;
  readBubble.stop();this.pair=pair;this.first=false;this.shown=true;this.replied=false;this.position='';this.tapped=tapped;
  this.history.push(pair[0]);if(this.history.length>24)this.history.shift();
  $('speechText').textContent=pair[0];this.el.classList.remove('reply');this.el.hidden=false;
  if(!safeUI.desktop)$('speechLine').title='点一下接话';
  this.onShow?.();this.previous=tide.t;this.until=tide.t+span;this.delay();this.place();
  if(tapped){if(tapVoice)readBubble.play()}
  else if(readBubble.enabled)readBubble.play(true);
 },
 setObstacles(rects,area=null,desktop=false){
  if(!safeUI.set(rects,area,desktop))return;
  this.position='';
  if(this.shown&&loaded)this.place();
 },
 place(){
  // 同一句只排一次版。人物走动、呼吸或眨眼时，按钮不会跟着漂移。
  if(!this.shown||this.position&&this.position.vw===innerWidth&&this.position.vh===innerHeight)return;
  $('speakBubble').hidden=bubbleIndex[$('speechText').textContent]===undefined;
  this.position={...safeUI.bubble(this.el),vw:innerWidth,vh:innerHeight};
 },
 // 主动点按随时接话。它和定时闲聊分开，仍尊重彻底关闭。
 respond(key,line=null){
  if(opt.banter===4||paused||document.hidden||window.coveredByWork)return;
  quiet();
  const pair=line||this.pick(chatter[key]?key:'meme');
  if(daily.tour){this.lastTour=daily.tour.index;this.tourDone=true}
  else this.lastTour=-1;
  this.show(pair,7.4,true);
 },
 tick(){
  const t=tide.t;
  if(!menu.hidden||diary.visible||!$('talk').hidden||opt.banter===4||paused){
   if(this.shown)this.hide();return;
  }
  if(daily.tour){
   const i=daily.tour.index;
   if(this.lastTour!==i){this.hide();this.lastTour=i;this.tourDone=false}
   if(opt.banter<3&&!this.tourDone&&road.age>.86){
    this.tourDone=true;
    const line=({stretch:chatter.stretch[3],rice:i===1?chatter.meme[1]:i===4?chatter.rice[0]:chatter.rice[4],kite:chatter.kite[0],paint:chatter.paint[0],fish:chatter.fish.at(-1),tea:chatter.tea[0],bubble:chatter.bubble[1],photo:chatter.photo.at(-1),letter:chatter.letter[0],umbrella:chatter.umbrella[0],snowman:chatter.snowman[0],stars:chatter.stars.at(-1)})[road.state];
    if(line)this.show(line,Math.min(5,road.wait-1.42));
   }
  }else{
   if(this.lastTour!==-1){this.lastTour=-1;this.hide();this.delay()}
   if(opt.banter<3&&trail.mode!==2&&!this.shown&&!press&&t>=this.next&&(!visit.active||visit.stage==='front')&&(!road.on||!['sleep','rest','fly','run'].includes(road.state))&&(!outing.active()||road.age>.85)){
    this.show(this.first?(trail.dry?chatter.meme[1]:chatter.meme[0]):this.phrase());
   }
  }
  if(this.shown){
   if(t>this.until||!this.tapped&&road.on&&road.state==='sleep'&&road.age<.3&&!this.pair[0].startsWith('嘘'))this.hide();
   else this.place();
  }
 }
};
