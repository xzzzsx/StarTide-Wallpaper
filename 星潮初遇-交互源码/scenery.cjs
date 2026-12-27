// 运行 node scenery.cjs <存放 bg-地名-x4.png 的目录>，制备独立的双分辨率背景和地点缩略图。
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.TIDE_PW||'playwright');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']});
 try{
  const p=await b.newPage(),cache=path.join(__dirname,'cache');
  await p.goto(pathToFileURL(path.join(__dirname,'page.html')).href);
  for(const key of ["meadow","grove","kitchen","sunroom","bedroom","lane","snow","post","summit"]){
   const f=path.join(process.argv[2],'bg-'+key+'-x4.png');
   const tiles=await p.evaluate(async url=>{
    const img=new Image();img.src=url;await img.decode();
    const result={},c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false,willReadFrequently:true});
    for(const w of [3840,1920,256]){
     const h=w*9/16;c.width=w;c.height=h;
     g.imageSmoothingQuality='high';
     const sh=img.height,sw=img.width,l=Math.min(sw,sh*16/9),v=l*9/16;
     g.drawImage(img,(sw-l)/2,(sh-v)/2,l,v,0,0,w,h);
     result[w]=c.toDataURL('image/webp',w===3840?.935:w===1920?.914:.81);
    }
    return result;
   },pathToFileURL(f).href);
   console.log(key);
   for(const [w,data] of Object.entries(tiles)){
    if(data.length<1000||!data.startsWith('data:image/webp'))throw new Error(key+w);
    fs.writeFileSync(path.join(cache,key+w+'.txt'),data,'ascii');console.log(w,data.length)
   }
  }
 }finally{await b.close()}
})()