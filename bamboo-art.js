import {isAirborne} from './flight.js';

const bambooUnits={
 'Wisepaw Monk':['wisepaw-monk',34,3.78,'jade-mist'],
 'Steelpaw Militia':['steelpaw-militia',37,3.76],
 'Mist Ship':['mist-ship',56,4.08,'mist-bolt'],
 'Steelpaw Warden':['steelpaw-warden',42,3.88],
 'Jadestone Elder':['jadestone-elder',42,3.80,'jade-disc'],
 'Aleblast Rock Hurler':['aleblast-rock-hurler',56,4.06,'barrel-shot'],
 'Wisepaw Soulwarden':['wisepaw-soulwarden',41,3.85,'jade-mist'],
 'Tipsy Alemaster':['tipsy-alemaster',46,4.02],
 'Resonstep Mystic':['resonstep-mystic',32,3.70,'ember-orb'],
 'Bamboo Dominion Builder':['bamboo-dominion-builder',31,3.69],
};
const bambooBuildings={
 'Reed Dojo':'reed-dojo','Ale Hut':'ale-hut','Mist Hangar':'mist-hangar','Brawling Tavern':'brawling-tavern',
 'Jadestone Shrine':'jadestone-shrine','Dominion Siege Workshop':'dominion-siege-workshop','Puff Tower':'puff-tower',
 'Wisepaw Sanctum':'wisepaw-sanctum','Temple of a Thousand Toasts':'temple-of-a-thousand-toasts',
 'Temple of the Drifting Ember':'temple-of-the-drifting-ember','Stormpaw Spire':'stormpaw-spire','Wilting Hall':'wilting-hall',
};
const bambooAssets={};
function bambooAsset(slug){return bambooAssets[slug]||'art/bamboo/'+slug+'.webp';}

