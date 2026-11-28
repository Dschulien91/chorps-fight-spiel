import {classicWidth} from './map-size.js';
import { manaBuilding, blockBuildingEffect, disableBuilding } from './extended-mechanics.js';
import { applyHealing, emitAbilityImpact, emitSpellTrail } from './combat-visuals.js';
import { status } from './abilities.js';
import { isFlying, isAirborne } from './flight.js';
const supportDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const supportNames=['Altar of Ruination','Tomes of Summoning','Binder','Aether Generator','Gilded Shrine of Law','Valiant Shrine','Chalice of Purity','Azure Barrier Generator','Crimson Barrier Generator','Dynamo Station','Elder of Marvels','Moonlit Clearing','Flurryveil Spring','Realm Chiller','Ritual Totem','Mythic Totem','Stormpaw Spire'];
export const activeStructures=(g,team,name)=>g.buildings.filter(b=>b.team===team&&b.hp>0&&b.enabled!==false&&b.buildLeft<=0&&!(b.disabledUntil>g.time)&&(!name||b.def.name===name));
export function supportSpawn(g,b,u){
 if(activeStructures(g,b.team,'Dynamo Station').some(v=>supportDistance(v,b)<180)){u.maxHP+=150;u.hp+=150;u.dynamo=true;status(g,u,'dynamo',{damage:1.2,armor:4},Infinity,b);emitAbilityImpact(g,u,'Power Spike');}
 if(!b.extraSpawn&&g.random()<Math.min(2,activeStructures(g,b.team,'Valiant Shrine').length)*.17)g.spawn({...b,extraSpawn:true},u.def);
}
export function supportDeath(g,u,source){
 if(activeStructures(g,u.team,'Binder').length){const list=g.liveUnits(u.team).filter(v=>v!==u&&supportDistance(v,u)<180);const amount=Math.min(125,4.25+4.25*g.buildings.filter(b=>b.hp>0&&b.owner===u.owner&&b.def.race==='Primordial'&&b.def.unitName).length);list.forEach(v=>applyHealing(g,v,amount/list.length,u));}
 if(!u.def.legendary&&!u.revived&&!u.illusion&&g.random()<.2*Math.min(2,activeStructures(g,u.team,'Gilded Shrine of Law').length)){g.pendingRevives??=[];g.pendingRevives.push({at:g.time+2,u});}
 if(u.def.wisp)for(const v of g.liveUnits(1-u.team).filter(v=>supportDistance(v,u)<100))g.hit(v,160,u,true);
}
export function supportAttacked(g,u,source,amount,spell){
 if(spell||amount<=0||u.type!=='unit')return;
 const shrine=activeStructures(g,u.team,'Moonlit Clearing').find(b=>b.charges>0);if(shrine){shrine.charges--;for(const v of g.liveUnits(u.team).filter(v=>supportDistance(v,u)<100)){applyHealing(g,v,175,shrine);v.mana=Math.min(v.def.mana||0,(v.mana||0)+50);status(g,v,'selene',{armor:6},6,shrine);}}
 if(source?.def?.range<=150&&amount>10){const spire=activeStructures(g,source.team,'Stormpaw Spire').find(b=>b.charges>0);if(spire){spire.charges--;emitAbilityImpact(g,u,'Storm Fist');for(const v of g.liveUnits(u.team).filter(v=>supportDistance(v,u)<100))g.hit(v,Math.max(75,Math.min(300,amount*2))*(isAirborne(g,v)?.5:1),spire,true);}}
}
export function supportWorldTick(g,dt){
 for(const r of g.pendingRevives||[])if(r.at<=g.time&&!r.done){const v=g.spawn(r.u,r.u.def);if(v){v.revived=true;r.done=true;emitAbilityImpact(g,v,'Radiant Benediction');}}
 g.pendingRevives=(g.pendingRevives||[]).filter(r=>!r.done);
 for(const b of g.buildings){const stations=activeStructures(g,b.team,'Dynamo Station');if(stations.some(v=>supportDistance(v,b)<180)){status(g,b,'dynamo',{armor:2},.1);b.disabledUntil=0;}}
 for(const orb of g.winterOrbs||[]){orb.x+=orb.vx*dt;orb.y+=orb.vy*dt;if(orb.y<0||orb.y>2200){orb.vy*=-1;orb.y=Math.max(0,Math.min(2200,orb.y));}const list=g.liveUnits(1-orb.source.team).filter(v=>supportDistance(v,orb)<130);for(const v of list)status(g,v,'winterSlow',{moveSpeed:.7,attackSpeed:.7},.2,orb.source);orb.next-=dt;if(orb.next<=0&&list.length){const v=g.pick(list),air=isAirborne(g,v);if(air)g.hit(v,125,orb.source,true);status(g,v,'winterIce',{stun:true,dot:air?0:15},air?8:15,orb.source);orb.next=2;}orb.left-=dt;}
 g.winterOrbs=(g.winterOrbs||[]).filter(v=>v.left>0&&v.x>=0&&v.x<=(g.worldWidth??classicWidth));
 for(const snow of g.snow||[])for(const v of g.liveUnits(snow.team).filter(v=>supportDistance(v,snow)<100))status(g,v,'snow',{damageTaken:.8},.2);
}
export function supportTick(g,b,dt){
 const name=b.def.name;if(!supportNames.includes(name))return false;
 if(['Tomes of Summoning','Mythic Totem'].includes(name))return false;
 b.cooldown-=dt;
 if(name==='Aether Generator'){const targets=activeStructures(g,b.team).filter(v=>v!==b&&manaBuilding(v)&&v.def.name!=='Aether Generator'&&!activeStructures(g,b.team,name).some(other=>other!==b&&other.tether===v.id));const target=targets.find(v=>v.id===b.tether)||(g.players[b.owner].ai?targets.sort((a,c)=>supportDistance(a,b)-supportDistance(c,b))[0]:null);if(target){b.tether=target.id;const generators=activeStructures(g,b.team,name).filter(v=>v.tether===target.id);if(generators[0]===b)target.cooldown-=dt*((target.def.race==='Primordial'?1/.7:1/.85)-1);}return true;}
 if(b.cooldown>0)return true;
 const foes=g.liveUnits(1-b.team),allies=g.liveUnits(b.team);
 if(name==='Moonlit Clearing'||name==='Stormpaw Spire'){b.charges=(b.charges||0)+1;b.cooldown=name==='Moonlit Clearing'?20:15;return true;}
 if(name==='Altar of Ruination'){const targets=[...g.buildings.filter(v=>v.hp>0&&v.team!==b.team&&(!v.def.legendary||g.random()<.05)),...g.castles.filter(v=>v.team!==b.team&&g.random()<.02)];const target=(g.random()<.5?targets.find(v=>v.id===b.lastInferno):null)||g.pick(targets);if(target){const hp=target.hp;g.hit(target,400,{...b,def:{...b.def,attackType:'Chaos'}});if(target.hp<hp)emitAbilityImpact(g,target,'Inferno Fist');if(disableBuilding(g,target,g.time+(g.time<600?360:1200),b))target.infernoVisualUntil=target.disabledUntil;status(g,target,'inferno',{dot:5},20,b);b.lastInferno=target.id;b.cooldown=40;}return true;}
 if(name==='Azure Barrier Generator'||name==='Crimson Barrier Generator'){const v=allies.find(v=>!v.barrier);if(v){v.barrier=name==='Azure Barrier Generator'?'azure':'crimson';status(g,v,'barrier',{armor:v.barrier==='azure'?2:4},Infinity,b);
   const spell=v.barrier==='azure'?'Azure Power Barrier':'Crimson Power Barrier';
   emitSpellTrail(g,b,v,spell);emitAbilityImpact(g,v,spell);b.cooldown=7;}return true;}
 if(name==='Ritual Totem'){const v=allies.find(v=>!v.clanBenediction);if(v){v.clanBenediction=1+Math.floor(g.random()*3);v.maxHP+=200;v.hp+=200;v.flatDamage=(v.flatDamage||0)+20;status(g,v,'clan',{armor:3,attackSpeed:1.2},Infinity,b);b.cooldown=10;}return true;}
 if(name==='Elder of Marvels'){if(g.units.length+6<=g.unitLimit){for(let i=0;i<6;i++)g.spawn(b,{id:'wisp',name:'Forest Wisp',race:b.def.race,hp:50,armor:0,armorType:'Unarmored',attackType:'Magic',min:8,max:12,range:400,cooldown:1.5,speed:300,regen:0,mana:0,manaRegen:0,targets:'all',abilities:'Vorläufige Angriffswerte',flying:true,wisp:true});b.cooldown=40;}return true;}
 if(name==='Chalice of Purity'){const c=g.pick(g.corpses);if(c){for(const v of foes.filter(v=>supportDistance(v,c)<84)){if(v.lastSanctification!==g.time){g.hit(v,150,b,true);v.lastSanctification=g.time;}v.revealedUntil=g.time+7;}g.corpses=g.corpses.filter(v=>supportDistance(v,c)>=84);b.cooldown=15;}return true;}
 if(name==='Flurryveil Spring'){const v=g.pick(g.spellTargets(b));if(v){g.snow??=[];g.snow.push({x:v.x,y:v.y,team:b.team,owner:b.id});b.cooldown=15;}return true;}
 if(name==='Realm Chiller'){g.winterOrbs??=[];for(const vy of [-80,0,80])g.winterOrbs.push({x:b.x,y:b.y,vx:b.team?-130:130,vy,left:40,next:0,source:b});b.cooldown=38;return true;}
 return true;
}
