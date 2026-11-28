// Sunborn projectiles and ability effects in world space.
const sunbornWeapons={
 Bowman:'sunborn-arrow','Master Bowman':'sunborn-arrow','Sanguine Reaver':'Ricochet Discs',
 'Sunhawk Rider':'sunborn-lance',Swordsage:'sunborn-blade','Elder Swordsage':'sunborn-blade',
 'Bolt Thrower':'Penetrating Quarrels',Spellweaver:'sunborn-spark',Magus:'sunborn-orb',
 'Mystic Tower':'Charmed Sphere'
};
export const sunbornWeapon=def=>def?.race==='Sunborn'?sunbornWeapons[def.name]:undefined;
const solarGold='#ffca6e',solarIvory='#fff2bf',solarCrimson='#da4f53',solarViolet='#d59cff';
const sunbornPulses={
 Skullshot:'skull',Swiftfooted:'dodge','Ricochet Discs':'disc','Pixie Flame':'pixie',
 'Sunbeam Strike':'sunbeam','Sunborn Arms':'parry','Sunborn Brutal Blow':'cleave',
 Spellbane:'shatter','Penetrating Quarrels':'splinters','Thunder Rod':'sparks',
 'Mending Wave':'mending','Sunborn Mythic Ward':'ward','Flame Dart':'ember',
 'Charmed Sphere':'sphere',Jinx:'jinx','Radiant Benediction':'revive',
 'Purging Radiance':'purge'
};
function solarStroke(c,points,color,width=2){
 c.beginPath();c.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function solarRing(c,x,y,rx,ry,color,width=2){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function solarStar(c,x,y,r,color){
 c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.27,y-r*.24);c.lineTo(x+r,y);
 c.lineTo(x+r*.27,y+r*.24);c.lineTo(x,y+r);c.lineTo(x-r*.27,y+r*.24);
 c.lineTo(x-r,y);c.lineTo(x-r*.27,y-r*.24);c.closePath();c.fillStyle=color;c.fill();
}
export function drawSunbornPulse(c,spell,x,y,p){
 const kind=sunbornPulses[spell];if(!kind)return false;
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(1-p)*3.5);
 const r=9+26*p;
 switch(kind){
 case 'dodge':
   for(let i=0;i<3;i++)solarStroke(c,[[-r+i*9,-i*5],[4+i*5,-9-i*5]],solarIvory,2);
   break;
 case 'skull':
   c.translate(0,-13-10*p);
   solarStroke(c,[[-7,0],[-10,-9],[-5,-14],[5,-14],[10,-9],[7,0],[4,0],[4,5],[-4,5],[-4,0],[-7,0]],solarIvory);
   solarStar(c,-4,-7,2.3,solarCrimson);solarStar(c,4,-7,2.3,solarCrimson);
   break;
 case 'disc':case 'sphere':
   solarRing(c,0,-7,r,r*.45,kind==='disc'?solarCrimson:solarViolet);
   for(let i=0;i<3;i++)solarStar(c,Math.cos(i*2.094+p*6)*r,Math.sin(i*2.094+p*6)*r*.45-7,4,solarIvory);
   break;
 case 'pixie':case 'ember':
   for(let i=0;i<5;i++){
     const xx=Math.cos(i*2.4+p*6)*r*.67,yy=-8-Math.sin(i*2.4)**2*12-p*18;
     solarStar(c,xx,yy,5+2*Math.sin(i+p*5),kind==='pixie'?solarViolet:solarCrimson);
     solarStar(c,xx,yy,2.6,solarGold);
   }
   break;
 case 'sunbeam':
   solarStroke(c,[[0,-85],[0,-9]],'#ffbd595c',14*(1-p)+2);
   solarStroke(c,[[0,-85],[0,-9]],solarIvory,3);
   solarRing(c,0,0,r,r*.45,solarGold);
   break;
 case 'parry':case 'ward':
   c.translate(0,-11);
   solarStroke(c,[[-13,-12],[0,-17],[13,-12],[10,4],[0,12],[-10,4],[-13,-12]],kind==='ward'?solarViolet:solarGold,2.8);
   solarStar(c,0,-3,9,solarIvory);
   break;
 case 'cleave':
   c.rotate(p*.8-.4);c.beginPath();c.ellipse(0,-8,26,12,-.45,.1,Math.PI*1.14);
   c.strokeStyle=solarCrimson;c.lineWidth=6*(1-p)+1;c.stroke();
   c.strokeStyle=solarIvory;c.lineWidth=1.4;c.stroke();
   break;
 case 'shatter':case 'splinters':case 'sparks':
   for(let i=0;i<6;i++){
     c.save();c.rotate(i*Math.PI/3);
     solarStroke(c,[[r*.35,-3],[r*.62,1],[r,-3]],kind==='shatter'?solarViolet:kind==='sparks'?'#a4e4ff':solarGold,2.4);
     c.restore();
   }
   break;
 case 'mending':case 'revive':
   for(let i=0;i<2;i++)solarRing(c,0,-i*(6+20*p),r-i*5,r*.32,kind==='mending'?'#a3efcf':solarGold);
   solarStar(c,0,-10-24*p,9,solarIvory);
   if(kind==='revive')for(const sign of [-1,1])solarStroke(c,[[0,-6],[sign*r*.76,-18],[sign*r,-34-8*p]],solarGold,2.8);
   break;
 case 'jinx':
   solarRing(c,0,-6,r,r*.54,solarViolet);
   for(let i=0;i<4;i++)solarStar(c,Math.cos(i*1.57+p*5)*r,Math.sin(i*1.57+p*5)*r*.54-6,4,solarIvory);
   break;
 case 'purge':
   for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4);solarStroke(c,[[r*.62,0],[r+4,0]],solarGold);c.restore();}
   solarStar(c,0,-5,r*.6,solarIvory);
   break;
 }
 c.restore();return true;
}

