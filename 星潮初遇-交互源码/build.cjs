// 双分辨率离线打包，母版只在制备贴图时读取一次。
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const atlas={reactions:'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'reactions.png')).toString('base64')};
for(const key of ['sea1920','sea3840','open1920','open3840','eyes','land','whale','poses','near','high','coasts','front']) atlas[key]=read('cache/'+key+'.txt').trim();
for(const key of ["meadow","grove","kitchen","sunroom","bedroom","lane","snow","post","summit"])for(const w of [256,1920,3840]){
 const tile=read('cache/'+key+w+'.txt').trim();
 if(!tile.startsWith('data:image/webp;base64,'))throw Error('地点贴图不完整 '+key);
 atlas[key+w]=tile;
}
const cells=JSON.parse(read('cache/frames.json'));
for(const key of Object.keys(cells))atlas[key]=read('cache/'+key+'.txt').trim();
const spoken=JSON.parse(read('bubbleAudio/lines.json'));
const bubbleIndex=Object.create(null);
spoken.forEach((line,i)=>{
 const bytes=fs.readFileSync(path.join(__dirname,'bubbleAudio/'+String(i).padStart(3,'0')+'.m4a'));
 if(bytes.length<1000)throw Error('台词录音不完整 '+line);
 bubbleIndex[line]=i;atlas['say'+i]='data:audio/mp4;base64,'+bytes.toString('base64');
});
const scriptLines=new Function(read('chatter.js')+'\n'+read('speech.js')+';return chatter;')();
for(const line of Object.values(scriptLines).flat(2)){
 if(!(line in bubbleIndex))throw Error('没有匹配的录音 '+line);
}
const voices={};
for(const [key,line] of Object.entries(JSON.parse(read('voice/lines.json')))){
 const audio=fs.readFileSync(path.join(__dirname,'voice/'+key+'.m4a'));
 if(audio.length<1000)throw Error('长按录音不完整 '+key);
 const asset='hold-'+key;
 atlas[asset]='data:audio/mp4;base64,'+audio.toString('base64');
 voices[key]={line,asset};
}
const credit='/*\n星潮初遇 · 角色原作 上善无形，女仆造型 ZipZipPipe，CC BY-NC-SA 4.0\n现用配音采用 MiniMax 俏皮萌妹，F 版离线修音。原版台词及配音来源 https://github.com/bauerelizabeth07139/dsh-pet-dafeiyu\n'+read('voice/LICENSE.txt')+'\n*/\n';
// 分开保存图片与代码，避免浏览器将整份贴图当作含中文的脚本解析和编译。
const embedded=Object.entries(atlas).map(([name,uri])=>'<script type="application/octet-stream" id="art-'+name+'">'+uri+'</script>').join('\n');
const code=credit+'const bubbleIndex='+JSON.stringify(bubbleIndex)+',cells='+JSON.stringify(cells)+',atlas=Object.create(null),voices='+JSON.stringify(voices)+';\n'+
 'for(const el of document.querySelectorAll(\'script[id^="art-"]\')){const name=el.id.slice(4); Object.defineProperty(atlas,name,{get(){return el.textContent}});el.remove()}\n'+
 ['eyes','nearEyes','layers','engine','light','trail','breeze','placesFX','lens','motion','precipitation','weather','pier','harbor','diary','raft','daily','pastimes','outing','roam','visit','voice','chatter','bubbleSpace','speech','readBubble','reactions','main'].map(k=>read(k+'.js')).join('\n;\n');
new Function(code);
const html=read('page.html').replace('@@CODE@@',()=>code).replace('<!--@ART-->',()=>embedded);
fs.writeFileSync(path.join(__dirname,'../星潮初遇-互动壁纸.html'),html);
