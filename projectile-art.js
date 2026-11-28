import {tideDuration,tideWeapon,tideOrigin,hasTideSprites} from './tide-art.js';
import {blightedSprites,blightedWeapon,blightedOrigin,blightedRelease} from './blighted-art.js';
import {bambooAttackDuration,bambooOrigin,bambooSprites,bambooWeapon} from './bamboo-art.js';
import { isAirborne } from './flight.js';
import { frostAttackDuration } from './frostmark-sprites.js';
import { havocGroundAnchor, havocSpriteScale } from './havoc-art.js';
import {clockworkBuildingMuzzles} from './clockwork-assets.js';
import {clockworkAnchor,clockworkScale,clockworkMuzzle,hasClockworkSprites} from './clockwork-art.js';
import { unitGroundScale } from './map-size.js';
import { unitVisualRadius } from './unit-art.js';
import { unitHeading, unitPose, sunbornAttackRelease, sunbornSpriteScale } from './unit-sprites.js';

// Attachment points on the release pose, as percentages of each atlas cell.
// The atlas rows face east, southeast, south, northeast and north, respectively.
const sunbornMuzzles={
 Bowman:[[66,30],[67,37],[63,35],[68,26],[63,26]],
 'Master Bowman':[[77,37],[73,37],[72,34],[75,31],[33,32]],
 'Sanguine Reaver':[[71,40],[76,45],[74,34],[79,27],[78,18]],
 'Sunhawk Rider':[[78,43],[82,32],[78,36],[76,33],[82,24]],
 'Bolt Thrower':[[84,45],[84,44],[50,47],[82,28],[51,30]],
 Spellweaver:[[80,23],[74,25],[69,24],[77,24],[79,24]],
 Magus:[[81,30],[79,32],[69,29],[82,25],[77,17]]
};
const frostMuzzles={
 'Furious Rimegiant':[[79,34],[78,33],[83,31],[69,25],[65,22]],
 'Cobalt Drake':[[67,48],[67,54],[49,57],[67,46],[48,34]],
 Rimegiant:[[78,45],[72,42],[58,40],[71,20],[71,20]],
 'Snow Empress':[[84,28],[84,24],[78,28],[86,15],[84,20]],
 'Snow Troll Dusk Priest':[[77,39],[78,48],[47,61],[77,18],[66,30]],
 'Snow Troll Hexdoctor':[[85,44],[82,73],[82,29],[89,27],[83,33]]
};
const havocMuzzles={
 'Spine Fiend':[[68,42],[64,37],[59,38],[68,34],[65,31]],
 'Cinder Wyrm':[[71,51],[70,55],[52,47],[67,34],[53,21]],
 Goatfiend:[[70,39],[62,41],[55,47],[69,39],[74,28]],
 Temptress:[[80,32],[78,26],[75,24],[77,23],[79,18]],
 'The Pair':[[76,62],[70,63],[59,64],[75,65],[78,63]]
};
const structureMuzzles={'Mystic Tower':-26,'City of Sorcery':-28,'Obelisk of Radiance':-57,'Frozen Tower':-34};
const muzzleRows=[0,1,2,1,0,3,4,3];
const projectileRadii=new WeakMap();

function muzzleFor(def){
 if(def?.race==='Sunborn')return Object.hasOwn(sunbornMuzzles,def.name)?sunbornMuzzles[def.name]:null;
 if(def?.race==='Frostmark')return Object.hasOwn(frostMuzzles,def.name)?frostMuzzles[def.name]:null;
 if(def?.race==='Havoc')return Object.hasOwn(havocMuzzles,def.name)?havocMuzzles[def.name]:null;
 return null;
}
export function projectileReleaseDelay(source){
 if(source.type==='unit'&&tideWeapon(source.def))return tideDuration(source)*.5;
 if(source.type==='unit'&&blightedWeapon(source.def))return blightedRelease;
 if(source.type==='unit'&&bambooWeapon(source.def))return bambooAttackDuration(source)*.5;
 if(source.type!=='unit'||(!muzzleFor(source.def)&&!clockworkMuzzle(source.def,0)))return 0;
 return source.def.race==='Sunborn'?sunbornAttackRelease:frostAttackDuration(source)*.5;
}
function projectileRadius(unit){
 if(!projectileRadii.has(unit.def))projectileRadii.set(unit.def,unitVisualRadius(unit.def));
 return projectileRadii.get(unit.def);
}
function projectileFlightLift(unit,time){
 if(['Sunhawk Rider','Cinder Wyrm','Whirlwing','Rotorcraft','Mist Ship','Winged Eel','Winged Undertow Eel','Ghost of Sorrow','Gloom Drake','Abyssal Drake'].includes(unit.def.name))return unitPose(unit,time).lift||0;
 // Field-kit fliers have an illustrated airborne silhouette.
 return isAirborne({time},unit)&&unit.def.race!=='Frostmark'?.18:0;
}
function projectileBodyHeight(unit,map,time){
 if(unit.type==='castle')return -48;
 if(unit.type==='building')return -18;
 if(unit.type!=='unit'||!unit.def||unit.statuses?.hex?.until>time)return 0;
 if(hasClockworkSprites(unit.def)){
   const flight=projectileFlightLift(unit,time);
   const height=/Tank|Minelayer|Sawrig/.test(unit.def.name)?.9:1.15;
   return -projectileRadius(unit)*unitGroundScale(map,unit.x,unit.y)*(height+flight);
 }
 const height=unit.def.name==='Bolt Thrower'?.72:1.1;
 const scale=unit.def.race==='Sunborn'?sunbornSpriteScale/4.25:
   unit.def.name==='Brimstone Colossus'?havocSpriteScale(unit.def)/3.75:1;
 return -projectileRadius(unit)*unitGroundScale(map,unit.x,unit.y)*(height*scale+projectileFlightLift(unit,time));
}

