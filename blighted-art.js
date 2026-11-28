import {isAirborne} from './flight.js';

// Name, visible body radius, stride length and weapon release effect.
const blightedUnits={
 'Blighted Sapling':[19,34],'Blighted Treelord':[31,50],'Blighted Obliterator':[40,62],
 Bilehound:[21,40],Nightfiend:[25,43,'Night Bolt'],'Brimstone Engine':[28,51,'Brimfire Shell'],
 'Brimstone Juggernaut':[35,56,'Brimfire Shell'],'Abyssal Drake':[32,51,'Abyssal Breath'],
 'Gloom Drake':[25,44,'Gloom Breath'],'Null Warden':[29,48,'Null Lance'],'Null Strider':[22,42,'Null Orb'],
 'Blighted Builder':[18,34],'Ghost of Sorrow':[20,44,'Sorrow Wisp'],'Cage Tentacle':[18,38]
};
const blightedBuildings=new Set(['Elder of Strife','Blighted Elder of Oblivion','Blighted Elder of Conflict','Blighted Warden','Fiendish Effigy','Eye of Blight','Bilehound Shrine','Nameless One','Inferno Gate','Inferno Rift','Abyssal Elder','Rift of the Depths','Gloom Elder','Null Rift','Well of Anguish']);
const blightedAssets={};
const blightedSheets=new Map();
const blightedRows=[0,1,2,1,0,3,4,3];
const blightedHeading=yaw=>(Math.round(yaw/(Math.PI/4))+8)%8;
const blightedSlug=name=>name.toLowerCase().replaceAll(' ','-');
const blightedAsset=slug=>blightedAssets[slug]||'art/blighted/'+slug+'.webp';
export const blightedSprites=def=>def?.race==='Blighted'&&Object.hasOwn(blightedUnits,def.name);
export function blightedArtwork(def){
 if(blightedSprites(def)||def?.race==='Blighted'&&blightedBuildings.has(def.name))return blightedAsset(blightedSlug(def.name));
}
export const blightedRadius=def=>blightedSprites(def)?blightedUnits[def.name][0]:undefined;
export const blightedReady=()=>[...blightedSheets.values()].every(img=>img.complete);
export const blightedWeapon=def=>def?.race==='Blighted'?(blightedUnits[def.name]?.[2]||(def.name==='Blighted Warden'?'Thorn Dart':undefined)):undefined;
export const blightedScale=3.75;
export const blightedRelease=.16;
export function blightedPose(u,time){
 const attack=time-(u.visualAttackAt??-Infinity),cast=time-(u.visualCastAt??-Infinity);
 const hurt=time-(u.visualHurtAt??-Infinity),move=time-(u.visualMoveAt??-Infinity);
 const yaw=(u.visualInReach?u.visualTargetYaw:undefined)??u.visualMoveYaw??(u.team?Math.PI:0);
 const air=isAirborne({time},u);
 const phase=air?(time*1.12+(u.id||0)*.17):(u.visualTravel||0)/blightedUnits[u.def.name][1];
 const pose={heading:blightedHeading(yaw),frame:0,lift:air?.78+Math.sin(phase*Math.PI*2)*.035:0};
 if(cast>=0&&cast<.43){pose.heading=blightedHeading(u.visualCastYaw??yaw);pose.frame=cast<blightedRelease?9:10;}
 else if(attack>=0&&attack<.36){pose.heading=blightedHeading(u.visualAttackYaw??yaw);pose.frame=attack<blightedRelease?7:8;}
 else if(hurt>=0&&hurt<.12)pose.frame=11;
 else if((air||move>=0&&move<.13)&&!(u.stunnedUntil>time)&&!Object.values(u.statuses||{}).some(s=>s.stun&&s.until>time)){
   pose.frame=1+Math.floor(phase*6)%6;
 }
 return pose;
}
export function paintBlighted(c,def,x,y,r,pose,opacity=1){
 const slug=blightedSlug(def.name)+'-atlas';
 let img=blightedSheets.get(slug);
 if(!img){img=new Image();img.src=blightedAsset(slug);blightedSheets.set(slug,img);}
 if(!img.naturalWidth)return false;
 const cell=img.naturalHeight/5,side=r*blightedScale;
 c.save();c.globalAlpha*=opacity;
 const lift=(pose.lift||0)*r;
 if(lift>1){c.fillStyle='#17231f70';c.beginPath();c.ellipse(x,y,r*.84,r*.26,0,0,Math.PI*2);c.fill();}
 c.translate(x,y-lift);
 if(pose.heading>=3&&pose.heading<=5)c.scale(-1,1);
 c.drawImage(img,pose.frame*cell,blightedRows[pose.heading]*cell,cell,cell,-side*.5,-side*.76,side,side);
 c.restore();return true;
}
export function blightedDeathPose(e){
 const age=e.maxLife-e.life;
 return {heading:e.heading,frame:age<.09?11:12,lift:e.airborne?.78*Math.max(0,1-age/.30):0};
}
// Release coordinates relative to the registered atlas. West mirrors east.
const blightedMuzzles={
 'Brimstone Engine':[[79,52],[77,55],[63,57],[80,42],[51,37]],
 'Brimstone Juggernaut':[[81,40],[79,44],[54,57],[77,39],[50,35]],
 'Gloom Drake':[[72,60],[70,60],[55,65],[69,59],[51,48]],
 'Abyssal Drake':[[72,66],[66,65],[51,60],[62,57],[55,54]],
 Nightfiend:[[83,37],[80,40],[78,37],[83,32],[80,37]],
 'Ghost of Sorrow':[[87,28],[85,28],[80,25],[87,26],[83,26]],
 'Null Warden':[[89,44],[88,43],[90,40],[90,35],[86,30]],
 'Null Strider':[[86,40],[85,42],[78,46],[80,37],[75,39]],
};
export function blightedOrigin(u,t,r,time){
 if(u.type==='building')return {x:u.x,y:u.y-34};
 const h=blightedHeading(Math.atan2(t.y-u.y,t.x-u.x)),side=r*blightedScale;
 const [x,y]=blightedMuzzles[u.def.name]?.[blightedRows[h]]||[55,42];
 return {x:u.x+(x/100-.5)*side*(h>=3&&h<=5?-1:1),y:u.y+(y/100-.76)*side-blightedPose(u,time).lift*r};
}
