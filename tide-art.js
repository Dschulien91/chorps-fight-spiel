import {isAirborne} from './flight.js';

const tideUnits={
 'Fishkin Warrior':[20,33],'Fishkin Champion':[23,35],'Fishkin Cutthroat':[21,34],
 'Tidecaller Warden':[25,41],'Tidecaller Royal Warden':[27,43],'Tidecaller Sea Singer':[24,39,'conch'],
 'Bogglemuck':[23,32,'venom'],'Wyrmshell Tortoise':[33,57,'stone'],'Elder Manyhead':[37,58,'venom'],
 'Hydra':[30,48,'venom'],'Lesser Hydra':[22,36,'venom'],'Lobster':[17,25],
 'Winged Eel':[23,38,'current'],'Winged Undertow Eel':[29,44,'current'],'Tidecallers Builder':[18,30]
};
const tideStructures=new Set(['Fishkin Camp','Fishkin Village','Fishkin Fortress','Brood Grounds','Royal Brood Grounds','Tidecaller Spring','Oracle of Sea Singers','Bog Well','Scaled Pool','Many-Headed Fountain','Temple of Serpents','Temple of Undertow','Reef Statue','Old Ziggurat','Surf Warden']);
const tideAssets={};
const tideSlug=name=>name.toLowerCase().replaceAll(' ','-');
const tideAsset=slug=>tideAssets[slug]||('art/tidecallers/'+slug+'.webp');
export const tideRow=[0,1,2,1,0,3,4,3];
const tideCompass=yaw=>(Math.round(yaw/(Math.PI/4))+8)%8;
export const tideScale=3.64;
export const tideCastRelease=.18;
export function hasTideSprites(def){return def?.race==='Tidecallers'&&Object.hasOwn(tideUnits,def.name);}
export function tideArtwork(def){
 if(def?.race==='Tidecallers'&&(hasTideSprites(def)||tideStructures.has(def.name)))return tideAsset(tideSlug(def.name));
}
export function tideRadius(def){if(hasTideSprites(def))return tideUnits[def.name][0];}
export function tideWeapon(def){
 if(def?.race==='Tidecallers')return tideUnits[def.name]?.[2]||(def.name==='Surf Warden'?'surf':undefined);
}
export function tideDuration(u){return Math.max(.22,Math.min(.48,(u.def.cooldown||1)*.7));}
export function tidePose(u,time){
 const sinceAttack=time-(u.visualAttackAt??-Infinity),sinceCast=time-(u.visualCastAt??-Infinity);
 const yaw=(u.visualInReach?u.visualTargetYaw:undefined)??u.visualMoveYaw??u.visualAttackYaw??(u.team?Math.PI:0);
 const pose={heading:tideCompass(yaw),frame:0,lift:0};
 const flying=isAirborne({time},u),cycle=flying?time*1.22+u.id*.13:(u.visualTravel||0)/tideUnits[u.def.name][1];
 if(flying)pose.lift=.73+.05*Math.sin(cycle*Math.PI*2);
 if(sinceCast>=0&&sinceCast<.46){
   pose.heading=tideCompass(u.visualCastYaw??yaw);pose.frame=sinceCast<tideCastRelease?9:10;
 }else if(sinceAttack>=0&&sinceAttack<tideDuration(u)){
   pose.heading=tideCompass(u.visualAttackYaw??yaw);pose.frame=sinceAttack<tideDuration(u)*.5?7:8;
 }else if(time-(u.visualHurtAt??-Infinity)<.14){pose.frame=11;}
 else if(!(u.stunnedUntil>time)&&!Object.values(u.statuses||{}).some(s=>s.stun&&s.until>time)&&(flying||time-(u.visualMoveAt??-Infinity)<.12))pose.frame=1+Math.floor(cycle*6)%6;
 return pose;
}
export function tideDeathPose(e){const age=e.maxLife-e.life;return {heading:e.heading,frame:age<.12?11:12,lift:e.airborne?.73*Math.max(0,1-age/.30):0};}
const tideSheets=new Map();
export function tideReady(){return [...tideSheets.values()].every(i=>i.complete);}
export function paintTide(c,def,x,y,r,pose,opacity=1){
 let img=tideSheets.get(def.name);
 if(!img){img=new Image();img.src=tideAsset(tideSlug(def.name)+'-atlas');tideSheets.set(def.name,img);}
 if(!img.naturalWidth)return false;
 const cell=img.naturalHeight/5,side=r*tideScale,lift=(pose.lift||0)*r;
 c.save();c.globalAlpha*=opacity;
 if(lift>1){c.beginPath();c.ellipse(x,y,r*.86,r*.24,0,0,Math.PI*2);c.fillStyle='#14313365';c.fill();}
 c.translate(x,y-lift);
 if(pose.heading>=3&&pose.heading<=5)c.scale(-1,1);
 c.drawImage(img,pose.frame*cell,tideRow[pose.heading]*cell,cell,cell,-side/2,-side*142/192,side,side);c.restore();return true;
}
const tideMuzzles={
 'Elder Manyhead':[[81,43],[82,43],[45,45],[84,39],[45,26]],Hydra:[[73,28],[85,35],[46,33],[70,26],[65,20]],
 'Lesser Hydra':[[83,43],[77,51],[72,53],[78,35],[62,28]],Bogglemuck:[[77,32],[73,42],[50,41],[78,32],[49,26]],
 'Wyrmshell Tortoise':[[86,42],[82,46],[51,47],[86,31],[70,18]],'Tidecaller Sea Singer':[[84,33],[82,35],[67,39],[83,30],[80,27]],
 'Winged Eel':[[79,50],[79,59],[51,58],[80,28],[48,30]],'Winged Undertow Eel':[[77,49],[79,55],[52,52],[77,44],[51,22]]
};
export function tideOrigin(source,target,r,time){
 if(source.type==='building')return {x:source.x,y:source.y-34};
 const h=tideCompass(Math.atan2(target.y-source.y,target.x-source.x));
 const [px,py]=tideMuzzles[source.def.name]?.[tideRow[h]]??[50,35];
 const size=r*tideScale;
 return {x:source.x+(px/100-.5)*size*(h>=3&&h<=5?-1:1),y:source.y+(py/100-142/192)*size-tidePose(source,time).lift*r};
}
export const tideAbilityNames=['Mythic Ward','Toxic Spit','Ghastly Brood','Groundquake','Recovery Aura','Rock Smash','Spikeshell','Gorging Frenzy','Gooey','Fork-Spear Assault','Cleanse','Summon Crayfish','Enthralling Chant','Tidal Wall','Sweeping Exhale','Tide Rush'];
export function tideAbilityIcon(a){
 if(a?.race==='Tidecallers'&&tideAbilityNames.includes(a.name))return tideAsset('skill-'+tideSlug(a.name));
}
