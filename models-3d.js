// Lightweight indexed-by-triangle low-poly meshes. All artwork is original procedural geometry.
export const FROST3D={snow:'#e7f1f1',fur:'#c9d6db',ice:'#65bbd3',deep:'#345b78',wood:'#53616c',metal:'#8cabb8',rune:'#a4eff8'};
const meshColor=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
export class Mesh3D {
 constructor(){this.vertices=[];}
 tri(a,b,c,color,fog=1){const u=b.map((v,i)=>v-a[i]),v=c.map((n,i)=>n-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,rgb=meshColor(color);for(const p of [a,b,c])this.vertices.push(...p,...n.map(x=>x/l),...rgb,fog);return this;}
 quad(a,b,c,d,color,fog=1){this.tri(a,b,c,color,fog);this.tri(a,c,d,color,fog);return this;}
 box(x,y,z,w,d,h,color){const a=[x-w/2,y-d/2,z],b=[x+w/2,y-d/2,z],c=[x+w/2,y+d/2,z],e=[x-w/2,y+d/2,z],A=[a[0],a[1],z+h],B=[b[0],b[1],z+h],C=[c[0],c[1],z+h],E=[e[0],e[1],z+h];this.quad(A,B,C,E,color);this.quad(a,A,E,e,color);this.quad(b,c,C,B,color);this.quad(e,E,C,c,color);this.quad(a,b,B,A,color);return this;}
 cone(x,y,z,r,h,color,sides=6,top=0){for(let i=0;i<sides;i++){const a=i*Math.PI*2/sides,b=(i+1)*Math.PI*2/sides;this.quad([x+Math.cos(a)*r,y+Math.sin(a)*r,z],[x+Math.cos(b)*r,y+Math.sin(b)*r,z],[x+Math.cos(b)*top,y+Math.sin(b)*top,z+h],[x+Math.cos(a)*top,y+Math.sin(a)*top,z+h],color);}return this;}
 gem(x,y,z,rx,ry,rz,color){const p=[[x-rx,y,z],[x,y-ry,z],[x+rx,y,z],[x,y+ry,z]];for(let i=0;i<4;i++){this.tri(p[i],p[(i+1)%4],[x,y,z+rz],color);this.tri(p[(i+1)%4],p[i],[x,y,z-rz],color);}return this;}
 ring(x,y,z,r,width,color){for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;this.quad([x+Math.cos(a)*r,y+Math.sin(a)*r,z],[x+Math.cos(b)*r,y+Math.sin(b)*r,z],[x+Math.cos(b)*(r-width),y+Math.sin(b)*(r-width),z],[x+Math.cos(a)*(r-width),y+Math.sin(a)*(r-width),z],color);}return this;}
}
export function unitMesh3D(def,teamColor='#69d9bb'){
 const m=new Mesh3D(),n=def.name,frost=def.race==='Frostmark',p=frost?FROST3D:{...FROST3D,snow:teamColor,fur:'#a59c7b',ice:'#cfad6d',deep:'#424c42'},seed=[...n].reduce((a,c)=>a+c.charCodeAt(0),0);
 const eye=(x,y,z)=>m.box(x,y,z,2,2,2,p.rune);
 if(/Wolf|Grizzly|Tuskataur/.test(n)){
  const bear=/Grizzly/.test(n),tusk=/Tuskataur/.test(n),length=tusk?29:bear?23:27;
  m.gem(0,0,17,length,12,13,p.fur);for(const x of [-17,16])for(const y of [-8,8])m.box(x,y,0,7,6,16,p.deep);
  m.gem(length-2,0,27,12,10,12,p.snow);m.box(length+8,0,23,13,8,7,p.deep);eye(length+5,-8,29);eye(length+5,8,29);
  for(const y of [-7,7])m.cone(length-4,y,34,4,10,p.snow,4);
  if(tusk)for(const y of [-8,8])m.cone(length+9,y,15,4,19,'#f4e9c9',5);
  m.cone(-length,0,19,5,18,p.fur,4);m.box(0,0,29,15,17,3,teamColor);
 }else if(/Drake|Wyrm|Wyvern|Dragon/.test(n)){
  m.gem(0,0,20,26,10,12,p.deep);m.gem(28,0,28,13,8,9,p.ice);m.gem(-29,0,18,21,4,4,p.ice);
  for(const side of [-1,1]){m.tri([-10,side*7,26],[-28,side*45,42],[20,side*14,32],p.ice);m.tri([-28,side*45,42],[4,side*51,21],[20,side*14,32],p.deep);m.cone(23,side*6,34,3,12,p.snow,4);m.box(8,side*9,4,6,5,15,p.deep);}
  for(const x of [-17,-5,7,19])m.cone(x,0,32,4,11,p.snow,4);eye(34,-6,31);eye(34,6,31);m.box(0,0,32,10,8,3,teamColor);
 }else{
  const giant=/Yeti|Rimegiant/.test(n),empress=/Empress/.test(n),priest=/Priest|Hexdoctor/.test(n),elder=/Elder|Furious/.test(n),wide=giant?17:9;
  for(const y of [-7,7])m.box(0,y,0,10,8,18,p.deep);
  if(priest||empress)m.cone(0,0,6,16,31,p.deep,8,9);else m.gem(0,0,29,wide,wide,21,p.fur);
  m.gem(1,0,54,10,10,12,p.snow);m.gem(-1,0,44,wide+3,wide+3,8,p.snow);
  for(const y of [-1,1]){m.gem(0,y*(wide+5),31,7,8,15,giant?p.fur:p.deep);m.gem(5,y*(wide+5),17,6,6,6,p.snow);}
  m.box(10,-4,55,2,3,3,p.rune);m.box(10,4,55,2,3,3,p.rune);m.box(wide,0,26,3,15,9,teamColor);
  if(empress){for(let i=0;i<7;i++){const a=i*Math.PI*2/7;m.cone(Math.cos(a)*8,Math.sin(a)*8,62,3,12+(i%2)*5,p.ice,4);}m.gem(8,-23,55,6,6,12,p.rune);m.box(8,-23,5,3,3,47,p.metal);}
  else if(priest){m.box(10,-24,0,3,3,65,p.wood);m.gem(10,-24,69,7,7,12,/Hexdoctor/.test(n)?'#b1a0ef':p.rune);if(/Hexdoctor/.test(n))for(const y of [-1,1])m.cone(0,y*9,61,4,15,p.deep,4);else m.cone(0,0,61,13,18,p.deep,5);}
  else if(/Rimegiant/.test(n)){m.gem(15,-25,35,12,12,12,p.ice);m.box(-9,0,34,6,25,14,p.metal);if(elder)for(const y of [-22,22])m.cone(0,y,43,6,20,p.ice,4);}
  else if(/Yeti/.test(n)){for(const y of [-8,8])m.cone(0,y,61,4,elder?22:12,p.ice,4);if(elder)m.gem(3,0,43,20,20,7,p.metal);}
  else{m.box(7,-18,5,3,3,46,p.wood);if(def.range>150)m.gem(7,-18,55,5,5,9,p.ice);else m.cone(7,-18,48,5,15,p.metal,4);if(def.armorType==='Heavy'||def.armorType==='Fortified')m.box(0,18,17,7,7,24,p.metal);m.cone(0,0,62,10,7+seed%9,p.deep,5);}
 }
 // Distinct original silhouettes above, with unit-specific insignia for variants.
 for(let i=0;i<1+seed%3;i++)m.gem(-8,i*5-5,36,2,2,3,teamColor);
 return m;
}
export function buildingMesh3D(def,teamColor='#69d9bb'){
 const m=new Mesh3D(),n=def.name,p=def.race==='Frostmark'?FROST3D:{...FROST3D,snow:'#c9c5a4',ice:teamColor,deep:'#515b52',wood:'#665840'},tier=def.fromName?1:0;
 m.cone(0,0,0,49,9,p.deep,8,45);m.cone(0,0,9,46,3,p.snow,8,44);
 if(/Palace/.test(n)){
  m.box(0,0,12,53,46,48,p.ice);m.cone(0,0,60,32,35,p.snow,4);for(const x of [-31,31])for(const y of [-29,29]){m.cone(x,y,9,11,70,p.ice,5,8);m.cone(x,y,79,12,26,p.snow,5);}m.gem(0,0,105,8,8,18,p.rune);
 }else if(/Nest/.test(n)){
  for(let i=0;i<8;i++){const a=i*Math.PI/4;m.gem(Math.cos(a)*31,Math.sin(a)*31,21,13,12,15,p.deep);m.cone(Math.cos(a)*39,Math.sin(a)*39,21,6,24,p.ice,4);}
  for(const x of [-12,8])m.gem(x,0,22,10,9,16,p.rune);
 }else if(/Boulders|Shelf/.test(n)){
  for(let i=0;i<5;i++){const a=i*2.4;m.gem(Math.cos(a)*25,Math.sin(a)*25,24+i*3,19,18,26+i*2,p.deep);m.gem(Math.cos(a)*25,Math.sin(a)*25,42+i*4,18,17,11,p.snow);}
  if(/Shelf/.test(n))m.box(0,0,57,66,41,12,p.ice);
  else if(n==='Frozen Boulders')for(const x of [-32,32])m.cone(x,-15,31,9,48,p.ice,4);
 }else if(/Talons/.test(n)){
  for(const y of [-26,26])for(const x of [-20,20])m.cone(x,y,12,13,65+tier*18,p.ice,5,1);
  m.box(0,8,10,47,32,27,p.deep);m.cone(0,8,37,30,20,p.snow,4);if(tier)m.gem(0,0,69,10,10,21,p.rune);
 }else if(/Hurler/.test(n)){
  m.box(0,0,14,50,37,14,p.wood);for(const y of [-23,23])m.cone(0,y,10,13,15,p.metal,8,13);
  m.box(-8,0,28,13,17,52+tier*15,p.deep);m.box(8,0,68+tier*15,53,10,8,p.wood);m.gem(30,0,80+tier*15,14,14,14,p.ice);
 }else if(/Spring/.test(n)){
  m.cone(0,0,12,33,4,'#60b5c9',12,33);m.ring(0,0,17,40,8,p.snow);for(const x of [-29,29]){m.cone(x,0,18,8,38,p.ice,5);m.gem(x,0,62,6,6,10,p.rune);}
 }else if(/Chiller/.test(n)){
  m.cone(0,0,12,22,45,p.deep,6,17);m.gem(0,0,70,23,23,35,p.ice);for(let i=0;i<3;i++){const a=i*2.094;m.cone(Math.cos(a)*34,Math.sin(a)*34,12,7,45,p.snow,4);}
 }else if(/Shivercap/.test(n)){
  m.cone(0,0,12,12,30,p.deep,7,9);m.cone(0,0,42,36,19,p.ice,8,4);for(const x of [-22,0,22])m.gem(x,-10,55,5,5,3,p.snow);
 }else if(/Tower|Bulwark|Sentinel|Warden/.test(n)){
  m.cone(0,0,12,25,62,p.deep,6,20);m.cone(0,0,74,30,9,p.snow,6,30);for(let i=0;i<6;i++){const a=i*Math.PI/3;m.cone(Math.cos(a)*24,Math.sin(a)*24,83,6,17,p.ice,4);}m.gem(0,0,94,11,11,20,p.rune);
 }else{
  const troll=/Troll/.test(n),modern=/Modern|Parlor/.test(n);
  m.box(0,0,12,troll?49:58,43,31,p.wood);m.cone(0,0,43,troll?40:45,modern?41:27,p.snow,troll?6:4);m.box(0,-22,12,15,3,22,p.deep);
  if(troll){for(const x of [-32,32]){m.box(x,-22,12,4,4,51,p.deep);m.gem(x,-22,66,6,6,11,modern?'#b2a0e3':p.ice);}}
  else{m.box(22,10,44,10,12,33,p.deep);if(modern){m.box(-25,0,12,21,36,35,p.ice);m.cone(-25,0,47,23,20,p.snow,4);}}
 }
 m.box(2,-38,18,15,3,19,teamColor);m.gem(2,-40,27,4,2,6,p.rune);
 return m;
}
export function castleMesh3D(frost,teamColor){
 const m=new Mesh3D(),p=frost?FROST3D:{...FROST3D,snow:'#ccc7ad',deep:'#647060',ice:'#98a38b'};
 m.box(0,0,0,380,300,45,p.deep);m.box(0,15,45,240,210,145,p.ice);m.cone(0,15,190,175,105,p.snow,4);
 for(const x of [-155,155])for(const y of [-115,115]){m.cone(x,y,35,56,165,p.deep,8,48);m.cone(x,y,200,66,63,p.snow,8);for(let i=0;i<5;i++)m.box(x-42+i*21,y,194,13,22,22,p.ice);}
 m.box(0,-153,12,55,8,85,'#263f4b');m.box(-36,-153,12,15,18,94,p.snow);m.box(36,-153,12,15,18,94,p.snow);m.box(0,-153,99,86,18,16,p.snow);
 for(const x of [-78,78]){m.box(x,-92,100,17,4,44,p.deep);m.box(x,-95,106,8,5,29,'#a1e6eb');}
 if(frost)for(const x of [-205,205])for(const y of [-110,100])m.cone(x,y,12,17,85,p.ice,5);m.box(0,0,275,7,7,95,p.deep);m.tri([0,0,370],[85,0,350],[0,0,325],teamColor);return m;
}
