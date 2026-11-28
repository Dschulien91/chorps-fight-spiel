const clockworkWeapons={
 'Adamantine Automaton':'Clockwork Fist','Iron Automaton':'Clockwork Fist',
 'Titan Walker':'Open Skies Directive','Pyrotrooper':'Fire Jet','Pyrotrooper Sergeant':'Fire Jet',
 'Gremlin Tinker':'Tinker Spark','Gremlin Missileer':'Clockwork Rocket','Gremlin Sawrig':'Whirling Blades',
 'Storm Tank':'Storm Shell','Ironclad Tank':'Clockwork Shell','Scout Tank':'Clockwork Shell',
 'Missile Tank':'Clockwork Rocket','Minelayer':'Clockwork Shell','Madcap Gremlin':'Visions of Glory',
 'Whirlwing':'Clockwork Tracer','Rotorcraft':'Clockwork Tracer','Power Coil Tower':'Flickering Lights',
};
export function clockworkWeapon(def){
 return def?.race==='Clockwork'&&Object.hasOwn(clockworkWeapons,def.name)?clockworkWeapons[def.name]:null;
}
const clockworkEffects={
 'Tinker Spark':'repair','Clockwork Fist':'piston','Mighty Fists':'piston','Clockwork Mythic Ward':'ward',
 'Standard Armorplate':'plate','Thick Armorplate':'plate','Thin Armorplate':'plate','Spiritless Machine':'plate',
 'Motor Meltdown':'meltdown','Whirling Blades':'saw','Daze Rounds':'daze','Fire Jet':'fire',
 'Brainjumbler Bomb':'bomb','Last Hurrah':'bomb','Visions of Glory':'bomb',"You're dismissed!":'bomb',
 'Weighty Munitions':'shell','Blanket Shelling':'shell','Open Skies Directive':'tracer','Salvo':'rocket',
 'Flickering Lights':'coil','Power Burst':'coil','Azure Power Barrier':'azure',
 'Crimson Power Barrier':'crimson','Power Spike':'dynamo','Unsalaried Apprentices':'repair',
 'Clockwork Repair':'repair','Blast Field':'mine','Clockwork Mine Burst':'bomb',
};
const clockworkElectric='#9df3df',clockworkAmber='#ffbe73',clockworkWhite='#fff5dc';
function clockworkLine(c,points,color,width=2,filled=false){
 c.beginPath();c.moveTo(...points[0]);
 for(const point of points.slice(1))c.lineTo(...point);
 if(filled){c.closePath();c.fillStyle=color;c.fill();}
 else{c.strokeStyle=color;c.lineWidth=width;c.stroke();}
}
function clockworkOval(c,x,y,rx,ry,color,filled=false){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
 if(filled){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.stroke();}
}
function clockworkArc(c,x,y,tx,ty,color,p,width=2){
 const dx=tx-x,dy=ty-y,length=Math.hypot(dx,dy)||1;
 const points=[[x,y]];
 for(let i=1;i<9;i++){
   const offset=Math.sin(i*2.21+p*34)*(i%2?9:5);
   points.push([x+dx*i/9-dy/length*offset,y+dy*i/9+dx/length*offset]);
 }
 points.push([tx,ty]);
 clockworkLine(c,points,color,width*2.4);
 clockworkLine(c,points,clockworkWhite,width*.68);
}
export function drawClockworkPulse(c,name,x,y,p){
 const kind=Object.hasOwn(clockworkEffects,name)?clockworkEffects[name]:null;
 if(!kind)return false;
 const radius=8+42*p;
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(1-p)*3);c.lineWidth=2;
 switch(kind){
 case 'repair':case 'dynamo':
   clockworkOval(c,0,-4,radius*.8,radius*.43,clockworkElectric);
   for(let i=0;i<4;i++){
     const a=i*Math.PI/2+p*.75,px=Math.cos(a)*radius*.68,py=Math.sin(a)*radius*.34-10;
     clockworkLine(c,[[px-4,py],[px+4,py]],clockworkWhite);
     clockworkLine(c,[[px,py-4],[px,py+4]],clockworkElectric);
   }
   break;
 case 'azure':case 'crimson':case 'ward':case 'plate':
   c.translate(0,-13);c.rotate((p-.5)*.4);
   for(let i=0;i<6;i++){
     const a=i*Math.PI/3,b=a+Math.PI/3,r=14+radius*.26;
     clockworkLine(c,[[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(b)*r,Math.sin(b)*r]],
       kind==='crimson'?'#f75168':kind==='plate'?clockworkAmber:clockworkElectric,3);
   }
   clockworkOval(c,0,0,8+radius*.18,8+radius*.18,clockworkWhite);
   break;
 case 'daze':case 'coil':case 'tracer':
   c.translate(0,-16);clockworkOval(c,0,0,radius*.74,radius*.38,clockworkElectric);
   clockworkArc(c,-radius*.6,0,radius*.6,0,clockworkElectric,p,1.3);break;
 case 'saw':
   c.rotate(-1+p*4);
   for(let i=0;i<8;i++){
     c.rotate(Math.PI/4);clockworkLine(c,[[radius*.44,-3],[radius*.81,0],[radius*.57,4]],clockworkWhite,1.8);
   }
   break;
 case 'mine':
   clockworkOval(c,0,0,radius*.68,radius*.31,clockworkAmber);
   clockworkLine(c,[[-9,1],[0,-5],[9,1],[0,7]],clockworkAmber,0,true);
   break;
 default:
   clockworkOval(c,0,4,radius*(kind==='piston'?1.46:1),radius*.40,clockworkAmber);
   for(let i=0;i<9;i++){
     const a=i*2.39996,dx=Math.cos(a)*radius,dy=Math.sin(a)*radius*.46;
     clockworkLine(c,[[dx*.47,dy*.37],[dx*.85,dy-11],[dx,dy-5]],i%2?clockworkAmber:clockworkWhite,2.2);
   }
   if(kind==='bomb'||kind==='meltdown')clockworkOval(c,0,-7,radius*.58,radius*.52,'#d6734261',true);
 }
 c.restore();return true;
}
const clockworkTrails={
 'Clockwork Shell':'shell','Storm Shell':'coil','Flickering Lights':'coil','Power Burst':'coil',
 'Tinker Spark':'coil','Daze Rounds':'tracer','Open Skies Directive':'tracer','Clockwork Tracer':'tracer',
 'Fire Jet':'fire','Clockwork Rocket':'rocket','Salvo':'rocket','Brainjumbler Bomb':'bomb','Clockwork Repair':'coil','Power Spike':'coil',
 'Azure Power Barrier':'coil','Crimson Power Barrier':'crimson',
};
export function drawClockworkTrail(c,e,p){
 const kind=Object.hasOwn(clockworkTrails,e.spell)?clockworkTrails[e.spell]:null;
 if(!kind)return false;
 if(p<0)return true;
 const dx=e.tx-e.x,dy=e.ty-e.y,x=e.x+dx*p,y=e.y+dy*p;
 const angle=Math.atan2(dy,dx),len=Math.hypot(dx,dy);
 c.save();c.lineCap='round';c.globalAlpha*=Math.min(1,(1-p)*4+.2);
 if(kind==='coil'||kind==='crimson'){
   const span=e.spell==='Storm Shell'?.22:1;
   clockworkArc(c,e.x+dx*Math.max(0,p-span),e.y+dy*Math.max(0,p-span),
     e.x+dx*Math.min(1,p*2.4),e.y+dy*Math.min(1,p*2.4),kind==='crimson'?'#ff6572':clockworkElectric,p,1.6);
 }else{
   c.translate(x,y-(kind==='bomb'?Math.sin(Math.PI*p)*36:0));c.rotate(angle);
   if(kind==='fire'){
     c.translate(-p*len*.48,0);
     const s=2+14*Math.sin(Math.PI*p);
     clockworkLine(c,[[-14,-2],[14,-s*.45],[29,-s],[43,s*.34],[21,s*.62],[-14,2]],'#e56a39a8',0,true);
     clockworkLine(c,[[-9,-1],[12,-3],[29,3],[15,5]],clockworkWhite,0,true);
   }else if(kind==='rocket'){
     clockworkLine(c,[[-32,0],[-12,-4],[-9,4]],clockworkAmber,0,true);
     clockworkLine(c,[[-10,-4],[4,-4],[11,0],[4,4],[-10,4]],'#e68158',0,true);
     clockworkLine(c,[[-8,-7],[-3,-4],[-8,6]],clockworkWhite,1.1);
   }else if(kind==='bomb'){
     clockworkOval(c,0,0,6,6,'#4b4f5c',true);
     clockworkOval(c,3,-5,2.8,2.8,clockworkElectric,true);
   }else{
     const width=kind==='shell'?5:2;
     clockworkLine(c,[[-20,0],[3,0]],clockworkAmber,width);
     clockworkLine(c,[[-8,0],[5,0]],clockworkWhite,width*.55);
   }
 }
 c.restore();return true;
}
export function drawClockworkMine(c,x,y,time){
 c.save();c.translate(x,y);
 clockworkOval(c,0,2,13,7,'#283330',true);
 clockworkOval(c,0,1,12,6,'#b7a079');
 clockworkOval(c,0,-2,4,3,time%1<.55?'#ff7557':'#6d5146',true);
 c.restore();
}
