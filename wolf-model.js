import {shapeWarWolf} from './wolf-shape.js';
import {createWolfSculpt} from './wolf-sculpt.js';
import {Mesh3D} from './models-3d.js';
// Original RTS wolf. A shared vertex-painted mesh; no texture fetches or per-unit mesh copies.
// Bone IDs: body, neck/head, jaw, four legs, tail, ground shadow, two ears.
export function createRimeWolfMesh(lod=0){return shapeWarWolf(lod<2?createWolfSculpt(lod):createLegacyWolfMesh(lod));}
function createLegacyWolfMesh(lod=0){
 const v=[],sides=[12,8,6][lod],rings=[7,5,3][lod];
 const P={white:'#edf2ed',light:'#c8d7dc',mid:'#829dad',dark:'#334d62',paw:'#253b50',nose:'#182b3c',ice:'#73cfe6',eye:'#b9ffff',gum:'#283547',tooth:'#fff5db'};
 function part(bone,make,team=false){const m=new Mesh3D();make(m);for(let i=0;i<m.vertices.length;i+=10){v.push(...m.vertices.slice(i,i+9),bone,team?1:0);}}
 function oval(b,x,y,z,rx,ry,rz,color,detail=1){part(b,m=>{const ns=Math.max(lod===2?4:6,Math.round(sides*detail*(lod===2?.67:1))),nr=Math.max(lod===2?2:3,Math.round(rings*detail*(lod===2?.67:1)));const pt=(a,t)=>[x+Math.cos(t)*rx,y+Math.sin(t)*Math.cos(a)*ry,z+Math.sin(t)*Math.sin(a)*rz];for(let j=0;j<nr;j++)for(let i=0;i<ns;i++){const a=i*2*Math.PI/ns,A=(i+1)*2*Math.PI/ns,t=j*Math.PI/nr,T=(j+1)*Math.PI/nr;const coat=color===P.white||color===P.light,c=coat?((Math.sin((a+A)/2)>.35)?color:Math.sin((a+A)/2)<-.35?P.light:P.mid):color;
const begin=m.vertices.length;m.quad(pt(a,t),pt(a,T),pt(A,T),pt(A,t),c);
// Mostly smooth sculpted normals, with a little faceting for painted RTS readability.
for(let k=begin;k<m.vertices.length;k+=10){const n=[(m.vertices[k]-x)/(rx*rx),(m.vertices[k+1]-y)/(ry*ry),(m.vertices[k+2]-z)/(rz*rz)],l=Math.hypot(...n)||1;for(let j=0;j<3;j++)m.vertices[k+3+j]=n[j]/l*.8+m.vertices[k+3+j]*.2;}
}});}
 function wedge(b,base,tip,r,color){part(b,m=>{const d=tip.map((n,i)=>n-base[i]),len=Math.hypot(...d),up=Math.abs(d[2]/len)>.9?[1,0,0]:[0,0,1],a=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],al=Math.hypot(...a);for(let i=0;i<3;i++)a[i]/=al;const q=[d[1]*a[2]-d[2]*a[1],d[2]*a[0]-d[0]*a[2],d[0]*a[1]-d[1]*a[0]].map(n=>n/len);for(let i=0;i<5;i++){const A=i*2*Math.PI/5,B=(i+1)*2*Math.PI/5;const p=t=>base.map((n,k)=>n+r*(a[k]*Math.cos(t)+q[k]*Math.sin(t)));m.tri(p(A),p(B),tip,color);}});}
 // Tucked abdomen, deep chest and high withers give the wolf a predator silhouette.
 oval(0,-8,0,31,27,10,12,P.light);oval(0,13,0,33,16,13,18,P.white);
 oval(0,-26,0,29,12,12,14,P.light);
 oval(1,24,0,43,14,13,15,P.white);oval(1,34,0,47,13,9,11,P.white);
 oval(1,49,0,43,14,5.8,5,P.white,.75);
 // Dark lips, independently hinged lower jaw and ivory canines.
 part(1,m=>m.box(49,0,39.7,24,9,1.6,P.gum));
 oval(2,49,0,37.4,14,4.8,3,P.light,.65);
 oval(1,61,0,44,3.6,4.4,3.1,P.nose,.6);
 for(const side of [-1,1]){
  part(1,m=>{m.gem(38,side*7.7,49,4,1.3,2.5,P.dark);m.gem(39.4,side*8.3,49.2,2.6,.8,1.2,P.eye);});
  // Angular brow and cheek fur, triangular tall ears with inset dark interiors.
  wedge(1,[34,side*8,52],[42,side*6,51],3,P.white);
  wedge(1,[27,side*9,43],[19,side*17,36],5,P.white);
  const ear=side<0?9:10;
  part(ear,m=>{const a=[25,side*5,52],b=[34,side*8,52],c=[26,side*11,70],d=[25,side*12,53];m.tri(a,b,c,P.white);m.tri(b,d,c,P.mid);m.tri(d,a,c,P.light);m.tri([30,side*8.1,55],[26.5,side*10.5,65],[26,side*6.8,55],P.dark);});
  for(const x of [44,56])wedge(1,[x,side*4,40.5],[x+1,side*4,35.5],1.2,P.tooth);
  if(lod<2)for(const x of [44,48])wedge(2,[x,side*3.7,38.5],[x,side*3.7,41.5],.8,P.tooth);
  // Shoulder locks flow backwards; no spiky all-over coat.
  for(let i=0;i<(lod===2?2:5);i++)wedge(0,[10-i*4,side*(9+i*.2),42-i],[1-i*6,side*(15-i*.5),36-i],4,P.white);
  for(const x of [18])wedge(0,[x,side*11,44],[x-3,side*13,47],1.7,P.ice);
  // Small leather team binding and a frost rune, rather than heavy armour.
  part(0,m=>m.box(18,side*12,31,4,2,13,'#65584b'));
  part(0,m=>m.gem(16,side*14.3,37,2.8,1,4,'#ffffff'),true);
 }
 // Long front legs, bent hind hocks, broad paws and dark sock markings.
 for(let i=0;i<4;i++){
  const front=i<2,x=front?15:-25,y=i%2?9:-9,b=i+3;
  oval(b,x,y,24,front?5:7,4.7,front?12:10,P.light,.7);
  oval(b,x+(front?-1:5),y,13,3.3,3.4,9,P.dark,.6);
  oval(b,x+(front?2:6),y,4,6,4.3,3.8,P.paw,.65);
  if(lod<2)for(let k=-1;k<=1;k++)wedge(b,[x+(front?5:9),y+k*2.2,4],[x+(front?9:13),y+k*2.2,2],.8,P.tooth);
 }
 // Thick tapered brush tail, a continuous swept tube with a pale tip.
 part(7,m=>{const path=[[-32,0,34,6],[-43,0,30,8],[-53,0,23,8],[-63,0,20,6],[-72,0,23,0]],n=lod===2?5:8;for(let j=1;j<path.length;j++)for(let i=0;i<n;i++){const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n,p=path[j-1],q=path[j],pt=(p,t)=>[p[0],p[1]+Math.cos(t)*p[3],p[2]+Math.sin(t)*p[3]];m.quad(pt(p,a),pt(q,a),pt(q,b),pt(p,b),j===path.length-1?P.white:Math.sin((a+b)/2)>0?P.light:P.mid);}});
 // Broad streaks on the back read as painted fur at normal RTS zoom.
 if(lod<2)part(0,m=>{for(let i=0;i<4;i++){const x=-4-i*5,z=43-i*.5;m.tri([x+5,-2,z],[x-5,-6,z-1.2],[x-8,0,z-.5],P.mid);m.tri([x+5,2,z],[x-8,0,z-.5],[x-5,6,z-1.2],P.mid);}});
 // One cheap flat contact shadow is instanced with each wolf.
 part(8,m=>{for(let i=0;i<12;i++){const a=i*Math.PI/6,b=(i+1)*Math.PI/6;m.tri([-5,0,.5],[-5+Math.cos(a)*43,Math.sin(a)*15,.5],[-5+Math.cos(b)*43,Math.sin(b)*15,.5],'#48636a');}});
 return {vertices:new Float32Array(v),stride:11,triangles:v.length/33};
}
export function wolfLOD(projectedLength){return projectedLength>=100?0:projectedLength>=28?1:2;}