function projectileHeight3D(entity,time,atImpact){
 if(entity.type==='castle')return atImpact?72:85;
 if(entity.type==='building')return atImpact?34:65;
 if(entity.type==='worker')return 18;
 if(entity.type!=='unit'||!entity.def)return 0;
 const {name}=entity.def;
 const scale=Math.max(.55,projectileRadius(entity)/22);
 const base=isAirborne({time},entity)?90:5;
 if(/Wolf|Grizzly|Tuskataur|Drake|Wyrm|Wyvern|Dragon/.test(name))return base+(atImpact?22:28)*scale;
 return base+(atImpact?35:/Priest|Hexdoctor/.test(name)?65:52)*scale;
}
export function projectilePlacement(source,target,game,delay=0,fromImpact=false,clockworkCast=false){
 const time=(game?.time??0)+delay,map=game?.options?.map;
 const yaw=Math.atan2(target.y-source.y,target.x-source.x);
 const muzzle=muzzleFor(source.def);
 const clockworkHeading=unitHeading(yaw),mechanism=clockworkMuzzle(source.def,clockworkHeading,clockworkCast);
 let dx=0,dy=0;
 if(fromImpact)dy=projectileBodyHeight(source,map,time);
 else if(source.def?.race==='Tidecallers'&&(source.type==='building'||hasTideSprites(source.def))){
   const r=projectileRadius(source)*unitGroundScale(map,source.x,source.y);
   const origin=tideOrigin(source,target,r,time);
   dx=origin.x-source.x;dy=origin.y-source.y;
 }
 else if(source.def?.race==='Blighted'&&(source.type==='building'||blightedSprites(source.def))){
   const radius=projectileRadius(source)*unitGroundScale(map,source.x,source.y);
   const origin=blightedOrigin(source,target,radius,time);
   dx=origin.x-source.x;dy=origin.y-source.y;
 }
 else if(source.def?.race==='Bamboo Dominion'&&(source.type==='building'||bambooSprites(source.def))){
   const r=projectileRadius(source)*unitGroundScale(map,source.x,source.y);
   const origin=bambooOrigin(source,target,r,clockworkCast,time);
   dx=origin.x-source.x;dy=origin.y-source.y;
 }
 else if(source.type==='castle')dy=-72;
 else if(source.type==='worker')dy=-16;
 else if(source.type==='building'){
   const mounted=source.def?.race==='Clockwork'&&clockworkBuildingMuzzles[source.def.name];
   if(mounted){dx=mounted[0]-50;dy=mounted[1]-61;}
   else dy=structureMuzzles[source.def?.name]??-30;
 }
 else if(source.type==='unit'&&source.def){
   const r=projectileRadius(source)*unitGroundScale(map,source.x,source.y);
   const lift=projectileFlightLift(source,time);
   if(mechanism){
     const mirror=clockworkHeading>=3&&clockworkHeading<=5?-1:1;
     const side=r*clockworkScale(source.def),[x,y]=mechanism;
     dx=(x/100-.5)*side*mirror;
     dy=(y/100-clockworkAnchor)*side-lift*r;
   }else if(muzzle){
     const sunborn=source.def.race==='Sunborn',heading=unitHeading(yaw);
     const [x,y]=muzzle[muzzleRows[heading]],mirror=heading>=3&&heading<=5?-1:1;
     const havoc=source.def.race==='Havoc';
     const side=r*(havoc?havocSpriteScale(source.def):sunborn?sunbornSpriteScale:3.55);
     const ground=havoc?havocGroundAnchor:sunborn?109/128:.74;
     const recoil=source.def.name==='Bolt Thrower'&&source.visualAttackAt===game?.time?-.52*r:0;
     dx=(x/100-.5)*side*mirror+Math.cos(heading*Math.PI/4)*recoil;
     dy=(y/100-ground)*side-lift*r+Math.sin(heading*Math.PI/4)*recoil;
   }else{
     // Approximately three quarters of the visible figure height.
     dx=Math.cos(yaw)*r*.40;
     dy=-r*(1.27+lift)+Math.sin(yaw)*r*.22;
   }
 }
 return {launchX:source.x+dx,launchY:source.y+dy,impactY:target.y+projectileBodyHeight(target,map,time),
   launchZ:projectileHeight3D(source,time,fromImpact),impactZ:projectileHeight3D(target,time,true)};
}

// World coordinates remain on the ground for visibility and culling.
export function paintedProjectile(effect,heightFactor=0){
 if(effect.launchX===undefined)return effect;
 if(heightFactor)return {...effect,y:effect.y-effect.launchZ*heightFactor,ty:effect.ty-effect.impactZ*heightFactor};
 return {...effect,x:effect.launchX,y:effect.launchY,ty:effect.impactY};
}

