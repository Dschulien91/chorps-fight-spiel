// Havoc's combat art follows the existing attack, cast and status events.
const havocPulseKinds={
 'Gift of Havoc':'rune','Arcane Wreckage':'rune','Titanic Sword':'cleave','Thunderous Bellow':'roar',Annul:'seal',
 'Scorch Aura':'embers','Spine Spray':'barbs','Spikes Aura':'thorns','Explosive Breath':'burst',
 'Inferno Fist':'meteor',Enthrall:'eye','Havoc Mythic Ward':'ward',Clobber:'impact',
 'Havoc Brutal Blow':'crack','Quake Stomp':'quake','Sweeping Cut':'sweep',
 'Laugh and Sob':'masks','Magma Burst':'eruption',
 spikes:'thorns','wreckage stun':'impact',
 'wreckage armor':'crack','wreckage slow':'seal','wreckage weaken':'rune',
 'wreckage fatigue':'roar','wreckage burn':'embers'
};
const havocEmber='#ffae63',havocBlood='#f45a72',havocRune='#b885f8',havocFlare='#fff1c0';
function havocPath(c,points,color,width=2,fill=false){
 c.beginPath();c.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 if(fill){c.closePath();c.fillStyle=color;c.fill();}
 else{c.strokeStyle=color;c.lineWidth=width;c.stroke();}
}
function havocRing(c,r,height,color,width=2){
 c.beginPath();c.ellipse(0,0,r,height,0,0,Math.PI*2);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function havocSparks(c,n,rise,spread,color){
 for(let i=0;i<n;i++){
   const a=i*2.39996,dx=Math.cos(a)*spread,dy=Math.sin(a)*spread*.4-rise*(.5+.5*(i%3)/2);
   havocPath(c,[[dx-2,dy],[dx,dy-5],[dx+2,dy],[dx,dy+3]],color,0,true);
 }
}
export function drawHavocPulse(c,name,x,y,p){
 if(!Object.hasOwn(havocPulseKinds,name))return false;
 const kind=havocPulseKinds[name],r=10+26*p;
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(1-p)*3);
 switch(kind){
 case 'cleave':case 'sweep':{
   c.rotate(-.55+p*1.1);
   for(let i=0;i<(kind==='sweep'?2:1);i++){
     c.beginPath();c.ellipse(0,-4+i*6,29,13,-.15,-.2,Math.PI*1.12);
     c.strokeStyle=i?havocRune:havocBlood;c.lineWidth=2.5;c.stroke();
   }
   havocSparks(c,4,12*p,r,havocFlare);break;
 }
 case 'roar':
   for(let i=0;i<3;i++){const radius=8+((p+i*.25)%1)*48;havocRing(c,radius,radius*.43,havocEmber,2);}
   break;
 case 'seal':case 'rune':
   c.rotate(kind==='seal'?-p*2:p*1.3);
   havocRing(c,r,r,kind==='seal'?havocBlood:havocRune,2.5);
   havocPath(c,[[0,-r],[r*.8,r*.65],[-r*.8,r*.65],[0,-r]],havocFlare);
   havocRing(c,r*.39,r*.39,havocRune);break;
 case 'embers':case 'burst':case 'eruption':
   havocRing(c,r*(kind==='eruption'?2.7:1.25),r*.55,havocBlood,2);
   for(let i=0;i<(kind==='embers'?4:8);i++){
     const a=i*2.39996,z=r*(kind==='eruption'?2:1),xx=Math.cos(a)*z,yy=Math.sin(a)*z*.42,flame=8+(i%4)*5+16*p;
     havocPath(c,[[xx-5,yy],[xx+1,yy-flame],[xx+7,yy-3],[xx+3,yy+4]],havocEmber,0,true);
     havocPath(c,[[xx-1,yy],[xx+1,yy-flame*.66],[xx+4,yy]],havocFlare,0,true);
   }break;
 case 'barbs':case 'thorns':
   for(let i=0;i<(kind==='barbs'?4:7);i++){
     c.save();c.rotate(i*2*Math.PI/(kind==='barbs'?4:7));
     havocPath(c,[[r*.52,-3],[r,0],[r*.52,3],[r*.68,0]],havocEmber,0,true);c.restore();
   }break;
 case 'meteor':
   c.translate(0,-56*(1-p));
   havocPath(c,[[-14,-8],[-9,-17],[0,-21],[8,-17],[15,-6],[10,7],[-8,7]],havocBlood,0,true);
   havocPath(c,[[-12,-7],[12,-7],[6,2],[-8,2]],havocEmber,2);
   havocSparks(c,8,36*(1-p),18+24*p,havocEmber);break;
 case 'eye':
   c.translate(0,-24-6*p);
   havocPath(c,[[-19,0],[-9,-7],[0,-9],[9,-7],[19,0],[9,7],[0,9],[-9,7],[-19,0]],havocRune,2.6);
   havocRing(c,4,7,havocBlood,3);break;
 case 'ward':
   c.translate(0,-12);
   havocPath(c,[[0,-18],[15,-10],[13,9],[0,17],[-13,9],[-15,-10],[0,-18]],havocRune,2.8);
   havocPath(c,[[-10,-9],[0,-14],[10,-9]],havocFlare);break;
 case 'impact':case 'crack':case 'quake':
   havocRing(c,r*(kind==='quake'?2:1),r*.42,havocEmber,2.5);
   for(let i=0;i<(kind==='quake'?7:5);i++){
     c.save();c.rotate(i*2.39996);
     havocPath(c,[[4,0],[r*.45,-3],[r*.64,2],[r,-1]],i%2?havocEmber:havocFlare,2.4);c.restore();
   }break;
 case 'masks':
   for(const sign of [-1,1]){
     c.save();c.translate(sign*(8+6*p),-20-11*p);
     havocPath(c,[[-7,-10],[7,-10],[6,3],[0,9],[-6,3],[-7,-10]],sign<0?havocRune:havocBlood);
     havocPath(c,[[-4,-4],[-2,-3],[2,-3],[4,-4]],havocFlare);
     havocPath(c,[[-4,2],[0,2+sign*3],[4,2]],havocEmber);c.restore();
   }break;
 }
 c.restore();return true;
}