export function drawSunbornTrail(c,e,p){
 const name=e.spell;
 const dx=e.tx-e.x,dy=e.ty-e.y;
 if(name==='Thunder Rod'||name==='Purging Radiance'||name==='Mending Wave'){
   c.save();
   if(name==='Thunder Rod'){
     const points=[[e.x,e.y]];
     const steps=Math.max(3,Math.min(14,Math.ceil(Math.hypot(dx,dy)/17)));
     for(let i=1;i<steps;i++){
       const t=i/steps,j=Math.sin(i*12+Math.floor(p*9))*7;
       points.push([e.x+dx*t+j,e.y+dy*t-j]);
     }
     points.push([e.tx,e.ty]);
     solarStroke(c,points,'#729bfb88',6);solarStroke(c,points,'#dcf6ff',1.7);
   }else if(name==='Purging Radiance'){
     const points=[[e.x,e.y],[e.tx,e.ty]];
     const width=1+7*(1-p);
     solarStroke(c,points,'#ffb75399',width*2);solarStroke(c,points,solarIvory,width);
   }else{
     const q=Math.min(1,p*1.35);
     c.translate(e.x+dx*q,e.y+dy*q-8*Math.sin(Math.PI*q));
     solarRing(c,0,0,11,5,'#98f1c8');solarStar(c,0,0,5,solarIvory);
   }
   c.restore();return true;
 }
 const arrow=name==='sunborn-arrow'||name==='Skullshot'||name==='sunborn-lance'||name==='Penetrating Quarrels';
 const orb=name==='Charmed Sphere'||name==='sunborn-orb'||name==='sunborn-spark'||name==='Pixie Flame'||name==='Jinx'||name==='Flame Dart';
 if(!arrow&&!orb&&name!=='Ricochet Discs'&&name!=='sunborn-blade')return false;
 c.save();
 if(name==='sunborn-blade'){
   c.translate(e.tx,e.ty);c.rotate(Math.atan2(dy,dx)-.9+p*1.8);
   c.globalAlpha*=Math.sin(Math.PI*p);
   c.beginPath();c.ellipse(-10,0,19,14,0,-.93,.93);
   c.strokeStyle=solarGold;c.lineWidth=4;c.stroke();
   c.strokeStyle=solarIvory;c.lineWidth=1.4;c.stroke();
 }else{
   const point=Math.min(1,p*(e.type==='shot'?1:1.25));
   c.translate(e.x+point*dx,e.y+point*dy);
   c.rotate(Math.atan2(dy,dx));
   if(arrow){
     const heavy=name==='Penetrating Quarrels',length=heavy?30:19;
     solarStroke(c,[[-length,0],[4,0]],name==='Skullshot'?solarCrimson:solarGold,heavy?3.2:1.8);
     solarStroke(c,[[-1,-3],[5,0],[-1,3]],solarIvory);
     solarStroke(c,[[-length,-3],[-length+5,0],[-length,3]],solarIvory,heavy?2:1);
   }else if(name==='Ricochet Discs'){
     c.rotate(p*14);solarRing(c,0,0,7,4,solarGold,3);solarStar(c,0,0,4,solarCrimson);
   }else{
     const hue=name==='sunborn-spark'?'#abdcff':name==='Flame Dart'||name==='sunborn-orb'?'#ff7545':solarViolet;
     solarStroke(c,[[-19,0],[0,0]],hue,3);solarRing(c,0,0,6,5,hue,2);solarStar(c,0,0,5,solarIvory);
   }
 }
 c.restore();return true;
}

