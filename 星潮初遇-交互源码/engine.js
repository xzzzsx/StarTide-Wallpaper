// 分节骨架：以胸腹为枢轴，尾柄、尾鳍和胸鳍各有独立旋转轴和相位。
const fishVertex=`#version 300 es
precision highp float;
in vec2 pos;
out vec2 tc;
uniform vec4 bounds;
uniform vec4 pivot;
uniform vec4 flex;
mat2 spin(float a){float s=sin(a), c=cos(a);return mat2(c,s,-s,c);}
vec2 bone(vec2 v,vec2 center,float angle,float w){return mix(v,center+spin(angle)*(v-center),w);}
void main(){
 tc=pos;
 vec2 o=pos*vec2(220.,190.);
 vec2 v=o;
 float flipper=(1.-smoothstep(21.,27.,abs(.69*(o.x-99.)+.72*(o.y-146.))))*smoothstep(128.,154.,o.y)*(1.-smoothstep(94.,121.,o.x));
 v=bone(v,vec2(120.,127.),flex.z,flipper);
 float flukes=(1.-smoothstep(51.,81.,o.y))*(1.-smoothstep(85.,121.,o.x));
 v=bone(v,vec2(42.,65.),flex.y,flukes);
 float peduncle=(1.-smoothstep(46.,98.,o.x))* (1.-smoothstep(92.,148.,o.y));
 v=bone(v,vec2(71.,110.),flex.x,peduncle);
 float height=sin(flex.w)*(v.x-133.);
 v.x=133.+cos(flex.w)*(v.x-133.);
 v=spin(pivot.z)*(v-vec2(142.,112.));
 float f=1.-height/750.;
 v=v*pivot.w*f+pivot.xy;
 vec2 screen=(v/vec2(1672.,941.)-bounds.xy)/bounds.zw;
 gl_Position=vec4((screen*vec2(2.,-2.)+vec2(-1.,1.))/f,0.,1./f);
}`;
const fishPixel=`#version 300 es
precision highp float;
in vec2 tc;
uniform sampler2D whale;
uniform float light;
out vec4 color;
void main(){
 vec4 c=texture(whale,tc,-.60);
 float rim=smoothstep(.32,.85,tc.y);
 color=vec4(c.rgb+vec3(.19,.23,.27)*light*c.a*rim,c.a);
}`;
function renderer(canvas,layers){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'low-power'});
 if(!gl) return flat(canvas,layers);
 function program(v,f){
  const p=gl.createProgram();
  for(const [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(p,s);gl.deleteShader(s);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  const loc={}; for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
   const key=gl.getActiveUniform(p,i).name.replace('[0]','');loc[key]=gl.getUniformLocation(p,key);
  }
  return {p,...loc};
 }
 function texture(unit,sampler,src,mip=true){
  gl.activeTexture(gl.TEXTURE0+unit);
  const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  if(mip)gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(sampler,unit);
 }
 const ocean=program(seaVertex,seaFragment);
 texture(0,ocean.backdrop,layers.bg,false);texture(1,ocean.land,layers.land,false);
 const fish=program(fishVertex,fishPixel);texture(2,fish.whale,layers.whale);
 const N=40, verts=[], idx=[];
 for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){
  verts.push(x/N,y/N);
  if(x<N&&y<N){let j=y*(N+1)+x;idx.push(j,j+1,j+N+1,j+1,j+N+1,j+N+2)}
 }
 const rig=gl.createVertexArray();gl.bindVertexArray(rig);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(fish.p,'pos');gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(a);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const r=new Float32Array(32);
 function render({box,scale,t,flow,rings,f}){
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.useProgram(ocean.p);
  gl.uniform4f(ocean.bounds,box[0]-trail.offset/1672,box[1],box[2],box[3]);gl.uniform1f(ocean.t,t);gl.uniform1f(ocean.wind,flow);
  const a=atmo;
  gl.uniform1f(ocean.roam,trail.openSea?1:0);gl.uniform4fv(ocean.place,trail.shade());
  gl.uniform4f(ocean.phase,a.day,a.night,a.sunset,a.morning);
  gl.uniform4f(ocean.weather,a.cloud,a.fog,a.rain,a.snow);
  const lightning=a.storm*.085*Math.pow(Math.max(0,Math.cos(t*.56)),270);
  gl.uniform4f(ocean.orbit,a.sx,a.sy,lightning,0);
  const n=Math.min(rings.length,8);gl.uniform1i(ocean.count,n);
  for(let i=0;i<n;i++){const o=rings[i];r.set([o.x,o.y,tide.t-o.start,o.radius],i*4)}
  gl.uniform4fv(ocean.rings,r);gl.drawArrays(gl.TRIANGLES,0,3);
  if(!f||f.s<=0)return;
  gl.enable(gl.BLEND);gl.bindVertexArray(rig);gl.useProgram(fish.p);
  gl.uniform4fv(fish.bounds,box);gl.uniform4f(fish.pivot,f.x,f.y,f.a,f.s);
  gl.uniform4fv(fish.flex,f.joints);gl.uniform1f(fish.light,f.light);
  gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
 }
 render.background=image=>{
  gl.activeTexture(gl.TEXTURE0);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
 };
 return render;
}
function flat(canvas,layers){
 const g=canvas.getContext('2d',{alpha:false});
 return ({box,scale,f})=>{
  g.setTransform(scale,0,0,scale,-box[0]*1672*scale,-box[1]*941*scale);
  g.drawImage(trail.background(),trail.offset,0,1672,941);
  if(trail.dry){
   const [,night,sunset,cloud]=trail.shade();
   for(const [hue,a] of [['#627ba8',cloud*.2],['#ff925d',sunset*.22],['#102659',night*.65]]){
    if(a>.01){g.globalAlpha=a;g.fillStyle=hue;g.fillRect(0,0,1672,941)}
   }
   g.globalAlpha=1;
  }
  if(!f||f.s<=0)return;
  g.translate(f.x,f.y);g.rotate(f.a);g.scale(f.s,f.s);g.drawImage(layers.whale,-142,-112,220,190);
 }
}
