// Shared silhouette pass so all LODs retain the same war-wolf proportions.
export function shapeWarWolf(mesh){
 const a=mesh.vertices,clamp=x=>Math.max(0,Math.min(1,x)),smooth=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t);};
 function warp(p,b){let [x,y,z]=p;if(b===8)return p;
  if(b<3||b>8){const shoulder=Math.exp(-(((x-9)/17)**2));y*=1+.18*shoulder+.22*smooth(24,36,x);z+=4*shoulder-6*smooth(20,45,x);x-=Math.max(0,x-38)*.25;if(b>8)x-=Math.max(0,z-54)*.32;}
  else if(b<7){y*=1.12;const hip=b<5?15:-25;x=hip+(x-hip)*1.10;}
  return [x,y,z];
 }
 for(let i=0;i<a.length;i+=11){const p=Array.from(a.slice(i,i+3)),b=a[i+9],n=Array.from(a.slice(i+3,i+6)),q=warp(p,b),h=.001,columns=[0,1,2].map(k=>{const v=[...p];v[k]+=h;return warp(v,b).map((x,j)=>(x-q[j])/h);});
  // Cofactor matrix applies the inverse-transpose to the smooth normal.
  const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],c=[cross(columns[1],columns[2]),cross(columns[2],columns[0]),cross(columns[0],columns[1])],N=[0,1,2].map(k=>c[0][k]*n[0]+c[1][k]*n[1]+c[2][k]*n[2]),len=Math.hypot(...N)||1;
  a.set(q,i);a.set(N.map(x=>x/len),i+3);
 }
 return mesh;
}

