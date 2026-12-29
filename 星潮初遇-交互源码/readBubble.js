// 喇叭只播放眼前这一句。自动朗读只在本次会话明确开启后才有效。
const readBubble={
 player:null,enabled:false,
 init(){
  $('speakBubble').onclick=()=>this.play();
  $('readAuto').onclick=()=>this.toggle(!this.enabled);
  this.toggle(false);
  window.addEventListener('blur',()=>this.toggle(false));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.toggle(false)});
 },
 toggle(on){
  this.stop();this.enabled=on;
  $('readAuto').textContent=on?'已开自动朗读 · 点此关闭':'自动朗读已关 · 本次开启';
  $('readAuto').setAttribute('aria-pressed',String(on));
 },
 light(on){
  const el=$('speakBubble');el.classList.toggle('playing',on);
  const label=on?'停止朗读':'有声播放这一句';
  if(!safeUI.desktop)el.title=label;
  el.setAttribute('aria-label',label);
 },
 stop(){
  if(this.player){this.player.pause();this.player.removeAttribute('src');this.player=null}
  this.light(false);
 },
 play(auto=false){
  if(this.player){this.stop();if(!auto)return}
  if(!chat.shown||document.hidden||paused||auto&&(!this.enabled||daily.tour||road.on&&road.state==='sleep'))return;
  if(!$('talk').hidden||nowAudio)quiet();
  const line=$('speechText').textContent;
  chat.until=Math.max(chat.until,tide.t+8);
  const id=bubbleIndex[line];
  if(id===undefined){if(!auto)notice('这句仅显示文字');return}
  const a=this.player=new Audio(atlas[typeof id==='string'?id:'say'+id]);
  a.volume=Number($('level').value)/100;this.light(true);
  a.onended=()=>{if(this.player===a)this.stop()};
  a.onerror=()=>{if(this.player===a){this.stop();notice('当前播放器不支持这段语音')}};
  a.play().catch(e=>{
   if(this.player!==a)return;
   this.stop();
   if(e.name==='NotSupportedError')notice('请用 Edge 或 Chrome 播放');
   else{this.toggle(false);if(!auto)notice('当前播放器阻止了播放')}
  });
 }
};
