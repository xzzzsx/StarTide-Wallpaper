// 在不打开壁纸、不发声的情况下检查点击分区、连点表情、台词和录音。
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const voices=JSON.parse(read('voice/lines.json')),bubbleIndex=Object.create(null);
for(const [name,value] of Object.entries(voices)){
 voices[name]={line:value,asset:'hold-'+name};assert(fs.existsSync(__dirname+'/voice/'+name+'.m4a'));
}
JSON.parse(read('bubbleAudio/lines.json')).forEach((line,i)=>bubbleIndex[line]=i);
const {replies,reaction,chat,tide,road,visit}=new Function('voices','bubbleIndex',
 'const Image=class{},tide={t:0},road={x:1020,y:815,scale:1,face:1,on:true},visit={active:false},outing={active:()=>false};\n'+
 ['chatter.js','speech.js','reactions.js'].map(read).join('\n;\n')+
 '\nreturn {replies,reaction,chat,tide,road,visit}')(voices,bubbleIndex);
for(const line of Object.values(replies).flat(2))assert.notEqual(bubbleIndex[line],undefined,'缺录音 '+line);
for(const [scene,x,y,zone] of [['read',-16,174,'face'],['read',0,92,'read'],['rice',-15,91,'rice'],['tea',5,93,'tea'],['wave',0,240,'pat'],['wave',117,97,'tail'],['sleep',-94,65,'sleep'],['sleep',49,55,'blanket']]){
 road.state=scene;assert.equal(reaction.part('actor',road.x+x,road.y-y),zone);
}
road.state='letter';
for(const [x,y,part] of [[-14,136,'letter'],[-14,182,'face'],[119,118,'tail'],[-9,49,'coat']]){
 assert.equal(reaction.part('actor',road.x+x,road.y-y),part);
}
for(const part of ['face','palm','coat','tail','pat','letter']){
 const batch=new Set();
 for(let i=0;i<80;i++){
  tide.t+=.23;
  if(i%4===0)batch.clear();
  const next=reaction.choose(part);assert.notEqual(next,reaction.kind,'连点反应重复');
  batch.add(next);assert.equal(batch.size,i%4+1,part+' 同轮重复');
  const pair=reaction.line(next);assert.notEqual(pair[0],chat.history.at(-1),'相邻台词重复');
  reaction.kind=next;reaction.at=tide.t;
  chat.history.push(pair[0]);if(chat.history.length>24)chat.history.shift();
 }
}
console.log('分区、480 次连点、气泡录音检查通过。');
