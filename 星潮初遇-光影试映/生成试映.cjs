// 试映与正式版共用渲染代码、动作和贴图。仅在试映里设置固定场次、无网络的天气和对比键。
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const file=read('../星潮初遇-互动壁纸.html').replace(/\r\n/g,'\n');
const head=file.indexOf('<script type="application/octet-stream"');
const tail=file.lastIndexOf('<script>');
if(head<1||tail<head)throw Error('壁纸入口无法识别');
const preset='const trialStore={getItem(){return null},setItem(){},removeItem(){}};\n';
const core=file.slice(tail+8,file.lastIndexOf('</script>')).replaceAll('localStorage','trialStore')
 .replace('settings(false);\nlet box','Object.assign(opt,{phase:2,weather:1,banter:4,quality:2,routine:1,mode:1});settings(false);\nlet box')
 .replace('async function updateStation(force=false){','async function updateStation(force=false){return;')
 .replace('init().catch(err=>','init().then(trialInit).catch(err=>');
if(!core.includes('quality:2,routine:1'))throw Error('未设置试映选项');
const art=file.slice(head,tail).replace(/<script type="application\/octet-stream" id="art-(say\d+|hold-[^"]+)">[^<]+<\/script>/g,'');
const page=file.slice(0,head).replace(/<title>.+?<\/title>/,'<title>星潮初遇 · 光影试映</title>');
const script=preset+core+'\n;\n'+read('试映.js');
new Function(script);
const html=page+read('试映栏.html')+art+'<script>\n'+script+'\n</script></body></html>';
fs.writeFileSync(path.join(__dirname,'星潮初遇-光影对比.html'),html);
console.log('光影试映已打包',Math.round(Buffer.byteLength(html)/1048576*10)/10+' MiB');
