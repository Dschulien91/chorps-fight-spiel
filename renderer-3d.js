import {drawCommanderMarkers} from './commander-ui.js';
import {WolfBatch3D} from './wolf-renderer.js';
import {Renderer} from './renderer.js';
import {WORLD,ROAD_ROUTES,cellAt} from './engine.js';
import {DATA} from './data.js';
import {unitVisualRadius} from './unit-art.js';
import {isFlying} from './flight.js';
import {drawUnitStates} from './combat-visuals.js';
import {Mesh3D,unitMesh3D,buildingMesh3D,castleMesh3D} from './models-3d.js';

export const ISO3D={ground:.72,height:.70};
export function project3D(point,camera,fit,width,height){const s=fit*camera.zoom;return {x:(point.x-camera.x)*s+width/2,y:((point.y-camera.y)*ISO3D.ground-(point.z||0)*ISO3D.height)*s+height/2};}
export function unproject3D(x,y,camera,fit,width,height){const s=fit*camera.zoom;return {x:(x-width/2)/s+camera.x,y:(y-height/2)/(s*ISO3D.ground)+camera.y};}
export class Renderer3D extends Renderer {
 constructor(canvas){
  super(canvas);this.is3D=true;this.cache3D=new Map();this.motion3D=new Map();this.pickables=[];
  this.surface=document.createElement('canvas');this.surface.className='battlefield-3d';this.surface.setAttribute('aria-hidden','true');canvas.before(this.surface);
  const gl=this.surface.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});
  if(!gl){this.surface.remove();throw new Error('3D wird von diesem Browser nicht unterstützt.');}this.gl=gl;
  try{this.initGL();this.wolves3D=new WolfBatch3D(gl);this.wolfDeaths=[];}catch(e){this.surface.remove();throw e;}
  this.surface.addEventListener('webglcontextlost',e=>{e.preventDefault();this.onUnavailable?.();});this.resize();
 }
 initGL(){const gl=this.gl;
  const compile=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;};
  const vs=compile(gl.VERTEX_SHADER,`attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;attribute float aFog;uniform float uWorldWidth;uniform vec2 uCenter;uniform vec2 uScale;varying vec3 vColor;varying vec2 vUV;varying float vFog;
  void main(){vec3 p=aPosition;gl_Position=vec4((p.x-uCenter.x)*uScale.x, -((p.y-uCenter.y)*.72-p.z*.70)*uScale.y,-(p.y*.70+p.z*.72)/10000.,1.);float light=.48+.52*max(0.,dot(normalize(aNormal),normalize(vec3(-.45,-.6,1.))));vColor=aColor*light;vUV=p.xy/vec2(uWorldWidth,2200.);vFog=aFog;}`);
  const fs=compile(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 vColor;varying vec2 vUV;varying float vFog;uniform sampler2D uFog;void main(){float fog=texture2D(uFog,clamp(vUV,0.,1.)).a*vFog;vec3 color=mix(vColor,vec3(.36,.41,.44),fog*.86);gl_FragColor=vec4(color,1.);}`);
  this.program=gl.createProgram();gl.attachShader(this.program,vs);gl.attachShader(this.program,fs);gl.linkProgram(this.program);if(!gl.getProgramParameter(this.program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(this.program));gl.deleteShader(vs);gl.deleteShader(fs);
  this.staticBuffer=gl.createBuffer();this.dynamicBuffer=gl.createBuffer();this.fogTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.fogTexture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  this.attributes=['aPosition','aNormal','aColor','aFog'].map(n=>gl.getAttribLocation(this.program,n));this.uniforms=Object.fromEntries(['uWorldWidth','uCenter','uScale','uFog'].map(n=>[n,gl.getUniformLocation(this.program,n)]));
 }
 resize(){super.resize();this.fit=Math.min(this.width/this.worldWidth,this.height/(WORLD.height*.72+350))*.94;if(this.surface){this.surface.width=this.canvas.width;this.surface.height=this.canvas.height;}}
 setActive(active){this.surface.hidden=!active;}
 screenToWorld(x,y){return unproject3D(x,y,this.camera,this.fit,this.width,this.height);}
 project(p){return project3D(p,this.camera,this.fit,this.width,this.height);}
 pan(dx,dy){const s=this.fit*this.camera.zoom;this.camera.x-=dx/s;this.camera.y-=dy/(s*.72);this.clamp();}
 clamp(){this.camera.x=Math.max(250,Math.min(this.worldWidth-250,this.camera.x));this.camera.y=Math.max(250,Math.min(WORLD.height-250,this.camera.y));}
 base(){this.camera={x:1050,y:WORLD.height/2,zoom:3.1};this.clamp();}
 mesh(key,make){if(!this.cache3D.has(key))this.cache3D.set(key,make());return this.cache3D.get(key);}
 append(out,mesh,x=0,y=0,z=0,scale=1,yaw=0,fog=1){const a=mesh.vertices,c=Math.cos(yaw),s=Math.sin(yaw);for(let i=0;i<a.length;i+=10){out.push(x+(a[i]*c-a[i+1]*s)*scale,y+(a[i]*s+a[i+1]*c)*scale,z+a[i+2]*scale,a[i+3]*c-a[i+4]*s,a[i+3]*s+a[i+4]*c,a[i+5],a[i+6],a[i+7],a[i+8],fog);}}
 terrain3D(game){
  const m=new Mesh3D(),snowTeams=[0,1].map(t=>game.players.some(p=>p.team===t&&p.race==='Frostmark'));
  m.quad([0,0,0],[this.worldWidth,0,0],[this.worldWidth,WORLD.height,0],[0,WORLD.height,0],'#526b50');
  for(let t=0;t<2;t++)if(snowTeams[t]){const x=t?this.worldWidth-WORLD.base:0;m.quad([x,0,1],[x+WORLD.base,0,1],[x+WORLD.base,WORLD.height,1],[x,WORLD.height,1],'#b9d0d2');}
  // Segmented road ribbons use the exact simulation route and width.
  for(const route of Object.values(game.routes)){
   const offsets=route.map((p,i)=>{const a=route[Math.max(0,i-1)],b=route[Math.min(route.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;return {x:-dy/len,y:dx/len};});
   for(const [r,z,col] of [[WORLD.roadWidth/2,2,'#788b88'],[WORLD.roadWidth/2-12,3,'#a7a28b']])for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],u=offsets[i-1],v=offsets[i];m.quad([a.x-u.x*r,a.y-u.y*r,z],[b.x-v.x*r,b.y-v.y*r,z],[b.x+v.x*r,b.y+v.y*r,z],[a.x+u.x*r,a.y+u.y*r,z],col);}
  }
  // Frozen river and bridges, kept below road level.
  m.quad([3540,0,1.5],[3650,0,1.5],[3650,2200,1.5],[3540,2200,1.5],'#6dabb6');
  for(const y of [WORLD.north,WORLD.south])for(const x of [3510,3690])m.box(x,y,4,12,WORLD.roadWidth+20,20,'#859796');
  let seed=7919;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<260;i++){const x=rand()*this.worldWidth,y=rand()*WORLD.height;if(Math.abs(y-WORLD.north)<WORLD.roadWidth/2+65||Math.abs(y-WORLD.south)<WORLD.roadWidth/2+65)continue;
   // No decorative blockers in either construction area.
   if(x<WORLD.base||x>this.worldWidth-WORLD.base)continue;
   const h=45+rand()*65;m.box(x,y,0,8,8,h*.4,'#58604a');m.cone(x,y,h*.2,25,h*.65,'#2e5147',5);m.cone(x,y,h*.55,18,h*.5,'#638071',5);
  }
  for(const t of [0,1])if(snowTeams[t]){
   const start=t?this.worldWidth-WORLD.base:0;
   for(let i=0;i<230;i++){const x=start+rand()*WORLD.base,y=rand()*WORLD.height;if(Math.abs(y-WORLD.north)<180||Math.abs(y-WORLD.south)<180)continue;const r=3+rand()*13;m.tri([x-r,y,1.1],[x+r,y-3,1.1],[x,y+9,1.1],i%2?'#c4d5d6':'#b0c7cb');}
   for(let i=0;i<18;i++){const x=start+70+i*95;for(const y of [55,2145]){m.box(x,y,1,9,9,25,'#677c88');m.cone(x,y,18,29,65,'#7096a3',6);m.cone(x,y,45,23,51,'#d8e8e8',6);}}
  }
  for(const t of [0,1]){const x=t?this.worldWidth-WORLD.base:WORLD.base;for(let y=100;y<2200;y+=150)m.gem(x,y,12,7,7,14,snowTeams[t]?'#80b5ca':'#b8c297');}
  return m;
 }
 upload(buffer,vertices,usage){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices instanceof Float32Array?vertices:new Float32Array(vertices),usage);}
 renderBuffer(buffer,count){const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);let offset=0;for(let i=0;i<4;i++){gl.enableVertexAttribArray(this.attributes[i]);gl.vertexAttribPointer(this.attributes[i],i===3?1:3,gl.FLOAT,false,40,offset*4);offset+=i===3?1:3;}gl.drawArrays(gl.TRIANGLES,0,count);}
 visibleOnScreen(x,y,z=0,pad=200){const p=this.project({x,y,z});return p.x>-pad&&p.x<this.width+pad&&p.y>-pad&&p.y<this.height+pad;}
 pick(x,y){return this.pickables.filter(p=>Math.abs(x-p.x)<p.w&&y>p.y-p.h&&y<p.y+10).sort((a,b)=>Math.hypot(a.x-x,(a.y-a.h*.4)-y)-Math.hypot(b.x-x,(b.y-b.h*.4)-y))[0]?.entity||null;}
 draw(game,ui={}){
  if(!game||this.gl.isContextLost())return;if(this.lastGame!==game){this.lastGame=game;this.motion3D.clear();this.wolfDeaths=[];this.lastFog=undefined;}this.wolves3D.begin();const gl=this.gl,c=this.ctx,s=this.fit*this.camera.zoom,view=game.view(0);
  const terrainKey=(game.options.map||'classic')+game.players.map(p=>p.race).join('|');if(terrainKey!==this.terrainKey){this.terrainKey=terrainKey;const mesh=this.terrain3D(game);this.staticCount=mesh.vertices.length/10;this.upload(this.staticBuffer,mesh.vertices,gl.STATIC_DRAW);}
  if(this.lastFog===undefined||Math.abs(game.time-this.lastFog)>.12){this.updateFog(view);gl.bindTexture(gl.TEXTURE_2D,this.fogTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,this.fog);this.lastFog=game.time;}
  gl.viewport(0,0,this.surface.width,this.surface.height);gl.clearColor(.12,.20,.23,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(this.program);gl.uniform1f(this.uniforms.uWorldWidth,this.worldWidth);gl.uniform2f(this.uniforms.uCenter,this.camera.x,this.camera.y);gl.uniform2f(this.uniforms.uScale,2*s/this.width,2*s/this.height);gl.uniform1i(this.uniforms.uFog,0);this.renderBuffer(this.staticBuffer,this.staticCount);
  const out=[],labels=[];this.pickables=[];const shadow=this.mesh('shadow',()=>new Mesh3D().cone(0,0,0,1,.2,'#354f50',10,1));
  const addStructure=(b,memory=false)=>{if(!this.visibleOnScreen(b.x,b.y,100))return;const color=game.players[b.owner]?.color||'#b9c0be',key='b|'+b.def.id+'|'+color,mesh=this.mesh(key,()=>buildingMesh3D(b.def,color)),scale=1+(b.def.fromName?.length?0.08:0);this.append(out,shadow,b.x,b.y,4,51);this.append(out,mesh,b.x,b.y,5,scale,Math.PI,1);if(!memory){const p=this.project(b);this.pickables.push({...p,w:Math.max(16,60*s),h:Math.max(24,125*s),entity:b});labels.push({b,z:115,selected:b.id===ui.selection?.id});}};
  for(const b of game.buildingMemory[0].values())if(b.type!=='castle'&&!view.visible(b))addStructure(b,true);
  for(const b of game.buildings)if(view.visible(b))addStructure(b);
  for(const b of game.castles){const frost=game.players.some(p=>p.team===b.team&&p.race==='Frostmark'),color=b.team?'#d38277':'#6de4c5';this.append(out,this.mesh('castle|'+b.team+'|'+frost,()=>castleMesh3D(frost,color)),b.x,b.y,5,1,Math.PI,0);const p=this.project(b);this.pickables.push({...p,w:Math.max(25,210*s),h:Math.max(30,370*.7*s),entity:b});labels.push({b,z:385,selected:b.id===ui.selection?.id});}
  for(const p of game.players)if(p.worker&&view.visible(p.worker)){const w=this.project(p.worker);this.pickables.push({...w,w:Math.max(9,18*s),h:Math.max(9,18*s),entity:p.worker});}
  const alive=new Set();
  for(const u of game.units){alive.add(u.id);if(!view.visible(u)||!this.visibleOnScreen(u.x,u.y,100))continue;const color=game.players[u.owner].color,scale=Math.max(.55,unitVisualRadius(u.def)/22),fly=isFlying(u.def)&&!u.grounded;
   const prior=this.motion3D.get(u.id),dx=prior?u.x-prior.x:0,dy=prior?u.y-prior.y:0,moving=Math.hypot(dx,dy)>.01,yaw=moving?Math.atan2(dy,dx):(prior?.yaw??(u.team?Math.PI:0));this.motion3D.set(u.id,{x:u.x,y:u.y,yaw,unit:u,scale,color});
   const z=(fly?90:5)+(moving||fly?Math.sin(game.time*(fly?5:9)+u.id)*3*scale:0),mesh=this.mesh('u|'+u.def.name+'|'+color,()=>unitMesh3D(u.def,color));if(u.def.name==='Rime Wolf'){
    const attack=game.time-(u.visualAttackAt??-100),walking=game.time-(u.visualMoveAt??-100)<.12&&!u.visualInReach,face=u.visualInReach?u.visualTargetYaw:attack<.5?u.visualAttackYaw:(u.visualMoveYaw??yaw),dt=Math.max(0,Math.min(.1,game.time-(prior?.time??game.time))),walk=(prior?.walk??0)+((walking?1:0)-(prior?.walk??0))*Math.min(1,dt*12),phase=(prior?.phase??u.id*1.73)+dt*(2+walk*8);
    Object.assign(this.motion3D.get(u.id),{yaw:face,time:game.time,phase,walk});
    this.wolves3D.add({x:u.x,y:u.y,scale,yaw:face,phase,walk,windup:u.visualInReach&&u.cooldown<.18?1-u.cooldown/.18:0,attack:attack<.6?attack:-1,hurt:game.time-(u.visualHurtAt??-100),color:[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255)},130*scale*s);
   }else{this.append(out,shadow,u.x,u.y,4,20*scale);this.append(out,mesh,u.x,u.y,z,scale,yaw);}
   const p=this.project({x:u.x,y:u.y,z}),h=(/Wolf|Grizzly|Tuskataur|Drake/.test(u.def.name)?50:85)*scale*.7*s;this.pickables.push({...p,w:Math.max(12,(u.def.name==='Rime Wolf'?60:30)*scale*s),h:Math.max(18,u.def.name==='Rime Wolf'?75*scale*s:h),entity:u});labels.push({b:u,z:z+85*scale,selected:u.id===ui.selection?.id});
  }
  for(const [id,old] of this.motion3D)if(!alive.has(id)){if(old.unit.def.name==='Rime Wolf'&&old.unit.hp<=0)this.wolfDeaths.push({...old,time:old.unit.visualDeathAt??game.time});this.motion3D.delete(id);}
  this.wolfDeaths=this.wolfDeaths.filter(d=>game.time-d.time<2.5);
  for(const d of this.wolfDeaths)if(view.visible(d.unit)&&this.visibleOnScreen(d.x,d.y))this.wolves3D.add({x:d.x,y:d.y,scale:d.scale,yaw:d.yaw,phase:0,death:game.time-d.time,color:[1,3,5].map(i=>parseInt(d.color.slice(i,i+2),16)/255)},130*d.scale*s);
  for(const z of [...(game.zones||[]),...(game.snow||[])])if(view.visible(z))this.append(out,new Mesh3D().ring(z.x,z.y,6,z.radius||100,7,z.owner!==undefined?'#c7eff3':'#b5d690'));
  if(ui.selection){const b=ui.selection;this.append(out,new Mesh3D().ring(b.x,b.y,7,b.type==='castle'?245:b.type==='building'?57:b.type==='worker'?22:unitVisualRadius(b.def)*1.25,4,'#ffdf85'),0,0,0,1,0,0);}
  if(ui.placement&&this.pointer){const p=this.pointer,valid=cellAt(p.x,p.y,0,game.routes)&&!game.buildings.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<85);this.append(out,new Mesh3D().ring(p.x,p.y,8,55,6,valid?'#91efc4':'#ed796d'),0,0,0,1,0,0);this.append(out,this.mesh('preview|'+ui.placement.id,()=>buildingMesh3D(ui.placement,'#b2e7dd')),p.x,p.y,5,.85,Math.PI);}
  this.upload(this.dynamicBuffer,out,gl.DYNAMIC_DRAW);this.renderBuffer(this.dynamicBuffer,out.length/10);
  this.wolves3D.draw({worldWidth:this.worldWidth,camera:this.camera,fit:this.fit,width:this.width,height:this.height,time:game.time});
  c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.width,this.height);
  for(const projectile of game.projectiles||[])if(view.visible(projectile)){const p=this.project({...projectile,z:projectile.kind==='wave'?12:45});c.fillStyle=projectile.kind==='wave'?'#93e3eb':'#f6ce82';c.beginPath();c.arc(p.x,p.y,Math.max(3,(projectile.kind==='wave'?22:8)*s),0,Math.PI*2);c.fill();}
  for(const b of game.buildings.filter(b=>b.tether&&b.team===0&&view.visible(b))){const t=game.buildings.find(v=>v.id===b.tether&&v.hp>0);if(t){const a=this.project({...b,z:45}),z=this.project({...t,z:45});c.strokeStyle='#92e5e799';c.lineWidth=2;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(z.x,z.y);c.stroke();}}
  for(const trap of game.trappedClones||[])if(trap.team===0&&view.visible(trap)){const p=this.project({...trap,z:10});c.fillStyle='#e7cf90';c.font='16px sans-serif';c.fillText('◆',p.x,p.y);}
  for(const {b,z,selected} of labels){if(b.type!=='castle'&&!selected&&b.hp>=b.maxHP)continue;const p=this.project({x:b.x,y:b.y,z}),w=b.type==='castle'?110:selected?58:34;c.fillStyle='#10262b';c.fillRect(p.x-w/2,p.y,w,5);c.fillStyle=b.team?'#e18b7d':'#8ce4c4';c.fillRect(p.x-w/2,p.y,w*Math.max(0,b.hp/b.maxHP),5);if(b.type==='castle'){c.font='10px Segoe UI';c.textAlign='center';c.fillStyle='#ecf4e9';c.fillText(Math.ceil(Math.max(0,b.hp))+' / '+b.maxHP+' HP',p.x,p.y-6);}}
  c.save();c.translate(this.width/2,this.height/2);c.scale(s,s*.72);c.translate(-this.camera.x,-this.camera.y);
  for(const e of game.effects)if(e.type!=='unit-fall'&&view.visible(e)&&(e.tx===undefined||view.visible({x:e.tx,y:e.ty,...e.end})))this.drawEffect(c,e,ISO3D.height/ISO3D.ground);
  for(const u of game.units)if(view.visible(u)&&this.visibleOnScreen(u.x,u.y)){c.save();c.translate(u.x,u.y-(isFlying(u.def)?110:35));drawUnitStates(c,u,game.time);c.restore();}c.restore();drawCommanderMarkers(c,game,p=>this.project(p),s);if(ui.selection?.flag){const f=this.project(ui.selection.flag);c.fillStyle='#ffe09a';c.font='22px sans-serif';c.fillText('⚑',f.x,f.y);}if(ui.placement)this.miniRect=null;else this.drawMinimap(c,game,view);
 }
}