const bambooSheets=new Map();
const bambooRows=[0,1,2,1,0,3,4,3];
const bambooFacing=yaw=>(Math.round(yaw/(Math.PI/4))+8)%8;
export function bambooSprites(def){return def?.race==='Bamboo Dominion'&&Object.hasOwn(bambooUnits,def.name);}
export function bambooReady(){return [...bambooSheets.values()].every(image=>image.complete);}
export function bambooArtwork(def){
 if(def?.race!=='Bamboo Dominion')return;
 const unit=bambooUnits[def.name];
 const building=def.name==='Heavenly Qi Tower'?(def.id===207?'heavenly-qi-tower-207':'heavenly-qi-tower-206'):bambooBuildings[def.name];
 const slug=unit?.[0]||building;
 return slug?bambooAsset(slug):undefined;
}
const bambooBodyRadii={
 'Wisepaw Monk':22,'Steelpaw Militia':23,'Mist Ship':32,'Steelpaw Warden':26,
 'Jadestone Elder':27,'Aleblast Rock Hurler':31,'Wisepaw Soulwarden':24,
 'Tipsy Alemaster':35,'Resonstep Mystic':22,'Bamboo Dominion Builder':19,
};
export function bambooBodyRadius(def){return bambooSprites(def)?bambooBodyRadii[def.name]:undefined;}
export function bambooScale(def){return bambooUnits[def.name]?.[2]??3.8;}
export function bambooStride(def){return bambooUnits[def.name]?.[1]??34;}
export function bambooAttackDuration(u){return Math.min(.46,Math.max(.20,(u.def.cooldown||1)*.71));}
export const bambooRelease=.18;
export function bambooPose(u,time){
 const attack=time-(u.visualAttackAt??-Infinity),cast=time-(u.visualCastAt??-Infinity);
 const move=time-(u.visualMoveAt??-Infinity),hurt=time-(u.visualHurtAt??-Infinity);
 const yaw=(u.visualInReach?u.visualTargetYaw:undefined)??(attack<move?u.visualAttackYaw:u.visualMoveYaw)??(u.team?Math.PI:0);
 const stopped=u.stunnedUntil>time||Object.values(u.statuses||{}).some(a=>a.stun&&a.until>time);
 const ship=u.def.name==='Mist Ship',flying=ship&&isAirborne({time},u);
 const pose={heading:bambooFacing(yaw),frame:0,lift:flying?.78+.045*Math.sin(time*5+u.id):0};
 const cycle=flying?time*1.38+u.id*.17:(u.visualTravel||0)/bambooStride(u.def);
 const duration=bambooAttackDuration(u);
 if(cast>=0&&cast<.46){
   pose.heading=bambooFacing(u.visualCastYaw??yaw);pose.frame=cast<bambooRelease?9:10;
 }else if(attack>=0&&attack<duration){
   pose.heading=bambooFacing(u.visualAttackYaw??yaw);pose.frame=attack<duration*.5?7:8;
   if(u.def.name==='Aleblast Rock Hurler'&&attack>duration/2)pose.recoil=.047*Math.sin(Math.PI*(attack-duration/2)/(duration/2));
 }else if(hurt>=0&&hurt<.14){
   pose.frame=11;
 }else if(!stopped&&(flying||move>=0&&move<.12)){
   pose.frame=1+Math.floor(cycle*6)%6;
   pose.lean=(ship?.008:.012)*Math.sin((cycle-.13)*Math.PI*2);
 }
 return pose;
}
export function bambooDeathPose(e){
 const elapsed=e.maxLife-e.life;
 return {heading:e.heading,frame:elapsed<.085?11:12,lift:e.airborne?.78*Math.max(0,1-elapsed/.32):0};
}
export function paintBamboo(c,def,x,y,r,pose,opacity){
 const slug=bambooUnits[def.name][0]+'-atlas';
 let img=bambooSheets.get(slug);
 if(!img){img=new Image();img.src=bambooAsset(slug);bambooSheets.set(slug,img);}
 if(!img.naturalWidth)return false;
 const cell=img.naturalHeight/5,side=r*bambooScale(def),lift=(pose.lift||0)*r;
 const angle=pose.heading*Math.PI/4,knock=(pose.recoil||0)*side;
 c.save();c.globalAlpha*=opacity;
 if(lift>1){c.fillStyle='#1a2b2172';c.beginPath();c.ellipse(x,y,r*.94,r*.30,0,0,Math.PI*2);c.fill();}
 c.translate(x-Math.cos(angle)*knock,y-lift-Math.sin(angle)*knock*.55);
 if(pose.heading>=3&&pose.heading<=5)c.scale(-1,1);
 if(pose.lean)c.transform(1,0,pose.lean,1,0,0);
 c.drawImage(img,pose.frame*cell,bambooRows[pose.heading]*cell,cell,cell,-side/2,-side*.74,side,side);
 c.restore();return true;
}
export function bambooWeapon(def){
 if(def?.race!=='Bamboo Dominion')return null;
 return bambooUnits[def.name]?.[3]||(def.name==='Puff Tower'?'puff-shell':null);
}
const bambooMuzzles={
 'Wisepaw Monk':[[75.8,32.8],[72.6,30.8],[69.6,32.8],[76.8,29.8],[60.7,33.8]],
 'Wisepaw Soulwarden':[[76.0,42.8],[77.8,46.6],[74.4,45.7],[81.9,43.3],[78.6,36.3]],
 'Jadestone Elder':[[102.0,40.6],[107.8,42.6],[106.9,46.0],[103.3,35.6],[101.5,32.8]],
 'Resonstep Mystic':[[76.5,40.9],[76.2,41.9],[55.3,46.8],[78.8,40.9],[56.5,34.3]],
 'Mist Ship':[[75.4,63.7],[71.6,73.4],[52.8,67.6],[70.1,54.7],[50.7,57.0]],
 'Aleblast Rock Hurler':[[83.9,23.3],[78.9,26.1],[65.1,25.3],[79.1,21.8],[59.9,21.3]],
};
const bambooCastMuzzles={
 'Mist Ship':[[77.0,57.3],[73.6,64.0],[48.3,66.3],[67.5,49.7],[46.2,53.5]],
 'Wisepaw Monk':[[62.5,19.9],[64.5,24.8],[63.0,24.9],[65.5,22.8],[58.2,23.8]],
 'Wisepaw Soulwarden':[[68.4,27.8],[68.1,27.2],[65.0,26.8],[69.0,25.3],[65.1,24.8]],
};
export function bambooOrigin(source,target,r,cast=false,time){
 if(source.def?.race!=='Bamboo Dominion')return source;
 if(source.type==='building')return {x:source.x,y:source.y-(source.def.name==='Heavenly Qi Tower'?32:24)};
 const heading=bambooFacing(Math.atan2(target.y-source.y,target.x-source.x));
 const points=(cast&&bambooCastMuzzles[source.def.name])||bambooMuzzles[source.def.name];
 const [px,py]=points?.[bambooRows[heading]]??[50,38];
 const sprite=r*bambooScale(source.def);
 return {
   x:source.x+(px/100-.5)*sprite*(heading>=3&&heading<=5?-1:1),
   y:source.y+(py/100-.74)*sprite-(source.def.name==='Mist Ship'?(Number.isFinite(time)?bambooPose(source,time).lift:source.grounded?0:.78)*r:0),
 };
}