const havocWeapons={'Spine Fiend':'Spine Spray','Cinder Wyrm':'Explosive Breath',
 Goatfiend:'throwing knife',Temptress:'hellfire','The Pair':'hellfire'};
export const havocWeapon=def=>def?.race==='Havoc'&&Object.hasOwn(havocWeapons,def.name)?havocWeapons[def.name]:undefined;

export function drawHavocTrail(c,e,p){
 const name=e.spell;
 if(!['Spine Spray','Explosive Breath','Enthrall','Gift of Havoc','Arcane Wreckage','throwing knife','hellfire'].includes(name))return false;
 const progress=Math.min(1,p*(e.type==='shot'?1:1.25)),dx=e.tx-e.x,dy=e.ty-e.y;
 c.save();c.translate(e.x+dx*progress,e.y+dy*progress);c.rotate(Math.atan2(dy,dx));
 if(name==='Spine Spray'){
   havocPath(c,[[-23,-3],[3,0],[-23,3],[-15,0]],havocFlare,0,true);
 }else if(name==='throwing knife'){
   havocPath(c,[[-19,0],[-9,0],[-6,-3],[4,0],[-6,3],[-9,0]],havocFlare,0,true);
 }else if(name==='Explosive Breath'){
   for(let i=0;i<3;i++){
     const spread=(i-1)*7;
     havocPath(c,[[-27,spread*1.4],[-16,spread-4],[6,spread],[-14,spread+4]],i%2?havocFlare:havocEmber,0,true);
   }
 }else{
   const color=name==='Enthrall'?havocRune:havocBlood;
   havocPath(c,[[-23,0],[-14,-5],[-6,4],[3,0]],color,3);
   havocRing(c,7,5,color,2.5);
 }
 c.restore();return true;
}

