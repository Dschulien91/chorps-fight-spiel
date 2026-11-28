import {hasTideSprites,tideReady,tidePose,tideDeathPose,paintTide} from './tide-art.js';
import {blightedSprites,blightedReady,blightedPose,blightedDeathPose,paintBlighted} from './blighted-art.js';
import {bambooSprites,bambooReady,bambooPose,bambooDeathPose,paintBamboo} from './bamboo-art.js';
import {hasFrostSprites,frostHeading,frostPose,paintFrostUnit,frostSheetsReady} from './frostmark-sprites.js';
import {hasHavocSprites,havocPose,havocDeathPose,havocSheetsReady,paintHavocSprite} from './havoc-art.js';
import {hasClockworkSprites,clockworkReady,clockworkPose,clockworkDeathPose,paintClockworkSprite} from './clockwork-art.js';
import {isAirborne} from './flight.js';

const sunbornAtlasPaths = {
  "Bowman": "art/sunborn/bowman-atlas.webp",
  "Master Bowman": "art/sunborn/master-bowman-atlas.webp",
  "Sanguine Reaver": "art/sunborn/sanguine-reaver-atlas.webp",
  "Elder Swordsage": "art/sunborn/elder-swordsage-atlas.webp",
  "Spellweaver": "art/sunborn/spellweaver-atlas.webp",
  "Magus": "art/sunborn/magus-atlas.webp",
  "Bolt Thrower": "art/sunborn/bolt-thrower-atlas.webp",
  "Swordsage": "art/sunborn/swordsage-atlas.webp",
  "Sunhawk Rider": "art/sunborn/sunhawk-rider-atlas.webp"
};
const sunbornSheets=new Map();
const sunbornRows=[0,1,2,1,0,3,4,3];
const sunbornFrame={idle:0,stepLeft:1,stepRight:2,windup:3,release:4,fall:5,liftRight:6,swingRight:7,liftLeft:8,swingLeft:9};
const sunbornWalkCycle=[
 sunbornFrame.stepLeft,sunbornFrame.liftRight,sunbornFrame.swingRight,
 sunbornFrame.stepRight,sunbornFrame.liftLeft,sunbornFrame.swingLeft,
];
const groundedRiderCycle=[sunbornFrame.idle,sunbornFrame.stepLeft,sunbornFrame.idle,sunbornFrame.stepRight];
export const sunbornAttackRelease=.10;
export const sunbornSpriteScale=3.60;
export const unitHeading=frostHeading;

