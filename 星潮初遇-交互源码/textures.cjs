// 准备两套离线贴图。仅在重新制作时需要 Playwright。
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.TIDE_PW||'playwright');
(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome',args:['--allow-file-access-from-files']});
 try{
  const p=await b.newPage();
  const root=path.resolve(__dirname,'..');
  await p.goto(pathToFileURL(__dirname+'/page.html').href);
  await p.addScriptTag({path:__dirname+'/layers.js'});
  const cache=path.join(__dirname,'cache');fs.mkdirSync(cache,{recursive:true});
  const items=await p.evaluate(async url=>{
   const a=new Image();a.src=url;await a.decode();
   const layers=makeLayers(a,6688);
   const data={};
   for(const w of [1920,3840]){
    const c=document.createElement('canvas');c.width=w;c.height=w*9/16;
    const z=c.getContext('2d',{alpha:false,willReadFrequently:true});z.imageSmoothingQuality='high';z.drawImage(layers.bg,0,1,6688,3762,0,0,w,w*9/16);
    data['sea'+w]=c.toDataURL('image/webp',.982);
   }
   data['whale']=layers.whale.toDataURL('image/png');
   data['land']=layers.land.toDataURL('image/png');
   const c=document.createElement('canvas');c.width=640;c.height=480;
   c.getContext('2d').drawImage(a,904*4,144*4,640,480,0,0,640,480);
   data['eyes']=c.toDataURL('image/png');
   return data;
  },pathToFileURL(path.join(root,'星潮初遇-超分母版.png')).href);
  for(const key in items){
   console.log(key,items[key].length);
   fs.writeFileSync(path.join(cache,key+'.txt'),items[key],'ascii');
  }
 }finally{await b.close()}
})();
