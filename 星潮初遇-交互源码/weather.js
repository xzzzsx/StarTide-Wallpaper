// 以北京为示例，默认手动晴天，天气和日出日落来自 Open-Meteo。
// 动画不申请定位权限。自动模式每半小时更新，手动模式不发起新请求。
const CITY_URL='https://api.open-meteo.com/v1/forecast?latitude=39.90&longitude=116.40&current=temperature_2m,weather_code,cloud_cover,precipitation,wind_speed_10m,wind_direction_10m&daily=sunrise,sunset&timezone=Asia%2FShanghai&forecast_days=2';
const skyStore='tide-demo-beijing-1',wxList=['北京实况','晴朗','多云','薄雾','细雨','阵雨','雷雨','飘雪','大雪'];
const timeList=['跟随时间','黎明','白天','日落','蓝调','月夜'];
let station=null,received=0,problem='',updating=false,retryAfter=0,wxTicker=0,priorKey='',nowScene=null;
const local8=n=>new Date(n+28800000).toISOString();
function unpackWeather(data){
 if(!data||!Number.isFinite(data.current?.weather_code)||!data.daily?.sunrise?.length||!data.daily?.sunset?.length||!Number.isFinite(Date.parse(data.current.time+'+08:00')))return false;
 return true;
}
try{
 const entry=JSON.parse(localStorage.getItem(skyStore));
 if(entry&&unpackWeather(entry.d)&&Date.now()-entry.at<172800000){station=entry.d;received=entry.at}
}catch{}
let pendingWeather=null;
function canRefresh(){return !document.hidden&&!globalThis.coveredByWork&&!globalThis.waitForDesk}
async function updateStation(force=false){
 if(updating||opt.weather!==0||!canRefresh())return;
 const now=Date.now();if(!force&&((now-received>=0&&now-received<1800000)||now<retryAfter))return;
 updating=true;updateReadout();
 const ctrl=pendingWeather=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),9000);
 try{
  const reply=await fetch(CITY_URL,{credentials:'omit',signal:ctrl.signal,cache:'no-store',referrerPolicy:'no-referrer'});
  if(!reply.ok)throw Error('网络不可用');
  const next=await reply.json();if(!unpackWeather(next))throw Error('天气格式异常');
  if(Math.abs(Date.parse(next.current.time+'+08:00')-now)>10800000)throw Error('天气已过期');
  received=Date.now();station=next;retryAfter=0;problem='';
  try{localStorage.setItem(skyStore,JSON.stringify({at:received,d:next}))}catch{}
 }catch(e){if(pendingWeather===ctrl){problem='暂时离线';retryAfter=Date.now()+600000}}
 finally{
  clearTimeout(timeout);updating=false;priorKey='';
  const canceled=pendingWeather!==ctrl;pendingWeather=null;
  if(canRefresh()){updateReadout();if(canceled)updateStation()}
 }
}
function conditions(code){
 if(code>=95)return 6;
 if([71,73,75,77,85,86].includes(code))return [75,86].includes(code)?8:7;
 if(code>=51&&code<=82)return [63,65,67,81,82].includes(code)?5:4;
 if(code===45||code===48)return 3;
 if(code===2||code===3)return 2;
 return 1;
}
function sunHours(now){
 const date=local8(now).slice(0,10);
 const i=station?.daily?.time.indexOf(date)??-1;
 if(i>=0){
  const h=iso=>Number(iso.slice(11,13))+Number(iso.slice(14,16))/60;
  return [h(station.daily.sunrise[i]),h(station.daily.sunset[i])];
 }
 // 离线时用北京纬度、太阳赤纬、时差近似日出日落。
 const days=(Date.parse(date)-Date.UTC(Number(date.slice(0,4)),0,0))/86400000;
 const B=TAU*(days-81)/364,eq=9.87*sin(2*B)-7.53*cos(B)-1.5*sin(B);
 const lat=39.90*PI/180,decl=.4091*sin(TAU*(days-81)/365);
 const half=Math.acos((-0.01454-sin(lat)*sin(decl))/(cos(lat)*cos(decl)))*12/PI;
 const noon=12+(120-116.40)/15-eq/60;
 return [noon-half,noon+half];
}
function atmTarget(){
 const now=Date.now(),hours=((now/3600000+8)%24+24)%24;
 const [rise,set]=sunHours(now);
 const h=[hours,rise+.02,(rise+set)/2,set-.21,set+.34,23][daily.tour?.phase??opt.phase];
 const near=Math.min(h-rise,set-h);
 const day=gate((near+.13)/1.40),night=1-gate((near+1.08)/.83);
 const sunset=(1-gate((near-.16)/1.13))*gate((near+.53)/.55)*(1-night);
 const scaled=night>.5?((h-set+24)%24)/(24-(set-rise)):cap((h-rise)/(set-rise));
 const sx=night>.5?350+165*scaled:252+283*scaled;
 const sy=night>.5?373-246*sin(PI*scaled):541-402*sin(PI*scaled);
 const valid=station&&Math.abs(now-Date.parse(station.current.time+'+08:00'))<10800000;
 const live=!opt.weather&&valid,obs=live?station.current:null;
 const id=daily.tour?.weather||opt.weather||(live?conditions(obs.weather_code):1);
 const calm=live&&!daily.tour?cap((obs.wind_speed_10m||0)/28):.41;
 const wind=live&&!daily.tour?-sin((obs.wind_direction_10m||0)*PI/180)*calm:.38;
 let cloud=live&&!daily.tour?cap((obs.cloud_cover||0)/100):[0,.035,.75,.86,.82,.97,1,.64,.87][id];
 const rain=([4,5,6].includes(id)?[.36,.74,.98][id-4]:0);
 const snow=id===7?.5:id===8?1:0;
 const fog=id===3?.94:snow*.33+rain*.31;
 if(rain||snow)cloud=Math.max(cloud,.6);
 return {day,night,sunset,morning:h<(set+rise)/2?1:0,sx,sy,cloud,rain,snow,fog,storm:id===6?1:0,wind,calm,id};
}
function climate(dt=0,snap=false){
 const key=[daily.tour?.index,opt.weather,opt.phase,received,Math.floor(Date.now()/30000)].join('/');
 if(key!==priorKey||!nowScene){nowScene=atmTarget();priorKey=key}
 const alpha=snap?1:1-Math.exp(-dt*2.23);
 for(const k in nowScene)atmo[k]=atmo[k]==null?nowScene[k]:mix(atmo[k],nowScene[k],alpha);
 return atmo;
}
function updateReadout(){
 const label=$('weatherText'),data=station?.current,manualWx=opt.weather>0;
 const valid=data&&Math.abs(Date.now()-Date.parse(data.time+'+08:00'))<10800000;
 let info=manualWx?'手动天气 · '+wxList[opt.weather]:valid?
 ('北京 · '+wxList[conditions(data.weather_code)]+' '+Math.round(data.temperature_2m)+'℃ · '+(problem||Date.now()-received>=1800000?'缓存 ':'')+data.time.slice(11)):
 (updating?'正在获取北京天气':'暂时离线 · 晴天预览');
 const [a,b]=sunHours(Date.now()),hh=v=>[Math.floor(v),Math.round((v%1)*60)].map(n=>('0'+n).slice(-2)).join(':');
 label.textContent=info;
 $('daylight').textContent='日出 '+hh(a)+'　日落 '+hh(b)+'　北京时间';
 $('refresh').disabled=manualWx||updating;
}
const atmo={};
function syncWeather(){
 if(!canRefresh()){
  clearInterval(wxTicker);wxTicker=0;
  if(pendingWeather){pendingWeather.abort();pendingWeather=null}
  return;
 }
 if(!wxTicker)wxTicker=setInterval(()=>{if(canRefresh()){updateReadout();updateStation()}},60000);
 updateReadout();updateStation();
}
function startWeather(){
 syncWeather();
 document.addEventListener('visibilitychange',syncWeather);
 window.addEventListener('online',()=>{retryAfter=0;updateStation()});
 $('refresh').onclick=()=>updateStation(true);
}