export function hasSunbornSprites(def){return def?.race==='Sunborn'&&Object.hasOwn(sunbornAtlasPaths,def.name);}
export function hasUnitSprites(def){return hasTideSprites(def)||blightedSprites(def)||bambooSprites(def)||hasClockworkSprites(def)||hasFrostSprites(def)||hasSunbornSprites(def)||hasHavocSprites(def);}
export function unitSheetsReady(){
 return tideReady()&&blightedReady()&&bambooReady()&&clockworkReady()&&frostSheetsReady()&&havocSheetsReady()&&[...sunbornSheets.values()].every(image=>image.complete);
}
export function unitPose(u,time){
 if(hasTideSprites(u.def))return tidePose(u,time);
 if(blightedSprites(u.def))return blightedPose(u,time);
 if(bambooSprites(u.def))return bambooPose(u,time);
 if(hasClockworkSprites(u.def))return clockworkPose(u,time);
 if(hasHavocSprites(u.def))return havocPose(u,time);
 if(!hasSunbornSprites(u.def))return frostPose(u,time);
 const rider=u.def.name==='Sunhawk Rider';
 const flying=rider&&isAirborne({time},u);
 const ballista=u.def.name==='Bolt Thrower';
 const moveAge=time-(u.visualMoveAt??-Infinity);
 const attackAge=time-(u.visualAttackAt??-Infinity);
 const castAge=time-(u.visualCastAt??-Infinity);
 const hurtAge=time-(u.visualHurtAt??-Infinity);
 const facing=(u.visualInReach?u.visualTargetYaw:undefined)??(attackAge<=moveAge?u.visualAttackYaw:u.visualMoveYaw);
 const heading=unitHeading(facing??(u.team?Math.PI:0));
 const wingPhase=(time*7+u.id)%4;
 const pose={heading,frame:sunbornFrame.idle,lift:flying?.85+.20*Math.sin(wingPhase*Math.PI/2):0};
 if(castAge>=0&&castAge<.52){
   pose.heading=unitHeading(u.visualCastYaw??facing??(u.team?Math.PI:0));
   pose.frame=castAge<.14?sunbornFrame.windup:castAge<.38?sunbornFrame.release:sunbornFrame.idle;
   pose.cast=1-castAge/.52;
 }else if(attackAge>=0&&attackAge<.42){
   pose.heading=unitHeading(u.visualAttackYaw??facing??(u.team?Math.PI:0));
   pose.frame=attackAge<sunbornAttackRelease?sunbornFrame.windup:attackAge<.31?sunbornFrame.release:sunbornFrame.idle;
   if(ballista&&attackAge>=sunbornAttackRelease)pose.shift=-.52*(1-(attackAge-sunbornAttackRelease)/.32);
   else if(u.def.range<=150)pose.shift=Math.sin(Math.PI*attackAge/.42)*(u.visualHeavy?.72:.48);
 }else if(flying&&!(u.stunnedUntil>time)&&!Object.values(u.statuses||{}).some(s=>s.stun&&s.until>time)){
   pose.frame=[sunbornFrame.idle,sunbornFrame.stepLeft,sunbornFrame.stepRight,sunbornFrame.stepLeft][Math.floor(wingPhase)];
 }else if(moveAge>=0&&moveAge<.12){
   // Advance one complete two-foot stride every 64 world units.
   const travel=u.visualTravel||0;
   if(ballista)pose.frame=Math.floor(travel/24)%2?sunbornFrame.stepRight:sunbornFrame.stepLeft;
   else{
     const cycle=rider?groundedRiderCycle:sunbornWalkCycle;
     pose.frame=cycle[Math.floor(travel*cycle.length/64)%cycle.length];
   }
 }
 if(hurtAge>=0&&hurtAge<.16){
   pose.hurt=1-hurtAge/.16;
   pose.shift=(pose.shift||0)-.22*pose.hurt;
 }
 return pose;
}
export function unitDeathPose(effect){
 if(hasTideSprites(effect.def))return tideDeathPose(effect);
 if(blightedSprites(effect.def))return blightedDeathPose(effect);
 if(bambooSprites(effect.def))return bambooDeathPose(effect);
 if(hasClockworkSprites(effect.def))return clockworkDeathPose(effect);
 if(hasHavocSprites(effect.def))return havocDeathPose(effect);
 const elapsed=effect.maxLife-effect.life;
 if(!hasSunbornSprites(effect.def))return {heading:effect.heading,frame:12+Math.min(3,Math.floor(elapsed/.15))};
 const falling=Math.max(0,1-elapsed/.28);
 return {heading:effect.heading,frame:sunbornFrame.fall,lift:(effect.airborne?.85:0)*falling};
}
export function paintUnitSprite(c,def,x,y,r,pose,opacity=1){
 if(hasTideSprites(def))return paintTide(c,def,x,y,r,pose,opacity);
 if(blightedSprites(def))return paintBlighted(c,def,x,y,r,pose,opacity);
 if(bambooSprites(def))return paintBamboo(c,def,x,y,r,pose,opacity);
 if(hasClockworkSprites(def))return paintClockworkSprite(c,def,x,y,r,pose,opacity);
 if(hasHavocSprites(def))return paintHavocSprite(c,def,x,y,r,pose,opacity);
 if(!hasSunbornSprites(def))return paintFrostUnit(c,def,x,y,r,pose,opacity);
 const path=sunbornAtlasPaths[def.name];
 let image=sunbornSheets.get(path);
 if(!image){image=new Image();image.src=path;sunbornSheets.set(path,image);}
 if(!image.naturalWidth)return false;
 const cell=image.naturalHeight/5,side=r*sunbornSpriteScale,yaw=pose.heading*Math.PI/4;
 // An open match may still have a smaller atlas loaded from an earlier release.
 const fallback=pose.frame<sunbornFrame.liftLeft?sunbornFrame.stepLeft:sunbornFrame.stepRight;
 const frame=(pose.frame+1)*cell<=image.naturalWidth?pose.frame:fallback;
 const shift=(pose.shift||0)*r,lift=(pose.lift||0)*r;
 c.save();
 c.globalAlpha*=opacity;
 if(lift>r*.25){c.beginPath();c.ellipse(x,y,r*.72,r*.25,0,0,Math.PI*2);c.fillStyle='#17282070';c.fill();}
 c.translate(x+Math.cos(yaw)*shift,y+Math.sin(yaw)*shift-lift);
 if(pose.heading>=3&&pose.heading<=5)c.scale(-1,1);
 if(pose.hurt){c.rotate(-.19*pose.hurt);c.filter=`brightness(${1+.46*pose.hurt})`;}
 c.drawImage(image,frame*cell,sunbornRows[pose.heading]*cell,cell,cell,-side/2,-side*109/128,side,side);
 if(pose.cast){
   c.filter='none';
   c.beginPath();c.ellipse(0,0,r*(1.28-pose.cast*.25),r*.32,0,0,Math.PI*2);
   c.strokeStyle='#ffdb8699';c.lineWidth=1.5;c.globalAlpha*=pose.cast;c.stroke();
 }
 c.restore();
 return true;
}

