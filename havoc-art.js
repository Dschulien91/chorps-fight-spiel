import {frostAttackDuration, frostHeading} from './frostmark-sprites.js';
import {isAirborne} from './flight.js';

const havocPortraits={
 "Temptress": "art/havoc/temptress.webp",
 "Havoc Brute": "art/havoc/havoc-brute.webp",
 "Brimstone Colossus": "art/havoc/brimstone-colossus.webp",
 "Cinder Wyrm": "art/havoc/cinder-wyrm.webp",
 "Gore Fiend": "art/havoc/gore-fiend.webp",
 "Havoc Paragon": "art/havoc/havoc-paragon.webp",
 "Spine Fiend": "art/havoc/spine-fiend.webp",
 "Goatfiend": "art/havoc/goatfiend.webp",
 "The Pair": "art/havoc/the-pair.webp"
};
const havocBuildingArt={
 "Shrine of Avarice": "art/havoc/shrine-of-avarice.webp",
 "Havoc Bastion": "art/havoc/havoc-bastion.webp",
 "Fiend Gateway": "art/havoc/fiend-gateway.webp",
 "Wyrm Roost": "art/havoc/wyrm-roost.webp",
 "Annuller (Level 1)": "art/havoc/annuller-level-1.webp",
 "Annuller (Level 2)": "art/havoc/annuller-level-2.webp",
 "Annuller (Level 3)": "art/havoc/annuller-level-3.webp",
 "Well of Gore": "art/havoc/well-of-gore.webp",
 "Greater Havoc Bastion": "art/havoc/greater-havoc-bastion.webp",
 "Greater Fiend Pen": "art/havoc/greater-fiend-pen.webp",
 "Lesser Fiend Pen": "art/havoc/lesser-fiend-pen.webp",
 "Arcane Wreckage": "art/havoc/arcane-wreckage.webp",
 "Tranquility": "art/havoc/tranquility.webp",
 "Altar of Ruination": "art/havoc/altar-of-ruination.webp",
 "Magma Vent": "art/havoc/magma-vent.webp"
};
const havocAtlases={
 "Temptress": "art/havoc/temptress-stride-atlas.webp",
 "Havoc Brute": "art/havoc/havoc-brute-stride-atlas.webp",
 "Brimstone Colossus": "art/havoc/brimstone-colossus-stride-atlas.webp",
 "Cinder Wyrm": "art/havoc/cinder-wyrm-stride-atlas.webp",
 "Gore Fiend": "art/havoc/gore-fiend-stride-atlas.webp",
 "Havoc Paragon": "art/havoc/havoc-paragon-stride-atlas.webp",
 "Spine Fiend": "art/havoc/spine-fiend-stride-atlas.webp",
 "Goatfiend": "art/havoc/goatfiend-stride-atlas.webp",
 "The Pair": "art/havoc/the-pair-stride-atlas.webp"
};
const havocAtlasImages=new Map();
const havocDirections=[0,1,2,1,0,3,4,3];
const havocFrame={stand:0,left:1,right:2,windup:3,release:4,fallen:5,passRight:6,passLeft:7};
const havocStride=[havocFrame.left,havocFrame.passRight,havocFrame.right,havocFrame.passLeft];
const havocWyrmGroundStride=[8,9,10,11];
const havocStrideLength={'Goatfiend':48,'Havoc Brute':64,'Havoc Paragon':68,'Gore Fiend':58,'Spine Fiend':64,
 'Brimstone Colossus':96,'The Pair':60,'Temptress':44,'Cinder Wyrm':44};

export function havocArt(def){
 if(def?.race!=='Havoc')return;
 if(Object.hasOwn(havocPortraits,def.name))return havocPortraits[def.name];
 if(Object.hasOwn(havocBuildingArt,def.name))return havocBuildingArt[def.name];
}
export function hasHavocSprites(def){
 return def?.race==='Havoc'&&Object.hasOwn(havocAtlases,def.name);
}
export function havocSheetsReady(){
 return [...havocAtlasImages.values()].every(image=>image.complete);
}
export const havocCastRelease=.18;
export const havocGroundAnchor=170/224;
const havocSpriteScales={'Brimstone Colossus':5.05,'Havoc Paragon':4.05,'Cinder Wyrm':4.15};
export function havocSpriteScale(def){return havocSpriteScales[def.name]??3.75;}

