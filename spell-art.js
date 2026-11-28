// Small world-space illustrations. All movement is derived from effect age.
const frostSignatures={
 'Brutal Blow':'fang','Huge Talons':'claws','Broad Swings':'sweep','Stampede':'stomp',
 'Chilling Howl':'howl','Mythic Ward':'mythic','Charmed Lances':'lance','Icy Spears':'spear',
 'Rimeflame Breath':'breath','Rimeflame Bolt':'bolt','Frozen Tower':'bolt','Rod of Frost':'rod',
 'Icy Ward slow':'spear','Icy Ward':'ward','Rime Burst':'burst','Radiance':'mana','Packed Snowball':'snowball','Shivercap':'snowball',
 'Sleetstone':'stone','Rime Hurler':'stone','Greater Rime Hurler':'avalanche','Flurry':'flurry',
 snow:'flurry',"Winter's Fury":'eruption','Winter’s Fury':'eruption','Coming of Winter':'orb','Realm Chiller':'orb',
 winterSlow:'orb',winterIce:'spear','Parchment of Granite':'granite','Parchment of Haste':'haste',
 glyph:'mending',twofold:'might',fourfold:'greaterMight',drums:'drums',horn:'horn',
 gouda:'gouda',trebuchet:'trebuchet',sphere:'chain',bolt:'spark',multibolt:'spark',fog:'mist',spire:'tower'
};
export function drawNamedPulse(c,name,x,y,p){
 const kind=frostSignatures[name];if(!kind)return false;
 const ice='#a7e9ff',white='#f4fdff',deep='#387caa',gold='#f3c37c';
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(1-p)*4);
 const line=(pts,color,width=2,fill=false)=>{
   c.beginPath();c.moveTo(...pts[0]);for(const pt of pts.slice(1))c.lineTo(...pt);
   if(fill){c.closePath();c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.stroke();}
 };
 const ring=(rx,ry,color,width=2,cy=0)=>{c.beginPath();c.ellipse(0,cy,rx,ry,0,0,2*Math.PI);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 const shard=(sx,sy,w,h)=>{line([[sx-w,sy],[sx,sy-h],[sx+w,sy-2],[sx+1,sy+3]],deep,0,true);line([[sx-w,sy],[sx,sy-h],[sx+1,sy]],ice,0,true);line([[sx,sy-h],[sx+w,sy-2]],white,1);};
 const blades=(n,callback)=>{for(let i=0;i<n;i++){c.save();c.rotate(i*2*Math.PI/n);callback(i);c.restore();}};
 const spread=5+21*p;
 switch(kind){
 case 'claws':case 'fang':case 'sweep':{
   c.rotate(-.55+p*.75);const n=kind==='claws'?3:kind==='fang'?2:1;
   for(let i=0;i<n;i++){const d=i*7-6,s=kind==='sweep'?42:22;line([[-s,d+10],[-6,d-6-p*8],[s,d-11],[-4,d-2]],i%2?ice:white,0,true);}break;}
 case 'stomp':case 'granite':{
   ring(10+50*p,5+24*p,'#d3b08a');blades(kind==='stomp'?7:5,()=>{line([[6,0],[15,-3],[spread+10,2],[spread+17,0]],'#695747',3);shard(spread,0,4,7+7*Math.sin(p*Math.PI));});break;}
 case 'howl':case 'drums':case 'horn':{
   for(let i=0;i<3;i++){const r=8+((p+i/3)%1)*42;ring(r,r*(kind==='howl'?.72:.43),kind==='howl'?ice:gold,2);}
   if(kind==='horn')line([[-13,-3],[-4,3],[8,0],[14,-12],[10,3],[-2,8]],gold,0,true);
   if(kind==='drums'){line([[-10,-9],[10,-9],[8,3],[-8,3]],'#a0593d',0,true);line([[-9,-8],[-4,2],[1,-8],[6,2],[10,-8]],gold);}
   break;}
 case 'ward':case 'mythic':case 'tower':{
   c.translate(0,-8*p);const col=kind==='mythic'?'#dbb6ff':ice;
   line([[-13,-15],[0,-20],[13,-15],[10,1],[0,11],[-10,1],[-13,-15]],col,3);
   if(kind==='tower')line([[-6,0],[-6,-10],[-2,-7],[2,-11],[6,-8],[6,0]],gold,2);
   else{shard(0,1,4,14);if(kind==='mythic')blades(6,()=>shard(20,0,2,7));}break;}
 case 'spear':case 'rod':case 'lance':{
   c.rotate(kind==='lance'?.85:kind==='rod'?-.3:.32);
   if(kind==='rod')ring(16+p*7,6+p*3,ice);
   for(let i=0;i<(kind==='lance'?3:kind==='spear'?2:1);i++)shard(i*7-4,8-p*9,3.8,26+i*4);break;}
 case 'breath':case 'bolt':case 'spark':case 'chain':{
   if(kind==='breath'){for(let i=0;i<5;i++){const a=i*.45-1;shard(Math.sin(a)*spread,Math.cos(a)*spread*.6,4,11);}}
   else blades(kind==='chain'?5:3,()=>line([[1,0],[spread*.5,-4],[spread*.6,2],[spread+4,-3]],kind==='chain'?'#c4aeff':ice,2));break;}
 case 'snowball':case 'stone':case 'avalanche':case 'burst':case 'eruption':{
   const n=kind==='avalanche'?10:kind==='eruption'?12:kind==='burst'?8:5;
   const radius=kind==='eruption'?90:kind==='burst'?66:kind==='avalanche'?54:28;
   ring(6+p*radius,3+p*radius*.57,ice);
   for(let i=0;i<n;i++){const a=i*2.4,d=(.45+.55*(i%3)/2)*(8+p*radius);const sx=Math.cos(a)*d,sy=Math.sin(a)*d*.54-13*Math.sin(p*Math.PI);
     if(kind==='snowball'){c.fillStyle=white;c.beginPath();c.arc(sx,sy,2.7,0,Math.PI*2);c.fill();}else shard(sx,sy,3+i%4,8+(i%3)*5);}
   break;}
 case 'mana':case 'mending':case 'flurry':case 'orb':case 'mist':{
   const col=kind==='mending'?'#a2f7ad':kind==='mana'?'#bbadff':ice;
   for(let i=0;i<5;i++){const a=i*1.257+p*2,rx=Math.cos(a)*(8+p*15),ry=Math.sin(a)*8-p*14;
     if(kind==='mending'){line([[rx-3,ry],[rx+3,ry]],col);line([[rx,ry-3],[rx,ry+3]],col);}
     else if(kind==='mist'){ring(7+p*8,4+p*5,'#b9c5ad',2,ry);}
     else{line([[rx,ry-4],[rx+2,ry],[rx,ry+4],[rx-2,ry]],col,0,true);}}
   if(kind==='orb'){ring(11,11,ice,2);shard(0,4,4,13);}break;}
 case 'haste':case 'might':case 'greaterMight':{
   c.translate(0,-p*15);if(kind==='haste')c.rotate(Math.PI/2);
   for(let i=0;i<(kind==='greaterMight'?4:2);i++)line([[-8,i*5],[0,i*5-7],[8,i*5]],kind==='haste'?'#b4f4ba':gold,3);break;}
 case 'gouda':line([[-12,-1],[4,-13],[12,-5],[12,5],[-12,5]],gold,0,true);line([[-12,-1],[3,-4],[12,-5]],'#b38346');break;
 case 'trebuchet':line([[-16,5],[14,5],[-2,-12],[-8,5]],gold,3);line([[-15,-18],[12,-7]],'#ffe8a7',4);break;
 }
 c.restore();return true;
}
export function drawNamedTrail(c,e,p){
 const kind=frostSignatures[e.spell];if(!kind)return false;
 const dx=e.tx-e.x,dy=e.ty-e.y;
 if(kind==='chain'||kind==='spark'){
   c.save();c.strokeStyle=kind==='chain'?'#c3baff':'#a5efff';c.lineWidth=kind==='chain'?3:2;
   c.beginPath();c.moveTo(e.x,e.y);
   const segments=Math.max(3,Math.min(20,Math.ceil(Math.hypot(dx,dy)/20)));
   for(let i=1;i<=segments;i++){const t=i/segments,j=i===segments?0:Math.sin(i*13+Math.floor(p*6))*8;c.lineTo(e.x+t*dx+j,e.y+t*dy-j);}
   c.stroke();c.restore();return true;
 }
 const chunk=['snowball','stone','avalanche'].includes(kind);
 if(!chunk&&!['spear','lance','rod','breath','bolt'].includes(kind))return false;
 const arc=chunk?Math.min(75,Math.hypot(dx,dy)*.18):0;
 c.save();c.translate(e.x+p*dx,e.y+p*dy-Math.sin(p*Math.PI)*arc);
 c.rotate(Math.atan2(dy-Math.PI*arc*Math.cos(Math.PI*p),dx));
 c.strokeStyle='#a8e5fc';c.lineWidth=chunk?3:2;c.beginPath();c.moveTo(-20,0);c.lineTo(0,0);c.stroke();
 c.fillStyle=kind==='snowball'?'#f0fbff':'#84cce9';c.beginPath();
 if(kind==='snowball'){c.arc(0,0,8,0,Math.PI*2);}
 else{const size=kind==='avalanche'?15:chunk?10:5;c.moveTo(9,0);c.lineTo(-2,-size);c.lineTo(chunk?-10:-17,0);c.lineTo(-3,size);c.closePath();}
 c.fill();c.strokeStyle='#e6fcff';c.lineWidth=1.5;c.stroke();c.restore();return true;
}
