// Original Frostpass veteran sculpt. Continuous lofts, painted coat and asymmetric history.
// Vertex layout: position / normal / colour / rigid skin group / material.
export function createWolfSculpt(lod=0){
 const data=[],detail=lod===0,N=detail?20:10,S=detail?3:1;
 const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mix=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t),clamp=x=>Math.max(0,Math.min(1,x));
 const C={snow:rgb('#e2e8dd'),ivory:rgb('#e4e1d0'),silver:rgb('#afc4c8'),blue:rgb('#354e62'),dark:rgb('#293e50'),nose:rgb('#18242e'),lip:rgb('#302c32'),leather:rgb('#51443b'),edge:rgb('#9b8770'),metal:rgb('#8e9f9e'),gold:rgb('#a49b77'),ice:rgb('#91d0dd'),eye:rgb('#76e8eb'),tooth:rgb('#ece5cc'),scar:rgb('#8f9291')};
 const unit=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d);},sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function vertex(p,n,c,b,m){data.push(...p,...unit(n),...c,b,m);}
 function tri(a,b,c,color,bone=0,mat=0){const n=unit(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])vertex(p,n,color,bone,mat);}
 function quad(a,b,c,d,color,bone=0,mat=0){tri(a,b,c,color,bone,mat);tri(a,c,d,color,bone,mat);}
 // Smooth Catmull-Rom profiles. Both colour and normals vary per vertex, not per face.
 function sample(path,t){const i=Math.min(path.length-2,Math.floor(t)),f=t-i,p=path[Math.max(0,i-1)],a=path[i],b=path[i+1],q=path[Math.min(path.length-1,i+2)];return a.map((v,k)=>.5*((2*v)+(-p[k]+b[k])*f+(2*p[k]-5*v+4*b[k]-q[k])*f*f+(-p[k]+3*v-3*b[k]+q[k])*f*f*f));}
 function loft(path,axis,bone,color,mat=-1,sides=N,steps=S){
  const segments=(path.length-1)*steps;
  const point=(u,a)=>{const p=sample(path,Math.max(0,Math.min(path.length-1,u)));return axis==='x'?[p[0],p[1]+Math.cos(a)*Math.max(.01,p[3]),p[2]+Math.sin(a)*Math.max(.01,p[4])]:[p[0]+Math.cos(a)*Math.max(.01,p[3]),p[1]+Math.sin(a)*Math.max(.01,p[4]),p[2]];};
  const emit=(u,a)=>{const p=point(u,a),du=sub(point(Math.min(path.length-1,u+.002),a),point(Math.max(0,u-.002),a)),da=sub(point(u,a+.002),point(u,a-.002));let n=unit(cross(da,du));if(axis==='z')n=unit(cross(du,da));const row=sample(path,u),radial=axis==='x'?[0,p[1]-row[1],p[2]-row[2]]:[p[0]-row[0],p[1]-row[1],0];if(n.reduce((sum,x,i)=>sum+x*radial[i],0)<0)n=n.map(x=>-x);const c=typeof color==='function'?color(p,a):color,b=typeof bone==='function'?bone(p):bone;vertex(p,n,c,b,mat);};
  for(let j=0;j<segments;j++)for(let i=0;i<sides;i++){const u=j*(path.length-1)/segments,v=(j+1)*(path.length-1)/segments,a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;emit(u,a);emit(v,a);emit(v,b);emit(u,a);emit(v,b);emit(u,b);}
 }
 function ellipsoid(b,x,y,z,rx,ry,rz,c,mat=0,ns=detail?14:8,nr=detail?9:4){
  const p=(a,t)=>[x+rx*Math.cos(t),y+ry*Math.sin(t)*Math.cos(a),z+rz*Math.sin(t)*Math.sin(a)];
  const emit=(a,t)=>{const q=p(a,t),n=[(q[0]-x)/(rx*rx),(q[1]-y)/(ry*ry),(q[2]-z)/(rz*rz)];vertex(q,n,c,b,mat);};
  for(let j=0;j<nr;j++)for(let i=0;i<ns;i++){const a=i*2*Math.PI/ns,A=(i+1)*2*Math.PI/ns,t=j*Math.PI/nr,T=(j+1)*Math.PI/nr;emit(a,t);emit(a,T);emit(A,T);emit(a,t);emit(A,T);emit(A,t);}
 }
 function tuft(b,base,tip,w,c){
  const d=unit(sub(tip,base)),side=unit(cross(d,[0,0,1])),out=unit([-.12,base[1]*.08,.48]);
  const point=(t,k)=>{const taper=Math.pow(1-t,.65),curl=Math.sin(t*Math.PI)*.45;return base.map((v,i)=>v+(tip[i]-v)*t+side[i]*k*w*taper+out[i]*curl);};
  const emit=(t,k)=>{const p=point(t,k),n=unit(out.map((v,i)=>v+side[i]*k*.35)),shade=.87+.13*t;vertex(p,n,c.map(v=>v*shade),b,-1);};
  const steps=detail?4:2;for(let j=0;j<steps;j++)for(let k=0;k<2;k++){const a=j/steps,A=(j+1)/steps,q=-.5+k*.5,Q=q+.5;emit(a,q);emit(A,q);emit(A,Q);emit(a,q);emit(A,Q);emit(a,Q);}
 }
 function tube(points,r,c,b=0,mat=0,sides=detail?8:5){for(let j=1;j<points.length;j++){const a=points[j-1],B=points[j],d=unit(sub(B,a)),u=unit(cross(d,Math.abs(d[2])>.9?[0,1,0]:[0,0,1])),v=unit(cross(d,u));for(let i=0;i<sides;i++){const A=i*2*Math.PI/sides,D=(i+1)*2*Math.PI/sides,p=(q,t)=>q.map((n,k)=>n+r*(u[k]*Math.cos(t)+v[k]*Math.sin(t)));quad(p(a,A),p(B,A),p(B,D),p(a,D),c,b,mat);}}}
 function ring(center,radius,thickness,b,c,mat=2){const points=[];for(let i=0;i<= (detail?20:10);i++){const a=.25+i*(2*Math.PI-.5)/(detail?20:10);points.push([center[0]+Math.cos(a)*radius,center[1],center[2]+Math.sin(a)*radius]);}tube(points,thickness,c,b,mat,detail?6:4);}
 const coat=(p,a)=>{const back=clamp((Math.sin(a)-.05)*1.5)*clamp((24-p[0])/15),fleck=0;let c=mix(C.snow,C.blue,back*.82);if(p[0]>28){const mask=clamp((Math.abs(p[1])-3)/5)*clamp((p[2]-43)/6);c=mix(c,C.blue,mask*.72);}return c.map(x=>clamp(x+fleck));};
 // One continuous surface from rump to nose: no intersecting torso/head spheres.
 const bodyProfile=[[-40,0,29,.2,.2],[-35,0,30,6,8],[-28,0,31,10.5,12],[-17,0,32,10,11],[-6,0,32,9.2,10.5],[4,0,33,11.6,16],[14,0,36,13.2,18],[22,0,42,10.5,14],[26,0,46,9.5,12],[31,0,49,11.3,11],[36,0,49,10.1,9],[41,0,45.5,6.7,6],[49,0,43,5.4,4.2],[59,0,42.5,4.2,3.3],[64,0,42.5,.1,.1]];
 loft(bodyProfile,'x',p=>p[0]>20?1:0,coat);
 function facePoint(x,z,side,offset=.15){let lo=0,hi=bodyProfile.length-1;for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(sample(bodyProfile,mid)[0]<x)lo=mid;else hi=mid;}const p=sample(bodyProfile,(lo+hi)/2),v=Math.max(0,1-((z-p[2])/p[4])**2);return [x,side*(p[3]*Math.sqrt(v)+offset),z];}
 function eyePatch(side,x,z,rx,rz,color,mat,offset){const n=detail?20:10,rings=detail?4:2;const point=(r,a)=>{const X=x+Math.cos(a)*rx*r,Z=z+Math.sin(a)*rz*r-(X-x)*.23;return facePoint(X,Z,side,offset);};for(let r=0;r<rings;r++)for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;quad(point(r/rings,a),point((r+1)/rings,a),point((r+1)/rings,b),point(r/rings,b),color,1,mat);}}

 // Muzzle, nose leather, nostrils and hinged jaw with dark gum line.
 loft([[34,0,39,1,.5],[40,0,38.7,6.2,3.1],[51,0,37.8,4.6,2.6],[60,0,38.5,3.5,1.8],[62,0,39,.1,.1]],'x',2,C.ivory,-1,detail?16:8);
 loft([[36,0,40,.2,.3],[43,0,40,5.4,.65],[54,0,40,4.8,.6],[61,0,40,3.5,.4]],'x',1,C.lip,0,detail?16:8,1);
 ellipsoid(1,62,0,43,3.4,4.4,2.9,C.nose,5);
 for(const s of [-1,1]){
  if(detail){ellipsoid(1,63.5,s*2.7,44,1.2,.65,.6,C.dark);tube([[62.4,s*3.7,44.4],[63.2,s*2.7,45],[64,s*1.8,44.7]],.2,C.silver,1);}
  // Conforming almond eyes follow the skull surface, rather than protruding eyeballs.
  eyePatch(s,38.2,51.2,3.0,1.55,C.dark,0,.30);
  eyePatch(s,38.5,51.1,2.35,1.02,C.eye,4,.50);
  if(detail){eyePatch(s,38.8,51.05,.28,.78,C.nose,0,.65);eyePatch(s,38.1,51.55,.20,.18,C.snow,4,.72);}
  tube([facePoint(35.6,53.4,s,.15),facePoint(38,52.7,s,.18),facePoint(40.7,51.6,s,.15)],.65,C.blue,1,-1);
  // Sculpted ears; the near ear has a clearly missing wedge, not a painted triangle.
  const b=s>0?10:9,outline=s>0?[[23,5,54],[30,5,55],[31,8,65],[28.5,9,69],[27.5,8.5,65],[26,10,70],[23,11,67],[21,10,56]]:[[23,5,54],[30,5,55],[31,8,60],[25,10.5,69],[21,11,60],[21,10,56]],center=[25.6,s*7.4,59];
  for(let i=0;i<outline.length;i++){const a=outline[i].map((v,k)=>k===1?v*s:v),B=outline[(i+1)%outline.length].map((v,k)=>k===1?v*s:v);tri(a,B,center,C.silver,b,-1);const c=a.map((v,k)=>v+(k===0?2.3:0)),d=B.map((v,k)=>v+(k===0?2.3:0));tri(c,[center[0]+2.5,center[1],center[2]],d,C.snow,b,-1);quad(a,c,d,B,C.silver,b,-1);const inset=p=>p.map((v,k)=>center[k]+(v-center[k])*.68+(k===0?2.7:0));tri(inset(a),[center[0]+2.8,center[1],center[2]],inset(B),rgb('#71848a'),b,-1);}
  // Curved ivory canines, smaller incisors and a lower gum. Upper and lower bones stay separate.
  for(const x of [44,56])loft([[x,s*5,41,1.65,1.45],[x+.3,s*5.5,38,1.4,1.15],[x+1.4,s*5.4,32.8,.15,.15]],'z',1,C.tooth,0,detail?8:5,detail?2:1);
  for(const x of [46,49,52])loft([[x,s*3.7,39, .65,.6],[x+.3,s*3.6,40.6,.1,.1]],'z',2,C.tooth,0,6,1);
  // Exposed dark gums and a tucked lip communicate a sustained snarl.
  tube([[40,s*5.5,40],[45,s*5.7,42],[51,s*5.1,42],[59,s*3.8,40]],.85,rgb('#4c333b'),1,0,detail?8:5);
  for(let r=0;r<3;r++)loft([[18-r*3,s*(11-r*.4),47-r*5,3,3],[12-r*3,s*(14-r*.4),46-r*5,3.5,4],[4-r*3,s*(17-r*.4),43-r*5,.1,.1]],'x',0,mix(C.silver,C.blue,.6),-1,6,1);
  // Layered cheek fur and a flowing ruff; broad locks remain readable in game.
  for(let i=0;i<(detail?7:3);i++){const x=29-i*.9,z=46-i*1.5;tuft(1,[x,s*(9.5+i*.15),z],[x-9-i*.3,s*(13+i*.2),z-5],detail?3.6:5,C.snow);}
  for(let row=0;row<(detail?3:2);row++)for(let i=0;i<(detail?7:3);i++){const a=-.8+i*(detail?.32:.85),x=17-row*4.4+Math.sin(i*2.5)*.8,y=s*(Math.cos(a)*(13-row*.5)),z=37+Math.sin(a)*16;tuft(0,[x,y,z],[x-4.8-(i%3)*.6,s*(Math.abs(y)+.6),z-2.5],detail?2.4:3.5,mix(C.silver,C.blue,.08+row*.13));}
 }
 // Small coat locks hug the back rather than floating above it.
 for(let i=0;i<(detail?18:5);i++){const x=-28+i*(detail?1.9:8),z=42.3+Math.max(0,x+3)*.55;for(const s of [-1,1])tuft(0,[x,s*6,z-2.1],[x-4,s*8,z-3.4],detail?2.1:3,mix(C.silver,C.blue,.55));}
 // Continuous tapering legs with hocks, sculpted toes and separate dark nails.
 for(let i=0;i<4;i++){const f=i<2,x=f?15:-25,y=i%2?9:-9,b=i+3;
  const path=f?[[x,y,35,4.8,4.8],[x-1,y,26,4.2,4.1],[x-2,y,18,2.6,2.6],[x-1,y,10,2.2,2.4],[x+1,y,4,3,3]]:[[x,y,33,6.5,5.6],[x+3,y,24,6,4.5],[x+7,y,18,3.1,3],[x+1,y,12,2.5,2.6],[x+4,y,4,2.7,2.7]];
  loft(path,'z',b,(p)=>mix(C.dark,C.silver,clamp((p[2]-11)/20)),-1,detail?12:8,detail?3:1);
  ellipsoid(b,x+(f?3:6),y,3.5,6,4.2,3,C.dark,-1,detail?14:8,detail?6:3);
  if(detail)for(let toe=-1;toe<=1;toe++){ellipsoid(b,x+(f?6:9),y+toe*2.3,3.3,2.5,1.4,2.1,C.dark,-1,8,5);tube([[x+(f?7:10),y+toe*2.3,3.4],[x+(f?10:13),y+toe*2.3,2.5]],.45,C.metal,b,0,5);}
  
 }
 // Frost-whitened healed scar on the near brow; raised old edges and bare central seam.
 tube([[33,8.6,55.5],[35,9.2,54],[37,9.4,52.5],[38,9.3,49]],detail?.28:.45,C.scar,1,0,detail?7:4);
 if(detail)for(let i=0;i<4;i++)tube([[32+i*1.25,7+i*.35,54-i*1.7],[33.3+i*1.2,7.3+i*.35,53.8-i*1.7]],.2,C.ivory,1,0,5);
 // Worn collar: warm leather, pale cut edges, rivets and a repaired stitch line.
 const collar=(radius,zoff=0)=>{const p=[];for(let i=0;i<=N;i++){const a=i*2*Math.PI/N;p.push([21+zoff,Math.cos(a)*radius,41+Math.sin(a)*16.5]);}return p;};
 const a=collar(13.1,-1.8),b=collar(13.1,1.8);for(let i=1;i<a.length;i++)quad(a[i-1],a[i],b[i],b[i-1],C.leather,1);
 tube(a,.32,C.edge,1,0,detail?5:3);tube(b,.32,C.edge,1,0,detail?5:3);
 if(detail)for(let i=0;i<14;i++){const t=i*2*Math.PI/14;ellipsoid(1,21,Math.cos(t)*13.4,41+Math.sin(t)*16.8,.7,.7,.7,C.metal,2,6,4);}
 // Split ward-ring and a chipped team token: the only remains of the old pass watch.
 ring([22,13.1,31],2.4,.6,1,C.gold);
 const token=[[17,14,27],[21,14,29],[25,14,26],[24,14,21],[21,14,19],[18,14,22]];for(let i=1;i<token.length-1;i++)tri(token[0],token[i],token[i+1],C.metal,1,2);
 for(let i=1;i<token.length;i++)tube([token[i-1],token[i]],.25,C.gold,1,2,4);
 quad([20,14.5,22],[22,14.5,22],[22,14.5,26],[20,14.5,26],[1,1,1],1,1);tri([19,14.5,25],[21,14.5,28],[23,14.5,25],[1,1,1],1,1);
 if(detail){tube([[23,14.6,24],[21,14.6,23],[22,14.6,21]],.15,C.dark,1);for(let k=0;k<5;k++)tube([[20,12.5,34+k],[22,12.7,34.6+k]],.18,C.ivory,1);}
 // Softly curved brush tail, plus layered tufts at its silhouette.
 loft([[-33,0,33,4,5],[-40,0,30,6,7],[-49,0,24,7,8],[-58,0,19,6,7],[-67,0,19,3.5,4],[-74,0,22,.1,.1]],'x',7,(p,a)=>mix(C.snow,C.blue,clamp((p[0]+69)/25)*clamp(Math.sin(a))*.6),-1,detail?16:8,detail?3:1);
 for(let i=0;i<(detail?10:3);i++){const x=-40-i*(detail?2.5:10),z=30-Math.min(11,(-x-40)*.6),r=x>-56?6:Math.max(2,6-( -x-56)*.35);for(const side of [-1,1])tuft(7,[x,side*r,z],[x-5,side*(r+.6),z-1.5],detail?2.7:4,C.silver);}
 // Small ice accretions cling to the ruff, not giant armour spikes.
 if(detail)for(const s of [-1,1])for(let i=0;i<4;i++){const x=12+i*2,y=s*(12+i*.5),z=42-i;tri([x,y-1,z],[x+2,y+1,z],[x-3,y,z+5],C.ice,0,3);tri([x+2,y+1,z],[x,y+2,z],[x-3,y,z+5],C.snow,0,3);}
 // Contact shadow, shared and instanced with the model.
 for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;tri([-5,0,.5],[-5+Math.cos(a)*43,Math.sin(a)*15,.5],[-5+Math.cos(b)*43,Math.sin(b)*15,.5],C.dark,8);}
 return {vertices:new Float32Array(data),stride:11,triangles:data.length/33};
}