export function havocPose(u,time){
 const moveAge=time-(u.visualMoveAt??-Infinity);
 const attackAge=time-(u.visualAttackAt??-Infinity);
 const castAge=time-(u.visualCastAt??-Infinity);
 const heading=u.visualInReach?u.visualTargetYaw:undefined;
 const yaw=heading??(attackAge<=moveAge?u.visualAttackYaw:u.visualMoveYaw)??(u.team?Math.PI:0);
 const flying=isAirborne({time},u);
 const stunned=u.stunnedUntil>time||Object.values(u.statuses||{}).some(status=>status.stun&&status.until>time);
 const flap=time*7+u.id;
 const pose={heading:frostHeading(yaw),frame:havocFrame.stand,lift:flying?.80+.07*Math.sin(flap*Math.PI/2):0};
 const duration=frostAttackDuration(u);
 if(castAge>=0&&castAge<.52){
   pose.heading=frostHeading(u.visualCastYaw??yaw);
   pose.frame=castAge<havocCastRelease?havocFrame.windup:castAge<.39?havocFrame.release:havocFrame.stand;
 }else if(attackAge>=0&&attackAge<duration){
   pose.heading=frostHeading(u.visualAttackYaw??yaw);
   const phase=attackAge/duration;
   pose.frame=phase<.5?havocFrame.windup:phase<.88?havocFrame.release:havocFrame.stand;
   if(u.def.range<=150)pose.shift=Math.sin(Math.PI*phase)*(u.visualHeavy?.60:.32);
 }else if(flying&&!stunned){
   pose.frame=havocStride[Math.floor(flap)%havocStride.length];
 }else if(!stunned&&moveAge>=0&&moveAge<.12){
   const stride=havocStrideLength[u.def.name];
   const cycle=u.def.name==='Cinder Wyrm'?havocWyrmGroundStride:havocStride;
   pose.frame=cycle[Math.floor((u.visualTravel||0)*cycle.length/stride)%cycle.length];
 }
 const hurtAge=time-(u.visualHurtAt??-Infinity);
 if(hurtAge>=0&&hurtAge<.15){
   pose.hurt=1-hurtAge/.15;
   pose.shift=(pose.shift||0)-.18*pose.hurt;
 }
 if(time-(u.visualBornAt??-Infinity)<.20)pose.opacity=.65+Math.max(0,time-u.visualBornAt)*1.75;
 return pose;
}

export function havocDeathPose(effect){
 const elapsed=effect.maxLife-effect.life;
 const fall=Math.max(0,1-elapsed/.24);
 return {heading:effect.heading,frame:elapsed<.10?havocFrame.stand:havocFrame.fallen,
   tilt:.30*fall,lift:effect.airborne?.80*fall:0};
}

export function paintHavocSprite(c,def,x,y,r,pose,opacity){
 const path=havocAtlases[def.name];
 if(!havocAtlasImages.has(path)){
   const image=new Image();image.src=path;havocAtlasImages.set(path,image);
 }
 const image=havocAtlasImages.get(path);
 if(!image.naturalWidth)return false;
 const cell=image.naturalHeight/5,side=r*havocSpriteScale(def);
 const angle=pose.heading*Math.PI/4,shift=(pose.shift||0)*r,lift=(pose.lift||0)*r;
 c.save();
 c.globalAlpha*=opacity*(pose.opacity??1);
 if(lift>r*.25){
   c.beginPath();c.ellipse(x,y,r*.72,r*.25,0,0,Math.PI*2);c.fillStyle='#25191770';c.fill();
 }
 c.translate(x+Math.cos(angle)*shift,y+Math.sin(angle)*shift-lift);
 if(pose.heading>=3&&pose.heading<=5)c.scale(-1,1);
 if(pose.tilt)c.rotate(pose.tilt);
 if(pose.hurt)c.filter=`brightness(${1+.45*pose.hurt})`;
 const frame=(pose.frame+1)*cell<=image.naturalWidth?pose.frame:havocFrame.stand;
 c.drawImage(image,frame*cell,havocDirections[pose.heading]*cell,cell,cell,-side/2,-side*havocGroundAnchor,side,side);
 c.restore();
 return true;
}
