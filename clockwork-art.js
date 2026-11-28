import {clockworkUnits,clockworkBuildings} from './clockwork-assets.js';
import {frostAttackDuration,frostHeading} from './frostmark-sprites.js';
import {isAirborne} from './flight.js';

const clockworkSheets=new Map();
const clockworkRows=[0,1,2,1,0,3,4,3];
const clockworkStepDistances={
 'Adamantine Automaton':48,'Iron Automaton':43,'Titan Walker':60,
 'Clockwork Builder':30,'Pyrotrooper':29,'Pyrotrooper Sergeant':31,'Gremlin Tinker':33,'Gremlin Missileer':31,'Madcap Gremlin':42,
 'Scout Tank':42,'Storm Tank':57,'Ironclad Tank':57,'Missile Tank':53,'Minelayer':46,'Gremlin Sawrig':39,
 'Whirlwing':45,'Rotorcraft':53,
};
const clockworkAviators=new Set(['Whirlwing','Rotorcraft']);
const clockworkStableChassis=new Set(['Scout Tank','Storm Tank','Ironclad Tank','Missile Tank','Whirlwing','Rotorcraft','Minelayer','Gremlin Sawrig']);
// Sway, squash and timing offset distinguish heavy pistons from brisk organic steps.
const clockworkGaits={
 'Adamantine Automaton':[.056,.024,.16],
 'Iron Automaton':[.047,.019,.14],
 'Titan Walker':[.059,.016,.19],
 'Clockwork Builder':[.042,.018,.08],
 'Pyrotrooper':[.036,.015,.10],
 'Pyrotrooper Sergeant':[.032,.014,.14],
 'Gremlin Tinker':[.044,.018,.16],
 'Gremlin Missileer':[.041,.014,.11],
 'Madcap Gremlin':[.062,.022,.19],
};
function clockworkMotionStrength(age){
 const fade=Math.max(0,Math.min(1,(age-.06)/.22));
 return age>=0?1-fade*fade*(3-2*fade):0;
}
function clockworkBodyMotion(pose,name,cycle,strength,heading){
 const gait=clockworkGaits[name];
 if(!gait||strength<=0)return;
 const [sway,squash,lag]=gait;
 const phase=(cycle-lag)*2*Math.PI;
 const frontness=Math.abs(Math.sin(heading*Math.PI/4));
 pose.lean=strength*sway*(.58+.42*frontness)*Math.sin(phase);
 pose.compression=strength*squash*(.55*Math.cos(phase*2)+.45*Math.sin(phase));
}
const clockworkRotorHubs={
  Whirlwing:[[50,17],[47,16],[53,17],[58,17],[49,19]],
  Rotorcraft:[[53,24],[52,24],[50,23],[56,23],[48,22]]
};

const clockworkTrackRuns={
 'Scout Tank':[
   [[27,69,65,69]],[[25,59,49,71]],[[31,63,34,71],[65,63,68,71]],
   [[48,71,71,60]],[[31,60,32,71],[68,61,70,71]]
 ],
 'Storm Tank':[
   [[26,67,67,67]],[[25,56,51,69]],[[34,64,34,71],[65,64,65,71]],[[44,69,70,58]],[[31,65,31,71],[68,65,68,71]]
 ],
 'Ironclad Tank':[
   [[27,67,63,67]],[[24,57,51,69]],[[29,62,29,70],[70,62,70,70]],[[43,69,71,55]],[[30,65,30,71],[69,65,69,71]]
 ],
 'Minelayer':[
   [[28,69,65,69]],[[25,58,50,70]],[[31,62,31,71],[67,62,67,71]],[[49,69,72,58]],[[30,63,30,70],[67,63,67,70]]
 ],
 'Gremlin Sawrig':[
   [[24,68,60,68]],[[25,60,44,70]],[[35,62,35,69],[65,62,65,69]],[[43,69,66,57]],[[36,61,36,70],[64,61,64,70]]
 ],
 'Missile Tank':[
   [[24,67,70,67]],[[26,58,51,69]],[[34,63,34,71],[65,63,65,71]],[[52,70,77,58]],[[32,62,32,70],[67,62,67,70]]
 ]
};

