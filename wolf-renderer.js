import {createRimeWolfMesh,wolfLOD} from './wolf-model.js';
const WOLF_VERTEX=`
attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;attribute vec2 aRig;
attribute vec4 iPosition;attribute vec4 iMotion;attribute vec4 iState;attribute vec4 iColor;
uniform float uWorldWidth;uniform vec2 uCenter;uniform vec2 uScale;uniform float uTime;
varying vec3 vColor;varying vec2 vUV;varying float vFade;varying float vOpacity;varying vec3 vNormal;varying vec3 vLocal;varying float vMaterial;
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
void main(){
 vec3 p=aPosition,n=aNormal;float bone=aRig.x,phase=iMotion.y,walk=iMotion.z;
 float windup=iState.z;float age=iMotion.w,attack=step(0.,age)*(1.-smoothstep(.13,.48,age));
 float dead=step(0.,iState.x),fall=smoothstep(0.,.65,max(0.,iState.x));
 phase*=1.-dead;walk*=1.-dead;
 float hurt=step(0.,iState.y)*(1.-smoothstep(0.,.22,iState.y));
 float breathe=sin(phase*.36)*.55*(1.-walk);float stride=sin(phase);
 if(bone<7.5||bone>8.5){
  if(bone>2.5&&bone<6.5){
   float front=1.-step(4.5,bone),side=mod(bone,2.)*2.-1.;
   vec3 pivot=vec3(mix(-25.,15.,front),side*9.,29.);
   float cycle=phase+(bone==3.||bone==6.?0.:3.141593);
   float angle=sin(cycle)*.7*walk+fall*(front>.5?.55:-.45);
   // Bend distal hock on the lift portion, keeping stance feet low.
   {vec3 hock=vec3(pivot.x+(1.-front)*5.,pivot.y,16.);float bend=(max(0.,cos(cycle))*.75*walk+fall*.45)*(1.-smoothstep(11.,21.,p.z));p=hock+ry(p-hock,-bend);n=ry(n,-bend);}
   p=pivot+ry(p-pivot,angle);n=ry(n,angle);p.z+=max(0.,cos(cycle))*3.*walk;
  }
  if(bone>6.5&&bone<7.5){float wag=sin(phase*.5)*(.13+walk*.1);p=vec3(-32.,0.,34.)+rz(p-vec3(-32.,0.,34.),wag);n=rz(n,wag);}
  if(bone>8.5){float twitch=pow(max(0.,sin(phase*.17)),16.)*.15*(bone<9.5?1.:-1.);p=vec3(28.,0.,53.)+rx(p-vec3(28.,0.,53.),twitch);n=rx(n,twitch);}
  if(bone<2.5||bone>8.5){
   if(bone>1.5&&bone<2.5){float jaw=.14+.55*windup;p=vec3(35.,0.,36.)+ry(p-vec3(35.,0.,36.),jaw);n=ry(n,jaw);}
   float weight=bone>8.5?1.:smoothstep(16.,28.,aPosition.x),nod=(-.18*attack+.13*windup+sin(phase*.5)*.025*(1.-walk))*weight;vec3 pivot=vec3(21.,0.,42.);p=pivot+ry(p-pivot,nod);n=ry(n,nod);p.x+=attack*5.*weight;float glance=sin(phase*.22)*.035*(1.-walk)*(1.-attack)*weight;p=pivot+rz(p-pivot,glance);n=rz(n,glance);
  }
  p.z+=breathe*(bone>2.5&&bone<6.5?smoothstep(4.,25.,aPosition.z):1.)+abs(stride)*1.5*walk;p.x+=attack*7.-hurt*3.-windup*3.;p.z-=windup*2.;
  p=vec3(0.,0.,12.)+rx(p-vec3(0.,0.,12.),fall*1.45);n=rx(n,fall*1.45);p.z-=fall*11.;
 }
 vec3 world=rz(p*iPosition.w,iMotion.x)+iPosition.xyz;n=rz(n,iMotion.x);
 gl_Position=vec4((world.x-uCenter.x)*uScale.x,-((world.y-uCenter.y)*.72-world.z*.70)*uScale.y,-(world.y*.70+world.z*.72)/10000.,1.);
 vec3 col=mix(aColor,iColor.rgb,step(.5,aRig.y)*(1.-step(1.5,aRig.y)));
 vColor=col;vNormal=normalize(n);vLocal=aPosition;vMaterial=aRig.y;
 vOpacity=bone>7.5&&bone<8.5?.30*(1.-clamp(length((aPosition.xy-vec2(-5.,0.))/vec2(43.,15.)),0.,1.)):1.;vUV=world.xy/vec2(uWorldWidth,2200.);vFade=1.-smoothstep(1.8,2.5,max(0.,iState.x));
}`;
const WOLF_FRAGMENT=`precision mediump float;uniform sampler2D uFog;uniform float uFogEnabled;varying vec3 vColor;varying vec2 vUV;varying float vFade;varying float vOpacity;varying vec3 vNormal;varying vec3 vLocal;varying float vMaterial;
float grainHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float coatNoise(vec2 p){vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(grainHash(cell),grainHash(cell+vec2(1.,0.)),f.x),mix(grainHash(cell+vec2(0.,1.)),grainHash(cell+vec2(1.,1.)),f.x),f.y);}
void main(){
 float noise=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);if(noise>vFade)discard;
 vec3 n=normalize(vNormal),light=normalize(vec3(.35,.55,1.)),eye=normalize(vec3(0.,.70,.72));
 float diffuse=max(0.,dot(n,light)),fill=max(0.,dot(n,normalize(vec3(-.6,-.5,.35))));
 vec3 col=vColor*(vec3(.29,.34,.40)+vec3(.73,.70,.64)*diffuse+vec3(.10,.16,.23)*fill);
 float rim=pow(1.-max(0.,dot(n,eye)),3.)*max(0.,n.z)*.14;
 col+=vec3(.55,.81,.91)*rim;
 if(vMaterial<-.5){
  // Fine directional variation follows the coat, stays subtle at RTS distance.
  float fur=coatNoise(vec2(vLocal.x*.45,vLocal.y*4.+vLocal.z*5.));
  col*=.96+.06*fur;
 }else if(vMaterial>1.5){
  float spec=pow(max(0.,dot(n,normalize(light+eye))),vMaterial<2.5?36.:72.);
  col+=spec*(vMaterial<2.5?.23:.36)*vec3(.7,.88,1.);
  if(vMaterial>3.5&&vMaterial<4.5)col=mix(col,vColor,.68);
 }
 if(vOpacity<.5)col=vColor;
 float f=texture2D(uFog,clamp(vUV,0.,1.)).a*uFogEnabled;
 gl_FragColor=vec4(mix(col,vec3(.36,.41,.44),f*.86),vOpacity);
}`;
export class WolfBatch3D{
 constructor(gl){this.gl=gl;this.ext=gl.getExtension('ANGLE_instanced_arrays');
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const vs=shader(gl.VERTEX_SHADER,WOLF_VERTEX),fs=shader(gl.FRAGMENT_SHADER,WOLF_FRAGMENT);this.program=gl.createProgram();gl.attachShader(this.program,vs);gl.attachShader(this.program,fs);gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(this.program));gl.deleteShader(vs);gl.deleteShader(fs);
  this.attributes=['aPosition','aNormal','aColor','aRig','iPosition','iMotion','iState','iColor'].map(k=>gl.getAttribLocation(this.program,k));
  this.uniforms=Object.fromEntries(['uWorldWidth','uCenter','uScale','uTime','uFog','uFogEnabled'].map(k=>[k,gl.getUniformLocation(this.program,k)]));
  this.groups=[0,1,2].map(lod=>{const m=createRimeWolfMesh(lod),buffer=gl.createBuffer(),instances=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);return {buffer,instances,vertices:m.vertices.length/11,triangles:m.triangles,data:new Float32Array(2048*16),count:0,capacity:0};});
  this.stats={};
 }
 begin(){for(const g of this.groups)g.count=0;}
 add(w,projectedLength){const requested=wolfLOD(projectedLength),level=requested===0&&this.groups[0].count>=48?1:requested,g=this.groups[level];if(g.count*16>=g.data.length){const a=new Float32Array(g.data.length*2);a.set(g.data);g.data=a;}const i=g.count++*16;
  g.data.set([w.x,w.y,w.z??5,w.scale??1,w.yaw??0,w.phase??0,w.walk??0,w.attack??-1,w.death??-1,w.hurt??-1,w.windup??0,0,...(w.color||[.35,.8,.86]),1],i);
 }
 draw({camera,fit,width,height,time,fog=true,worldWidth=7200}){const gl=this.gl,ext=this.ext,a=this.attributes,s=fit*camera.zoom;gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(this.program);gl.uniform1f(this.uniforms.uWorldWidth,worldWidth);gl.uniform2f(this.uniforms.uCenter,camera.x,camera.y);gl.uniform2f(this.uniforms.uScale,2*s/width,2*s/height);gl.uniform1f(this.uniforms.uTime,time);gl.uniform1i(this.uniforms.uFog,0);gl.uniform1f(this.uniforms.uFogEnabled,fog?1:0);let calls=0,triangles=0,count=0,bytes=0;
  for(const g of this.groups){if(!g.count)continue;gl.bindBuffer(gl.ARRAY_BUFFER,g.buffer);for(let k=0;k<4;k++){gl.enableVertexAttribArray(a[k]);gl.vertexAttribPointer(a[k],k===3?2:3,gl.FLOAT,false,44,k*12);if(ext)ext.vertexAttribDivisorANGLE(a[k],0);}
   gl.bindBuffer(gl.ARRAY_BUFFER,g.instances);if(g.capacity<g.data.byteLength){gl.bufferData(gl.ARRAY_BUFFER,g.data.byteLength,gl.DYNAMIC_DRAW);g.capacity=g.data.byteLength;}gl.bufferSubData(gl.ARRAY_BUFFER,0,g.data.subarray(0,g.count*16));bytes+=g.count*64;
   if(ext){for(let k=4;k<8;k++){gl.enableVertexAttribArray(a[k]);gl.vertexAttribPointer(a[k],4,gl.FLOAT,false,64,(k-4)*16);ext.vertexAttribDivisorANGLE(a[k],1);}ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,g.vertices,g.count);calls++;}
   else{for(let k=4;k<8;k++)gl.disableVertexAttribArray(a[k]);for(let j=0;j<g.count;j++){for(let k=4;k<8;k++)gl.vertexAttrib4fv(a[k],g.data.subarray(j*16+(k-4)*4,j*16+(k-3)*4));gl.drawArrays(gl.TRIANGLES,0,g.vertices);calls++;}}
   count+=g.count;triangles+=g.triangles*g.count;
  }
  for(let k=0;k<8;k++){if(ext)ext.vertexAttribDivisorANGLE(a[k],0);gl.disableVertexAttribArray(a[k]);}
  gl.disable(gl.BLEND);this.stats={count,triangles,drawCalls:calls,uploadBytes:bytes,instanced:!!ext,lodCounts:this.groups.map(g=>g.count)};return this.stats;
 }
 dispose(){const gl=this.gl;for(const g of this.groups){gl.deleteBuffer(g.buffer);gl.deleteBuffer(g.instances);}gl.deleteProgram(this.program);}
}
