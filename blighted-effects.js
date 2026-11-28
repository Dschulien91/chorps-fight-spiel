const blightedSpells={
 'Mythic Ward':['ward','#b4eccb'],'Malevolent Boughs':['bough','#a9db55'],'Vengeful Boughs':['bough','#dc925c'],
 'Brake of Thorns':['spines','#e5b886'],'Dusk Sphere':['void','#b77ce5'],'Gaze of Blight':['eye','#b6e75b'],
 Hurry:['claws','#b9dc76'],'Uncanny Cage':['spines','#b79ac7'],Beguilement:['eye','#ee9fd6'],
 'Dusk Bolt':['void','#b187e5'],'Unleashed Brimfire':['flame','#ff9951'],'Witching-Hour Draught':['flask','#9fdf78'],
 Cremate:['flame','#ffbb84'],Blight:['blight','#9fbf61'],'Touch of Anguish':['soul','#86dedc'],
};
function blightedRing(c,x,y,rx,ry){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.stroke();
}
export function drawBlightedPulse(c,name,x,y,p,race){
 if(name==='Mythic Ward'&&race!=='Blighted')return false;
 const motif=blightedSpells[name];if(!motif)return false;
 const [kind,color]=motif,r=10+p*25;
 c.save();c.translate(x,y);c.strokeStyle=color;c.fillStyle=color;c.globalAlpha*=Math.min(1,(1-p)*4);c.lineWidth=2;
 if(kind==='eye'){
   c.translate(0,-18*p);c.beginPath();c.moveTo(-r*.72,0);c.quadraticCurveTo(0,-r*.65,r*.72,0);c.quadraticCurveTo(0,r*.62,-r*.72,0);c.stroke();
   blightedRing(c,0,0,2.4,5.2);
 }else if(kind==='ward'){
   c.beginPath();c.moveTo(0,-22);c.lineTo(15,-15);c.lineTo(10,3);c.lineTo(0,12);c.lineTo(-10,3);c.lineTo(-15,-15);c.closePath();c.stroke();
 }else if(kind==='void'||kind==='soul'){
   for(let i=0;i<3;i++){const angle=i*2.094+p*4;c.beginPath();c.arc(0,-10,r*(.35+i*.13),angle,angle+2.9);c.stroke();}
 }else if(kind==='flask'||kind==='blight'){
   for(let i=0;i<7;i++){const phi=i*2.40;blightedRing(c,Math.cos(phi)*r*.62,Math.sin(phi)*r*.3-p*(11+i),1.5+i*.38,2.5+i*.4);}
 }else if(kind==='claws'){
   for(let i=0;i<3;i++){c.beginPath();c.moveTo(-13+i*7,5);c.quadraticCurveTo(-6+i*7,-8,2+i*7,-11-p*8);c.stroke();}
 }else{
   const count=kind==='bough'?4:kind==='flame'?8:6;
   for(let i=0;i<count;i++){
     const a=i*2*Math.PI/count,xx=Math.cos(a)*r,yy=Math.sin(a)*r*.37,h=(1-Math.abs(p-.45))*r;
     c.beginPath();c.moveTo(xx*.65,yy);c.quadraticCurveTo(xx*.93+3,yy-h*.48,xx+Math.sin(i)*6,yy-h);
     if(kind==='bough'){c.moveTo(xx*.9,yy-h*.45);c.lineTo(xx*.8-6,yy-h*.68);c.stroke();}
     else{c.lineTo(xx*.84-2,yy);c.closePath();c.fill();}
   }
 }
 c.restore();return true;
}
const blightedShots={
 'Brimfire Shell':['shell','#ffbe74'],'Dusk Bolt':['lance','#b785ff'],'Night Bolt':['orb','#c799f0'],
 'Abyssal Breath':['flame','#75d9c8'],'Gloom Breath':['flame','#c49cdd'],'Null Lance':['lance','#b0f4da'],
 'Null Orb':['orb','#7fe3d0'],'Sorrow Wisp':['orb','#baeee3'],'Thorn Dart':['lance','#a1d989'],
 'Touch of Anguish':['orb','#a8f3e0'],'Brake of Thorns':['lance','#d7ac87'],'Uncanny Cage':['orb','#b58bd3']
};
export function drawBlightedTrail(c,e,p){
 const spec=blightedShots[e.spell];if(!spec)return false;
 const [kind,color]=spec,dx=e.tx-e.x,dy=e.ty-e.y;
 c.save();c.translate(e.x+dx*p,e.y+dy*p-(kind==='shell'?28*Math.sin(Math.PI*p):0));c.rotate(Math.atan2(dy,dx));
 c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;
 if(kind==='lance'){c.beginPath();c.moveTo(4,0);c.lineTo(-15,-2.8);c.lineTo(-11,0);c.lineTo(-15,2.8);c.closePath();c.fill();}
 else if(kind==='shell'){c.beginPath();c.arc(0,0,4.8,0,Math.PI*2);c.fill();c.fillStyle='#634b45';c.fillRect(-1,-4,3,7);}
 else for(let i=0;i<4;i++){
   const ry=kind==='flame'?3+i*.65:3.8-i*.55;c.globalAlpha*=.87;
   c.beginPath();c.ellipse(-i*5,Math.sin(i+p*8)*2,ry*1.7,ry,0,0,2*Math.PI);c.fill();
 }
 c.restore();return true;
}