function paintClockworkTracks(c,side,runs,drive){
 c.save();c.translate(-side/2,-side*clockworkAnchor);c.scale(side/100,side/100);
 c.strokeStyle='#c09a6988';c.lineWidth=.95;c.lineCap='round';
 c.setLineDash([2.2,3]);
 c.lineDashOffset=-(drive*22)%5.2;
 c.beginPath();
 for(const [x1,y1,x2,y2] of runs){
   c.moveTo(x1,y1);c.lineTo(x2,y2);
 }
 c.stroke();c.restore();
}

const clockworkSawFaces=[[74,48,9,8],[67,56,7,9],[50,61,4,10],[71,42,8,7]];
function paintClockworkSaw(c,side,face,phase){
 if(!face)return;
 const [x,y,rx,ry]=face;
 c.save();c.translate((x/100-.5)*side,(y/100-clockworkAnchor)*side);
 c.scale(side/100,side/100);c.strokeStyle='#ead6a9aa';c.lineWidth=1.15;
 c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.stroke();
 for(let i=0;i<4;i++){
   const t=phase+i*Math.PI/2;
   c.beginPath();c.moveTo(Math.cos(t)*rx*.75,Math.sin(t)*ry*.75);
   c.lineTo(Math.cos(t)*rx,Math.sin(t)*ry);c.stroke();
 }
 c.restore();
}
function paintClockworkRotor(c,d,x,y,side,angle){
 const reach=d==='Rotorcraft'?.32:.26;
 c.save();c.translate(x,y);c.scale(side,side*.38);
 c.rotate(angle);
 for(let i=0;i<2;i++){
   c.lineCap='round';c.lineWidth=.031;c.strokeStyle='#211a15';
   c.beginPath();c.moveTo(-reach,0);c.lineTo(reach,0);c.stroke();
   c.lineWidth=.016;c.strokeStyle='#ad8150';c.stroke();c.rotate(Math.PI/2);
 }
 c.restore();
}
export const clockworkAnchor=.74;
export const clockworkCastRelease=.16;
export function clockworkScale(def){
 if(clockworkAviators.has(def.name))return 3.65;
 if(def.name==='Titan Walker')return 4.25;
 return 3.95;
}
export function clockworkArtwork(def){
 if(def?.race!=='Clockwork')return;
 if(Object.hasOwn(clockworkUnits,def.name))return clockworkUnits[def.name].portrait;
 if(Object.hasOwn(clockworkBuildings,def.name))return clockworkBuildings[def.name];
}
export function hasClockworkSprites(def){
 return def?.race==='Clockwork'&&Object.hasOwn(clockworkUnits,def.name);
}
export function clockworkReady(){
 return [...clockworkSheets.values()].every(image=>image.complete);
}
export function clockworkMuzzle(def,heading,cast=false){
 if(!hasClockworkSprites(def))return null;
 const entry=clockworkUnits[def.name];
 return (cast?entry.cast:entry.attack)[clockworkRows[heading]];
}
export function clockworkPose(u,time){
 const attackAge=time-(u.visualAttackAt??-Infinity),castAge=time-(u.visualCastAt??-Infinity);
 const moveAge=time-(u.visualMoveAt??-Infinity),hurtAge=time-(u.visualHurtAt??-Infinity);
 const yaw=(u.visualInReach?u.visualTargetYaw:undefined)??(attackAge<=moveAge?u.visualAttackYaw:u.visualMoveYaw)??(u.team?Math.PI:0);
 const grounded=!isAirborne({time},u),rotor=clockworkAviators.has(u.def.name);
 const stopped=u.stunnedUntil>time||Object.values(u.statuses||{}).some(status=>status.stun&&status.until>time);
 const duration=frostAttackDuration(u);
 const animatedVehicle=clockworkStableChassis.has(u.def.name);
 const travel=(u.visualTravel||0)/clockworkStepDistances[u.def.name];
 const motion=stopped?0:clockworkMotionStrength(moveAge);
 const casting=castAge>=0&&castAge<.45,attacking=attackAge>=0&&attackAge<duration;
 const hurt=hurtAge>=0&&hurtAge<.14;
 const pose={heading:frostHeading(yaw),frame:0,lift:grounded?0:.78+.05*Math.sin(time*6+u.id)};
 if(animatedVehicle){
   if(casting||attacking){
     pose.heading=frostHeading((casting?u.visualCastYaw:u.visualAttackYaw)??yaw);
     const afterRelease=casting?(castAge-clockworkCastRelease)/(.45-clockworkCastRelease):(attackAge-duration*.5)/(duration*.5);
     if(afterRelease>0)pose.recoil=.037*Math.sin(Math.PI*Math.min(1,afterRelease));
   }
   if(clockworkTrackRuns[u.def.name]&&!stopped&&moveAge>=0&&moveAge<.12){
     pose.drive=travel;
   }
   const phase=rotor?time*(u.def.name==='Rotorcraft'?1.08:1.34)+u.id*.17:travel;
   if(rotor||motion>0){
     const cycle=phase-Math.floor(phase);
     // At the end of the drive, settle the 6 poses back toward neutral
     // along the nearer side of the same repeatable cycle.
     const settled=rotor?cycle:((cycle>.5?cycle-1:cycle)*motion+1)%1;
     pose.frame=1+Math.round(settled*6)%6;
   }
   if(u.def.name==='Gremlin Sawrig'&&(attacking||motion>0))pose.saw=time*17;
   if(rotor)pose.rotor=time*21+u.id*.34;
   return pose;
 }
 if(casting){
   pose.heading=frostHeading(u.visualCastYaw??yaw);
   pose.frame=castAge<clockworkCastRelease?9:10;
 }else if(attacking){
   pose.heading=frostHeading(u.visualAttackYaw??yaw);
   pose.frame=attackAge<duration*.5?7:8;
 }else if(hurt){
   pose.frame=11;
 }else if(!stopped&&moveAge>=0&&moveAge<.12){
   pose.frame=1+Math.floor(travel*6)%6;
 }
 if(!casting&&!attacking&&!hurt){
   clockworkBodyMotion(pose,u.def.name,travel,motion,pose.heading);
 }
 return pose;
}
export function clockworkDeathPose(effect){
 const elapsed=effect.maxLife-effect.life;
 return {heading:effect.heading,frame:clockworkStableChassis.has(effect.def?.name)||elapsed>=.075?12:11,
   lift:effect.airborne?.78*Math.max(0,1-elapsed/.28):0};
}
export function paintClockworkSprite(c,def,x,y,r,pose,opacity){
 const path=clockworkUnits[def.name].atlas;
 let image=clockworkSheets.get(path);
 if(!image){image=new Image();image.src=path;clockworkSheets.set(path,image);}
 if(!image.naturalWidth)return false;
 const cell=image.naturalHeight/5,side=r*clockworkScale(def),lift=pose.lift*r||0;
 c.save();c.globalAlpha*=opacity;
 if(lift>r*.25){c.beginPath();c.ellipse(x,y,r*.89,r*.31,0,0,Math.PI*2);c.fillStyle='#19221975';c.fill();}
 const facing=pose.heading*Math.PI/4,recoil=(pose.recoil||0)*side;
 c.translate(x-Math.cos(facing)*recoil,y-lift-Math.sin(facing)*recoil*.72);
 if(pose.heading>=3&&pose.heading<=5)c.scale(-1,1);
 const row=clockworkRows[pose.heading];
 if(pose.lean||pose.compression)c.transform(1,0,pose.lean||0,1+(pose.compression||0),0,0);
 c.drawImage(image,pose.frame*cell,row*cell,cell,cell,-side/2,-side*clockworkAnchor,side,side);
 if(pose.drive!==undefined)paintClockworkTracks(c,side,clockworkTrackRuns[def.name][row],pose.drive);
 if(pose.saw!==undefined)paintClockworkSaw(c,side,clockworkSawFaces[row],pose.saw);
 if(pose.rotor!==undefined){
   const [hx,hy]=clockworkRotorHubs[def.name][row];
   paintClockworkRotor(c,def.name,(hx/100-.5)*side,(hy/100-clockworkAnchor)*side,side,pose.rotor);
 }
 c.restore();return true;
}
