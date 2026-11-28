import {classicWidth} from './map-size.js';
import { weaponEffect } from './battle-animation.js';
import {isFlying,isAirborne} from './flight.js';
export const hasPerk=(g,u,name)=>g.players?.[u.owner]?.perk===name;
const perkAir=(g,u)=>u.type==='unit'&&isAirborne(g,u);
export function initializePerk(g,p){
 p.inventory=[];p.shopRestock={};p.worker=g.options.workers===false?null:{id:'worker'+p.id,type:'worker',owner:p.id,team:p.team,hp:1,maxHP:1,invulnerable:true,def:{name:p.race+' Builder',race:p.race},x:g.castles[p.team].x+(p.team?-330:330),y:600+p.id%4*110,lane:'north',blinkReady:0};
 if(p.perk==='Mistrunner')for(let i=0;i<4;i++)p.inventory.push({id:g.nextId++,key:'fog'});
 if(p.perk==='Spireless')p.inventory.push({id:g.nextId++,key:'spire'});
 if(p.perk==='Winged Companion')for(const minutes of [10,7.5,5,2.5,2,1])p.inventory.push({id:g.nextId++,key:'seed',until:minutes*60});
}
export function perkSpawn(g,u,b){
 const p=g.players?.[u.owner];if(!p?.perk)return;
 let hp=1,damage=1;const trained=b.type==='building'&&b.def?.unitName;
 if(p.perk==='Rampart Stride')hp=1.12;
 if(p.perk==='Crystal Ballista')hp=.8;
 if(p.perk==='Extended Ranks'&&u.def.range>150&&!isFlying(u.def)){hp=.9;u.def={...u.def,range:u.def.range+90,perkBaseRange:u.def.range,perkBaseSecond:u.def.second,second:(u.def.second||'').replace(/Reichweite (\d+)/g,(_,n)=>'Reichweite '+(Number(n)+90))};}
 if(p.perk==='Workshop Blessing'&&trained){hp=damage=.95;if(p.workshop===b.id){const bonus=.15+Math.min(.4,Math.floor(g.time/300)*.05);hp+=bonus;damage+=bonus;}}
 u.maxHP*=hp;u.hp=u.maxHP;u.perkDamage=damage;
 if(p.perk==='Mystic Surge')u.mana=u.def.mana||0;
}
export function perkModifiers(g,u,out){
 const p=g.players?.[u.owner];if(u.type!=='unit'||!p)return out;
 if(p.perk==='Rampart Stride'){out.attackSpeed*=.93;out.moveSpeed*=.93;}
 if(p.perk==='Vanguard Front')out.armor+=(p.team?u.x<(g.worldWidth??classicWidth)-1800:u.x>1800)?3:-2;
 if(p.perk==='Full Throttle'&&p.throttle)out.attackSpeed*=1.1+((p.throttlePenalty||.1)-.1)/.35*.3;
 if(p.perk==='Wild Bloom'&&!u.caged)out.regen+=7;
 return out;
}
export function perkDamage(g,source,target,amount,spell){
 const p=g.players[source?.owner];if(!p)return amount;
 if(source.type==='unit'&&!spell){amount*=source.perkDamage??1;
  if(p.perk==='Siegebreaker Creed')amount*=target.type!=='unit'?1.2:perkAir(g,target)?.75:1;
  if(p.perk==='Mistrunner'&&target.type!=='unit')amount*=.85;
  if(p.perk==='Crystal Ballista')amount*=1+.5*(1-Math.max(0,source.hp)/source.maxHP);
  if(p.perk==='Wild Bloom'&&!source.caged)amount*=.9;
  if(p.perk==='Ascendant Swords')amount=Math.max(0,amount-15)+(['Unarmored','Divine','Hero'].includes(target.def?.armorType)?45:0);
 }
 if(p.perk==='Heavenward Watch')amount*=perkAir(g,target)?1.5:.9;
 if(spell&&p.perk==='Prison Mastery'&&target.type==='unit')amount*=target.caged?1.35:.85;
 if(spell&&p.perk==="Sorcery's Edge")amount*=1.15;
 return amount;
}
export function perkIncoming(g,target,amount,spell){
 const p=g.players[target.owner];if(!p)return amount;
 if(spell&&p.perk==="Sorcery's Edge")amount*=1.15;
 if(spell&&p.perk==='Gilded Mail'&&target.type==='unit'&&target.caged)amount*=.7;
 if(p.perk==='Aether Barrier'&&target.type==='unit'&&target.def.mana>0){const absorb=Math.min(amount*.75,(target.mana??target.def.mana)*3);target.mana=Math.max(0,(target.mana??target.def.mana)-absorb/3);amount-=absorb;}
 return amount;
}
export function perkManaRegen(g,b){const p=g.players[b.owner];return p?.perk==='Mystic Surge'?-.2:p?.perk==='Sorcery Blessing'?(p.sorcery===b.id?.3:-.05):0;}
export function perkBuildingMana(g,b,dt){const p=g.players[b.owner];if(!p||!b.maxMana)return;if(p.perk==='Mystic Surge')b.mana=Math.max(0,b.mana-.2*dt);if(p.perk==='Sorcery Blessing')b.mana=Math.max(0,Math.min(b.maxMana,b.mana+(p.sorcery===b.id?.3:-.05)*dt));}
export function tickPerks(g,dt){
 for(const p of g.players){
  if(p.perk==='Full Throttle'){
   const before=p.throttlePenalty||0;p.throttlePenalty=p.throttle?Math.min(.45,Math.max(.1,before)+dt*.05/15):Math.max(0,before-dt*.05/15);
   // Accrue the income reduction every second, then settle on the income tick.
   p.throttleDebt=(p.throttleDebt||0)+g.netIncome(p)*p.throttlePenalty*dt/10;
  }
  const perch=p.worker||g.castles[p.team];
  if(p.perk==='Winged Companion'&&(p.birdAt||0)<=g.time){const target=g.liveUnits(1-p.team).filter(u=>g.view(p.id).visible(u)&&Math.hypot(u.x-perch.x,u.y-perch.y)<300).sort((a,b)=>Math.hypot(a.x-perch.x,a.y-perch.y)-Math.hypot(b.x-perch.x,b.y-perch.y))[0];if(target){g.hit(target,24+12*Math.floor(g.time/300),{owner:p.id,team:p.team,x:perch.x,y:perch.y,attackType:'Pierce'},false,false,false);g.effects.push(weaponEffect({...perch,team:p.team},target,'Pierce',true,g));p.birdAt=g.time+1;}}
 }
 for(const u of g.units)if(u.hp>0&&hasPerk(g,u,'Gilded Mail')){
  const base=u.maxHP-(u.cageHPBonus||0),bonus=u.caged?base*.1:0,next=base+bonus;
  if(next!==u.maxHP){u.hp*=next/u.maxHP;u.maxHP=next;}
  u.cageHPBonus=bonus;u.cageHPFactor=u.caged?1.1:1;
 }
}
