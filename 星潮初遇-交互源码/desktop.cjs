// 桌面播放器把图片和语音从自包含网页分离，未出现的场景不进入脚本堆。
// 在交互源码目录执行 node desktop.cjs。先执行 node build.cjs 更新独立网页。
const fs=require('node:fs'),path=require('node:path');
const project=path.dirname(__dirname),output=path.join(project,'星潮初遇-桌面程序','site');
fs.mkdirSync(output,{recursive:true});
const assets={};
let html=fs.readFileSync(path.join(project,'星潮初遇-互动壁纸.html'),'utf8').replace(
 /<script type="application\/octet-stream" id="art-([\w-]+)">data:([\w/]+);base64,([^<]+)<\/script>/g,(_,k,m,b)=>{
 const suffix={'image/png':'png','image/webp':'webp','image/jpeg':'jpg','audio/mp4':'m4a','audio/mpeg':'mp3'}[m];
 if(!suffix)throw Error(m);
 const dest=k+'.'+suffix,bytes=Buffer.from(b,'base64');
 const f=path.join(output,dest);
 if(!fs.existsSync(f)||!fs.readFileSync(f).equals(bytes))fs.writeFileSync(f,bytes);
 assets[k]=dest;return '';
});
if(!assets.meadow1920||!assets.say278||!assets.sea3840||html.includes('octet-stream'))throw Error('桌面资源缺失');
html=html.replace('atlas=Object.create(null),voices=',()=> 'atlas='+JSON.stringify(assets)+',voices=')
 .replace('if(!raf&&!manual&&!document.hidden)','if(!raf&&!manual&&!document.hidden&&!window.coveredByWork)')
 .replace('if(manual||document.hidden)return;', 'if(manual||document.hidden||window.coveredByWork)return;')
 .replace('</body>',()=>'<script>\n'+fs.readFileSync(path.join(__dirname,'desktop.js'),'utf8')+'\n</script></body>');
fs.writeFileSync(path.join(output,'index.html'),html);
console.log('桌面资源',Object.keys(assets).length,'份，入口',Buffer.byteLength(html),'字节');
