import {tideCastRelease} from './tide-art.js';
import {classicWidth} from './map-size.js';
import {hasUnitSprites,hasSunbornSprites} from './unit-sprites.js';
import {bambooRelease} from './bamboo-art.js';
import {clockworkCastRelease} from './clockwork-art.js';
import {havocCastRelease} from './havoc-art.js';
import {perkModifiers,hasPerk} from './perks.js';
import { blockBuildingEffect, clearEffects, removePositiveEffects, mechanical, inCone, extraAttack, extraReaction, disableBuilding } from './extended-mechanics.js';
import { emitStatus, emitSpellTrail, emitAbilityImpact, applyHealing } from './combat-visuals.js';
import { DATA } from './data.js';
import { isFlying, isAirborne, attackProfile, unitAttackReach } from './flight.js';
const abilityRows=new Map();
for(const a of DATA.abilities){const key=a.race+'|'+a.owner;if(!abilityRows.has(key))abilityRows.set(key,[]);abilityRows.get(key).push(a);}
const noAbilities=Object.freeze([]);
const rowsByDefinition=new WeakMap();
export function abilitiesOf(u){
 if(!u||u.illusion||u.def?.suppressAbilities)return noAbilities;
 if(u.extraAbilities)return u.extraAbilities;
 const def=u.def;
 if(!def)return noAbilities;
 let entry=rowsByDefinition.get(def);
 if(!entry||entry.name!==def.name||entry.race!==def.race){
   entry={name:def.name,race:def.race,rows:abilityRows.get(def.race+'|'+def.name)||noAbilities};
   rowsByDefinition.set(def,entry);
 }
 return entry.rows;
}
const adist=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2);
const anum=(s,re,fallback=0)=>Number(s.match(re)?.[1]??fallback);
export function status(g,u,key,values,duration,source=null){
  if(u.invulnerable)return;
  if(source&&source.team!==u.team&&blockBuildingEffect(g,u,source))return;
  if(source&&source.team!==u.team&&abilitiesOf(u).some(a=>a.name==='Phantom'))duration*=.5;
  emitStatus(g,u,key,values,source);
  u.statuses??={};u.statuses[key]={...values,until:g.time+duration,started:g.time,source};
}
export function modifiers(g,u){
 const out={armor:0,damage:1,damageTaken:1,attackSpeed:1,moveSpeed:1,regen:0,miss:0,stun:false,root:false,grounded:false,ethereal:false};
 for(const key in u.statuses){
   const s=u.statuses[key];if(s.until<=g.time)continue;
   out.armor+=s.armor||0;out.regen+=s.regen||0;
   if(s.decay){
     const remaining=Math.max(0,(s.until-g.time)/(s.until-s.started));
     for(const field of ['damage','damageTaken','attackSpeed','moveSpeed'])out[field]*=1+((s[field]??1)-1)*remaining;
   }else{
     out.damage*=s.damage??1;out.damageTaken*=s.damageTaken??1;
     out.moveSpeed*=s.moveSpeed??1;out.attackSpeed*=s.attackSpeed??1;
   }
   out.miss=Math.max(out.miss,s.miss||0);
   out.stun||=!!s.stun;out.root||=!!s.root;out.grounded||=!!s.grounded;out.ethereal||=!!s.ethereal;
 }
 if(u.graniteUntil>g.time)out.armor+=8;
 return perkModifiers(g,u,out);
}
export function abilityTick(g,u,dt){
 u.mana=Math.min(u.def.mana||0,(u.mana??u.def.mana??0)+((u.def.manaRegen||0)+(!u.damageMana&&hasPerk(g,u,'Mystic Surge')?.7:0))*dt);
 for(const [key,s] of Object.entries(u.statuses||{})){
   const active=Math.max(0,Math.min(dt,s.until-(g.time-dt)));
   if(s.dot&&active)g.hit(u,s.dot*active,s.source,true);
   if(s.regen&&active)applyHealing(g,u,s.regen*active,s.source);
   if(s.until<=g.time)delete u.statuses[key];
 }
 const state=modifiers(g,u);u.grounded=state.grounded;
 if(u.hp<=0||u.stunnedUntil>g.time||state.stun)return;
 const rows=abilitiesOf(u);
 if(!rows.some(a=>a.cooldown>0&&activeAbilityNames.has(a.name)&&(u.abilityTimers?.[a.name]||0)<=g.time&&(u.mana||0)>=(a.mana||0)))return;
 if(g.units.length>=650){
   if(u.nextCastCheck>g.time)return;
   u.nextCastCheck=g.time+.12+(u.id%7)*.014;
 }
 const wind=u.def.name==='Lord Of Primals'?g.liveUnits(u.team).filter(v=>v.owner===u.owner&&v.def.name.includes('Gale')).length:0;const spellRange=Math.max(180,unitAttackReach(u.def.range)+16)*(u.def.name==='Lord Of Primals'?1+Math.min(1,.5*wind):1);
 const enemyPool=g.nearbyUnits?g.nearbyUnits(u,spellRange,1-u.team):g.liveUnits(1-u.team).filter(v=>adist(u,v)<=spellRange);
 let spellSight;
 const candidates=enemyPool.filter(v=>spellRange<=310||adist(u,v)<=310?g.localVisible(u,v):(spellSight??=g.view(u.owner)).visible(v));
 let allyList;
 const getAllies=()=>allyList??=(g.nearbyUnits?g.nearbyUnits(u,180,u.team):g.liveUnits(u.team).filter(v=>adist(u,v)<180));
 const injured=()=>getAllies().filter(v=>v.hp<v.maxHP).sort((a,b)=>a.hp/a.maxHP-b.hp/b.maxHP);
 const mostInjured=()=>{
   let best=null,ratio=1;
   for(const v of getAllies()){const value=v.hp/v.maxHP;if(value<ratio){ratio=value;best=v;}}
   return best;
 };
 const heal=(v,n)=>applyHealing(g,v,n,u);
 const damage=(v,n)=>g.hit(v,n,u,true);
 u.abilityTimers??={};
 for(const a of abilitiesOf(u)){
  if(u.hp<=0)break;
  if(!(a.cooldown>0)||!activeAbilityNames.has(a.name)||(u.abilityTimers[a.name]||0)>g.time||(u.mana||0)<(a.mana||0))continue;
  const foes=candidates.filter(v=>v.hp>0);
  const target=g.pick(foes);
  let used=false,visualTarget=target;const text=a.text;
  const debuff=(v,data,duration)=>status(g,v,a.name,data,duration,u);
  const previousVisual=g.visualAbility;
  g.visualAbility={source:u,name:a.name};
  switch(a.name){
   case 'Divine Grace':case 'Endless Pilgrimage':{const list=g.corpses.filter(c=>c.unit&&c.unit.team===u.team&&!c.unit.def.legendary&&adist(c,u)<180).slice(0,a.name==='Divine Grace'?3:1);for(const c of list){const v=g.spawn(c.unit,c.unit.def);if(v){v.revived=true;g.corpses.splice(g.corpses.indexOf(c),1);used=true;}}if(used&&a.name==='Divine Grace')for(const v of getAllies()){heal(v,50);v.mana=Math.min(v.def.mana||0,(v.mana||0)+50);debuff(v,{damage:1.2,armor:3},7);}break;}
   case 'Summon Crayfish':case "Woodland's Help":case "Woodland's Ward":case "Hag's Circle":{
    if(!target)break;const lobster=a.name==='Summon Crayfish',harpy=a.name==="Hag's Circle",trees=a.name==="Woodland's Ward",count=harpy?7:trees?5:2;
    if(g.units.length+count>g.unitLimit)break;
    for(let i=0;i<count;i++){const def={id:'summoned-'+a.name,race:u.def.race,name:harpy?'Circle Harpy':lobster?'Lobster':'Treant',hp:harpy?150:lobster?390:400,min:harpy?144:lobster?20:25,max:harpy?144:lobster?30:35,attackType:harpy?'Spells':'Normal',armorType:lobster?'Heavy':'Medium',armor:2,range:harpy?450:100,targets:harpy?'all':'melee ground',cooldown:1.5,speed:270,regen:0,mana:0,manaRegen:0,abilities:'VorlÃƒÂ¤ufige BeschwÃƒÂ¶rungswerte',flying:harpy,harpy,lobster};const v=g.spawn(u,def);if(v){v.summoned=true;v.x=u.x+Math.cos(i*Math.PI*2/count)*45;v.y=u.y+Math.sin(i*Math.PI*2/count)*45;if(lobster)emitAbilityImpact(g,v,'Summon Crayfish');if(harpy)v.expiresAt=g.time+15;if(trees){status(g,v,'tree-growth',{stun:true},3,u);g.moveBlockers?.push(v);}}}
    used=true;break;}
   case 'Thunder Wave':case 'Rime Salvo':{if(!target)break;const own=g.liveUnits(u.team).filter(v=>v.owner===u.owner);const count=word=>own.filter(v=>v.def.name.includes(word)).length;const rime=a.name==='Rime Salvo',missiles=rime?5+2*count('Tide'):Math.floor(2+.33*count('Thunder')),amount=rime?Math.min(450,225+75*count('Stone')):Math.min(300,75+75*count('Flame'));for(let i=0;i<missiles;i++){const v=foes[i%foes.length];damage(v,amount);if(rime)for(const w of foes.filter(w=>adist(w,v)<100)){if(w!==v)damage(w,75);debuff(w,{moveSpeed:.7,attackSpeed:.7},6);}}used=true;break;}
   case 'Thunderous Bellow':if(target){getAllies().forEach(v=>debuff(v,{damage:1.25},20));used=true;}break;
   case 'Enthrall':if(target){debuff(target,{miss:.35},45);if(target.statuses?.[a.name]?.started===g.time)emitSpellTrail(g,u,target,a.name,u.def.race==='Havoc'?havocCastRelease:0);used=true;}break;
   case 'Spectral Wails':if(target){debuff(target,{moveSpeed:.7,attackSpeed:.7},35);used=true;}break;
   case 'Pixie Flame':if(target){debuff(target,{armor:-6},30);if(target.statuses?.[a.name]?.started===g.time)emitSpellTrail(g,u,target,a.name,.14);used=true;}break;
   case 'Quake Stomp': {
    const nearby=foes.filter(v=>adist(u,v)<100);
    nearby.forEach(v=>{const n=Math.min(v.mana||0,100);v.mana-=n;g.hit(v,n,{...u,def:{...u.def,attackType:'Chaos'}});debuff(v,{moveSpeed:.5,attackSpeed:.5},5);});
    used=nearby.length>0;
    break;
   }
   case 'Drain Life Force':if(target){const hp=target.hp;damage(target,75);heal(u,Math.min(hp,hp-target.hp));used=true;}break;
   case 'Mend':case "Wilds' Caress":{const v=mostInjured();if(v){heal(v,anum(text,/Restores ([\d.]+) hp/));if(a.name==="Wilds' Caress")u.permanentCastCounter=(u.permanentCastCounter||0)+1,status(g,v,`${a.name}-${u.id}-${u.permanentCastCounter}`,{armor:anum(text,/gives ([\d.]+) armor/)},Infinity,u);used=true;}break;}
   case 'Renewal':{const v=mostInjured();if(v){debuff(v,{regen:anum(text,/Restores ([\d.]+) hp/)/10},10);used=true;}break;}
   case 'Benediction':case 'Seer Blessing':case 'Icy Ward':{const v=getAllies().find(v=>v.hp>0&&(target||v.hp<v.maxHP)&&!(v.statuses?.[a.name]?.until>g.time));if(v){visualTarget=v;const duration=anum(text,/for ([\d.]+)s/,10);heal(v,anum(text,/Restores ([\d.]+) hp/));debuff(v,{armor:anum(text,/([\d.]+) armor/),regen:anum(text,/([\d.]+) hp\/s/),damage:1+anum(text,/([\d.]+)% damage/)/100},duration);if(/100 max hp/.test(text)&&!v.lightswornHP){v.lightswornHP=true;v.maxHP+=100;v.hp+=100;}used=true;}break;}
   case 'Mending Wave':{const list=injured().slice(0,anum(text,/to (\d+) allies/,2));const base=anum(text,/Restores (\d+) hp/),decay=1-anum(text,/restores (\d+)% less/)/100;let previous=u;if(list.length)visualTarget=list[0];list.forEach((v,i)=>{if(heal(v,base*decay**i)>0){emitSpellTrail(g,previous,v,a.name,.14+i*.08,previous!==u);emitAbilityImpact(g,v,a.name);previous=v;}});used=!!list.length;break;}
   case 'Mending Mist':{const v=mostInjured();if(v){visualTarget=v;let budget=anum(text,/exceed (\d+)/);const main=anum(text,/restore (\d+) hp/),other=anum(text,/and (\d+) hp/);for(const w of [v,...getAllies().filter(w=>w!==v&&adist(w,v)<100)]){const n=Math.min(budget,w.maxHP-w.hp,w===v?main:other);if(n>0){emitSpellTrail(g,u,w,a.name,bambooRelease);emitAbilityImpact(g,w,a.name);}heal(w,n);budget-=n;}used=true;}break;}
   case 'Silk Net':case 'Snare':{const list=foes.filter(v=>a.name==='Silk Net'||isAirborne(g,v)).slice(0,anum(text,/(?:at|net at) (\d+) flying/,1));list.forEach(v=>debuff(v,{root:true,grounded:true},anum(text,/for (\d+)s/,10)));used=!!list.length;break;}
   case 'Bramblebind':{const list=foes.filter(v=>!isAirborne(g,v)).slice(0,anum(text,/Roots (\d+) ground/,1));list.forEach(v=>debuff(v,{stun:true,dot:anum(text,/deals (\d+) spell/)},anum(text,/for (\d+)s/,10)));used=!!list.length;break;}
   case 'Overrun':if(target){debuff(target,{dot:20},10);target.overrunOwner=u.owner;used=true;}break;
   case 'Sunbeam Strike':{const list=foes.filter(v=>isAirborne(g,v)).slice(0,4);if(list.length)visualTarget=list[0];list.forEach(v=>{damage(v,80);debuff(v,{stun:true},4);});used=!!list.length;break;}
   case 'Stampede':case 'Brake of Thorns':{const list=foes.filter(v=>!isAirborne(g,v)&&(a.name==='Stampede'?adist(u,v)<100:target&&inCone(u,target,v)));list.forEach(v=>{if(a.name==='Brake of Thorns'){emitSpellTrail(g,u,v,a.name,.16);emitAbilityImpact(g,v,a.name);}damage(v,a.name==='Stampede'?75:250);debuff(v,{stun:true},3.5);});used=!!list.length;break;}
   case 'Chambered Round': {
    const nearby=foes.filter(v=>adist(u,v)<100);
    nearby.forEach(v=>damage(v,270));
    used=nearby.length>0;
    break;
   }
   case 'Flame Dart':if(target){emitSpellTrail(g,u,target,a.name,.14);damage(target,75);debuff(target,{dot:25},4);used=true;}break;
   case 'Grit Cloud':if(target){g.zones??=[];g.zones.push({x:target.x,y:target.y,radius:100,until:g.time+8,dps:0,visualName:a.name,source:u,status:{miss:anum(text,/miss (\d+)%/)/100}});used=true;}break;
   case 'Chilling Howl': {
    const nearby=foes.filter(v=>adist(u,v)<100);
    nearby.forEach(v=>debuff(v,{armor:-4,damage:.7},10));
    used=nearby.length>0;
    break;
   }
   case 'Rime Burst':if(target){foes.filter(v=>adist(v,target)<100).forEach(v=>{damage(v,v===target?145:75);debuff(v,{moveSpeed:.7,attackSpeed:.7},6);});used=true;}break;
   case 'Cleanse':if(target){if(u.def.race==='Tidecallers'){visualTarget=target;emitSpellTrail(g,u,target,'Tidecaller Cleanse',tideCastRelease);emitAbilityImpact(g,target,'Tidecaller Cleanse');}clearEffects(target);target.mana=Math.max(0,(target.mana||0)-200);debuff(target,{moveSpeed:.2,attackSpeed:.2,decay:true},10);used=true;}break;
   case 'Salvo':{const v=g.pick(foes.filter(v=>isAirborne(g,v)));if(v){visualTarget=v;emitSpellTrail(g,u,v,a.name,u.def.race==='Bamboo Dominion'?bambooRelease:clockworkCastRelease);damage(v,85);used=true;}break;}
   case 'Brainjumbler Bomb':{
    const ground=foes.filter(v=>!isAirborne(g,v));
    const center=g.pick(ground);
    if(!center)break;
    visualTarget=center;emitSpellTrail(g,u,center,a.name,clockworkCastRelease);
    ground.filter(v=>adist(v,center)<100).forEach(v=>{const n=Math.min(100,v.mana||0);v.mana=(v.mana||0)-n;damage(v,20);g.hit(v,10+n,{...u,def:{...u.def,attackType:'Chaos'}});debuff(v,{moveSpeed:.5,attackSpeed:.5},3);});used=true;}break;
   case 'Corpse Call':case 'Ultimate Corpse Call':{const count=a.name==='Ultimate Corpse Call'?2:1;const corpses=g.corpses.filter(c=>adist(u,c)<180);if(corpses.length>=count&&g.units.length+count<=g.unitLimit){for(const c of corpses.slice(0,count)){const key=a.name==='Ultimate Corpse Call'?(g.random()<.5?'skeleton2':'skeleton3'):(u.def.name==='Mighty Deathcaller'&&g.random()<.5?'skeleton2':'skeleton1');const v=g.summon(u,key,c.x,c.y);if(v&&count===2){v.def={...v.def,armor:v.def.armor+3,min:v.def.min+12,max:v.def.max+12};v.armor=v.def.armor;}g.corpses.splice(g.corpses.indexOf(c),1);}used=true;}break;}
   case 'Provoke': {
    const nearby=foes.filter(v=>adist(u,v)<100);
    nearby.forEach(v=>{v.forcedTarget=u.id;v.forcedUntil=g.time+5;});
    used=nearby.length>0;
    break;
   }
   case 'Hex Swap': {
    const positive=s=>s.armor>0||s.damage>1||s.regen>0||s.attackSpeed>1||s.moveSpeed>1||s.damageTaken<1||s.reflect>0;
    const negative=s=>s.dot>0||s.stun||s.root||s.grounded||s.miss>0||s.armor<0||s.damage<1||s.attackSpeed<1||s.moveSpeed<1||s.damageTaken>1;
    const transfer=(from,to,predicate)=>{
     if(!to)return false;
     for(const donor of from){
      const entry=Object.entries(donor.statuses||{}).find(([,effect])=>effect.until>g.time&&predicate(effect));
      if(!entry)continue;
      const [key,effect]=entry;
      to.statuses??={};
      to.statuses[key]={...effect,source:u};
      delete donor.statuses[key];
      return true;
     }
     return false;
    };
    used=transfer(foes,getAllies()[0],positive)||transfer(getAllies(),target,negative);
    break;
   }
  }
  g.visualAbility=previousVisual;
  if(used&&hasUnitSprites(u.def)){
    u.visualCastAt=g.time;
    u.visualCastYaw=visualTarget&&visualTarget!==u?Math.atan2(visualTarget.y-u.y,visualTarget.x-u.x):u.visualMoveYaw;
  }
  if(used){emitStatus(g,u,a.name,{},u);u.mana=Math.max(0,(u.mana||0)-(a.mana||0));u.abilityTimers[a.name]=g.time+a.cooldown;}
 }
}
export const activeAbilityNames=new Set(['Divine Grace','Endless Pilgrimage','Summon Crayfish',"Woodland's Help","Woodland's Ward","Hag's Circle",'Thunder Wave','Rime Salvo','Thunderous Bellow','Enthrall','Spectral Wails','Pixie Flame','Quake Stomp','Drain Life Force','Mend',"Wilds' Caress",'Renewal','Benediction','Seer Blessing','Icy Ward','Mending Wave','Mending Mist','Silk Net','Snare','Bramblebind','Overrun','Sunbeam Strike','Stampede','Brake of Thorns','Chambered Round','Flame Dart','Grit Cloud','Chilling Howl','Rime Burst','Cleanse','Salvo','Brainjumbler Bomb','Corpse Call','Ultimate Corpse Call','Provoke','Hex Swap']);
export function defensiveAmount(g,target,amount,source,spell,absolute){
 if(absolute||amount<=0)return amount;
 const texts=abilitiesOf(target).map(a=>a.text).join('\n');
 if(spell){if(target.def?.race==='Tidecallers'&&target.def.abilities?.includes('Gooey'))emitAbilityImpact(g,target,'Tidecaller Gooey');if(target.def?.name==='Mist Ship')emitAbilityImpact(g,target,'The Finest Workmanship');if(target.def?.name==='Iron Automaton')emitAbilityImpact(g,target,'Spiritless Machine');if(target.def?.abilities?.includes('Mythic Ward'))emitAbilityImpact(g,target,hasSunbornSprites(target.def)?'Sunborn Mythic Ward':target.def.race==='Havoc'?'Havoc Mythic Ward':target.def.race==='Clockwork'?'Clockwork Mythic Ward':'Mythic Ward');if(target.def?.abilities?.includes('Sunborn Arms'))emitAbilityImpact(g,target,'Sunborn Arms');if(target.def?.wisp)return 0;if(target.dynamo)amount*=.85;if(target.wildProtection)amount*=.5;const reductions=[...texts.matchAll(/spell damage taken (?:by (?:them|that unit) )?is (?:also )?reduced by (\d+)%/gi)].map(m=>Number(m[1])/100);const ward=texts.match(/Melee and spell damage taken are reduced by (\d+)% and (\d+)%/);amount*=1-Math.max(ward?Number(ward[2])/100:0,...reductions);}
 else{
  if(target.def?.lobster&&g.random()<.5)amount=Math.max(5,amount-35);
  if(target.wildProtection&&g.random()<.4)amount=Math.max(0,amount-40);
  if(target.clanBenediction===2&&g.random()<.3)return 0;
  const dodge=[...texts.matchAll(/directly target this unit have an? (\d+)% chance to do no damage/g)].map(m=>Number(m[1])/100);
  if(g.random()<Math.max(0,...dodge)){const dodgeName=abilitiesOf(target).find(a=>['Swiftfooted','Sunborn Arms','Merry','Sloshed','Hammered','Gooey'].includes(a.name))?.name;emitAbilityImpact(g,target,dodgeName||'Evasion');return 0;}
  const flat=Math.max(0,...[...texts.matchAll(/(?:Attack|attack) damage taken is reduced by (\d+)/g)].map(m=>Number(m[1])));
  if(flat&&target.def?.race==='Clockwork'){
   const protection=abilitiesOf(target).find(a=>a.name.endsWith('Armorplate'));
   if(protection)emitAbilityImpact(g,target,protection.name);
  }
  amount=Math.max(texts.includes('minimum of 5')?5:0,amount-flat);
  const ranged=source?.def?.range>150;if(ranged)amount*=1-anum(texts,/ranged damage taken is reduced by (\d+)%/)/100;
  else amount*=1-anum(texts,/(?:melee damage taken is reduced by|Melee and spell damage taken are reduced by) (\d+)%/)/100;
 }
 return amount;
}
export function attackBonus(g,u,target,damage){
 const text=abilitiesOf(u).map(a=>a.text).join('\n');
 const glancing=text.match(/(\d+)% chance to be a glancing blow that deals (\d+)% less damage/);if(glancing&&g.random()<Number(glancing[1])/100){damage*=1-Number(glancing[2])/100;if(u.def?.race==='Bamboo Dominion')emitAbilityImpact(g,u,abilitiesOf(u).find(a=>['Merry','Sloshed','Hammered'].includes(a.name))?.name);}
 if(u.wakingStrike){damage*=2;u.wakingStrike=false;}
 if(u.cloakStrike){damage+=u.cloakStrike;u.cloakStrike=0;}
 for(const m of text.matchAll(/(\d+)% chance to deal (\d+)% more damage/g))if(g.random()<Number(m[1])/100){damage*=1+Number(m[2])/100;if(hasUnitSprites(u.def))u.visualHeavy=true;if(u.def.race==='Tidecallers')emitAbilityImpact(g,target,u.def.abilities?.includes('Fork-Spear Assault')?'Tidecaller Fork-Spear Assault':'Tidecaller Gorging Frenzy');else if(!hasSunbornSprites(u.def))emitAbilityImpact(g,target,u.def?.abilities?.includes('Brutal Blow')?(u.def.race==='Havoc'?'Havoc Brutal Blow':'Brutal Blow'):'Critical Strike');}
 if(target.type!=='unit')damage*=1+anum(text,/(?:[Aa]ttacks|and) deal (\d+)% more damage to buildings/)/100;
 if(target.type==='unit'&&isAirborne(g,target))damage*=1+anum(text,/Attacks deal (\d+)% more damage to air units/)/100;
 if(u.def.lobster&&g.random()<.1)damage*=3;if(u.def.harpy&&target.type!=='unit')damage*=.5;
 for(const a of abilitiesOf(u).filter(a=>a.cooldown===0))if((u.mana??u.def.mana??0)>=(a.mana||0)){let extra=0;if(a.name==='Custom Varnish')extra=45;if(a.name==='Overload'&&target.type==='unit'&&!mechanical(target))extra=300;if(a.name==='Witching-Hour Draught')extra=anum(a.text,/deal (\d+) additional/);if(extra){emitAbilityImpact(g,target,a.name);damage+=extra;u.mana=(u.mana??u.def.mana??0)-(a.mana||0);}}
 if(u.clanBenediction===1&&g.random()<.25)damage*=2;if(u.clanBenediction===3&&target.type!=='unit')damage*=1.5;
 return (damage+(u.flatDamage||0))*modifiers(g,u).damage;
}
export function suicideExplosion(g,u,target,amount,buildingFactor=1){
 if(u.detonated)return;u.detonated=true;
 const targets=[...g.liveUnits(1-u.team),...g.buildings.filter(b=>b.hp>0&&b.team!==u.team),...g.castles.filter(b=>b.hp>0&&b.team!==u.team)];
 for(const v of targets)if(v===target||adist(v,u)<=100+(v.type==='unit'?0:v.type==='castle'?v.radius:40))g.hit(v,amount*(v.type==='unit'?1:buildingFactor),u,true);
 g.effects.push({type:'fire',x:u.x,y:u.y,team:u.team,life:.8,maxLife:.8,radius:100});
 emitStatus(g,u,'Explosion',{},u);u.hp=0;
}
export function onAbilityAttack(g,u,target,damage,actualDamage=damage){
 if(u.def.wisp&&g.random()<.5)status(g,target,'wisp-stun',{stun:true},2,u);
 const rows=abilitiesOf(u);
 let foeList;
 const getFoes=()=>foeList??=g.liveUnits(1-u.team);
 const splash=(n,type,ground=false)=>{for(const v of getFoes())if(v!==target&&adist(v,target)<100&&(!ground||!isAirborne(g,v)))g.hit(v,n,{...u,def:{...u.def,attackType:type}},type==='Spells');};
 const previousVisual=g.visualAbility;
 for(const a of rows){g.visualAbility={source:u,name:a.name};const t=a.text;let m;
  if(a.name==='Rimeflame Breath'||a.name==='Rimeflame Bolt'){emitSpellTrail(g,u,target,a.name);}
  if(['Broad Swings','Explosive Breath','Sweeping Cut','Whirling Blades'].includes(a.name))emitAbilityImpact(g,target,a.name);
  if(u.visualHeavy&&hasSunbornSprites(u.def)&&a.name==='Brutal Blow')emitAbilityImpact(g,target,'Sunborn Brutal Blow');
  if(a.name==='Spellbane'&&u.visualHeavy)emitAbilityImpact(g,target,a.name);
  if(a.name==='Nullify Sorcery'&&g.random()<anum(t,/a (\d+)% chance/)/100)for(const v of getFoes().filter(v=>v===target||(t.includes('around')&&adist(v,target)<100)))removePositiveEffects(v);
  if(a.name==='Aether Drain'&&g.random()<.3){const n=Math.min(target.mana||0,150);target.mana=(target.mana||0)-n;g.hit(target,n,u,true);}
  if(a.name==='Caustic Breath'){target.causticLoss=Math.min(6,(target.causticLoss||0)+2);status(g,target,a.name,{armor:-target.causticLoss},Infinity,u);}
  if(a.name==='Uproot Tree'&&u.treeHits>0){u.treeHits--;if(!u.treeHits)u.def={...u.def,...u.originalAttack};}
  if(a.name==='Visions of Glory'){emitAbilityImpact(g,u,a.name);suicideExplosion(g,u,target,425,.84);}
  if(a.name==='Beguilement'&&target.type==='unit'&&g.random()<.1&&!/immune to[^.]*mind control/i.test(target.def?.abilities||'')){emitAbilityImpact(g,target,a.name);const previousTeam=target.team;target.owner=u.owner;target.team=u.team;g.reteamInGrid?.(target,previousTeam);target.path=g.path(u.team,target.lane,target.x,target.y);target.waypoint=1;}
  if(a.name==='Spirit Theft'&&target.type==='unit'&&g.random()<.05&&!/instant death/i.test(target.def?.abilities||''))g.hit(target,target.hp,u,true,true);
  if(a.name==='Dominion over Death'&&target.type==='unit'){const roll=g.random();if(roll<.15&&!/instant death/i.test(target.def?.abilities||'')){u.hp=Math.min(u.maxHP,u.hp+Math.max(0,target.hp)*.5);g.hit(target,target.hp,u,true,true);}else if(roll<.25)for(const v of getFoes().filter(v=>adist(v,target)<100))status(g,v,'grave-gloom',{dot:v.maxHP*.08},5,u);}
  if(a.name==='Daze Rounds'&&target.type==='unit'&&isAirborne(g,target)&&g.random()<anum(t,/a (\d+)% chance/)/100){g.hit(target,anum(t,/additional (\d+) spell/),u,true);status(g,target,a.name,{stun:true},1.2,u);}
  if(a.name==='Muck Toss'&&g.random()<.15)status(g,target,a.name,{miss:.9},4,u);
  if(a.name==='Thunder Strike'){const count=anum(t,/up to (\d+) targets/),amount=anum(t,/for (\d+) spell/);[target,...getFoes().filter(v=>v!==target&&adist(v,target)<180)].slice(0,count).forEach(v=>g.hit(v,amount*(v.type==='unit'?1:.5),u,true));}
  if(a.name==='Open Skies Directive'&&target.type==='unit'&&isAirborne(g,target)){const v=getFoes().find(v=>v!==target&&isAirborne(g,v)&&adist(v,target)<180);if(v){emitSpellTrail(g,target,v,a.name,0,true);g.hit(v,damage,u);}}
  if(u.def.race==='Tidecallers'&&['Fork-Spear Assault','Toxic Spit'].includes(a.name))emitAbilityImpact(g,target,'Tidecaller '+a.name);
  if(a.name==='Tide Rush'&&target.type==='unit'&&isAirborne(g,target))emitAbilityImpact(g,target,'Tidecaller Tide Rush');
  if(['Reeling Impact','Custom Shell','Dusk Sphere'].includes(a.name))emitAbilityImpact(g,target,a.name);
  if(a.name==='Dusk Bolt'){emitSpellTrail(g,u,target,a.name);g.hit(target,60,u,true);}
  if(['Hard Steel','Penetrating Quarrels','Fire Jet','Whirling Blades','Dusk Bolt'].includes(a.name)){
   if(a.name==='Penetrating Quarrels')emitAbilityImpact(g,target,a.name);const dx=target.x-u.x,dy=target.y-u.y,len=Math.hypot(dx,dy)||1;for(const v of getFoes()){const along=((v.x-target.x)*dx+(v.y-target.y)*dy)/len,cross=Math.abs((v.x-target.x)*dy-(v.y-target.y)*dx)/len;if(v!==target&&!isAirborne(g,v)&&along>=0&&along<160&&cross<(a.name==='Whirling Blades'?25+along*.577:25)){
     if(a.name==='Penetrating Quarrels'||a.name==='Dusk Bolt')emitSpellTrail(g,target,v,a.name,0,true);
     g.hit(v,a.name==='Dusk Bolt'?60:damage,u,a.name==='Dusk Bolt');
   }}}
  if((m=t.match(/splash to nearby( ground)? targets as (\w+) damage at (\d+)%/i))&&a.name!=='Titanic Sword'&&(a.name!=='Savage Gusts'||(target.type==='unit'&&isAirborne(g,target)))&&(a.name!=='Blanket Shelling'||target.type!=='unit'))splash(damage*Number(m[3])/100,m[2][0].toUpperCase()+m[2].slice(1),!!m[1]);
  if((m=t.match(/Attacks hit (\d+) (additional )?targets/))){const count=Number(m[1])-(m[2]?0:1),decay=1-anum(t,/bounce deals (\d+)% less/)/100;let previous=target;
   getFoes().filter(v=>v!==target&&adist(v,target)<180).slice(0,count).forEach((v,i)=>{
     if(a.name==='Charmed Lances')emitSpellTrail(g,u,v,a.name);
     if(['Charmed Sphere','Ricochet Discs','Spine Spray','Flickering Lights','Tipsy Disc','Sweeping Exhale'].includes(a.name)||a.name==='Salvo'&&u.def.race==='Bamboo Dominion')emitSpellTrail(g,previous,v,a.name==='Salvo'?'Mist Ship Salvo':a.name,(i+1)*.12,true);
     g.hit(v,damage*decay**(i+1),u);previous=v;
   });}
  for(const proc of t.matchAll(/(?:Attacks |and a |and have a |and a |have a )?(\d+)% chance to deal an additional (\d+) (\w+) damage and stun the (?:main )?target for ([\d.]+)s/gi))if(g.random()<Number(proc[1])/100){g.hit(target,Number(proc[2]),{...u,def:{...u.def,attackType:proc[3].toLowerCase()==='spell'?'Spells':proc[3][0].toUpperCase()+proc[3].slice(1)}},proc[3].toLowerCase()==='spell');status(g,target,a.name,{stun:true},Number(proc[4]),u);}
  if((m=t.match(/poison (?:the enemy|the target) for ([\d.]+)s, which deals ([\d.]+) (?:spell )?damage every second/))){const combined=anum(t,/attack and movement speed is reduced by (\d+)%/)/100;status(g,target,a.name,{dot:Number(m[2]),moveSpeed:1-(combined||anum(t,/movement speed (?:is )?reduced by (\d+)%/)/100),attackSpeed:1-(combined||anum(t,/attack speed (?:is )?reduced by (\d+)%/)/100)},Number(m[1]),u);}
  if((m=t.match(/Attacks reduce (?:the )?(attack and movement|movement|attack) speed of their target by (\d+)% for ([\d.]+)s/))){const effects={};if(m[1].includes('attack'))effects.attackSpeed=1-Number(m[2])/100;if(m[1].includes('movement'))effects.moveSpeed=1-Number(m[2])/100;status(g,target,a.name,effects,Number(m[3]),u);}
  if((m=t.match(/Attacks curse the enemy, whose damage is reduced by (\d+)% for (\d+)s/)))status(g,target,a.name,{damage:1-Number(m[1])/100},Number(m[2]),u);
  if((m=t.match(/Attacks reduce armor of their target by (\d+) for ([\d.]+)s/)))status(g,target,a.name,{armor:-Number(m[1])},Number(m[2]),u);
  if((m=t.match(/(?:Attacks|They also) burn (\d+) mana/))){const burned=Math.min(target.mana||0,Number(m[1]));target.mana=(target.mana||0)-burned;if(burned&&a.name==='Spellbane')emitAbilityImpact(g,target,a.name);g.hit(target,burned*anum(t,/\(\+([\d.]+) per burned mana/,1),u);}
  if((m=t.match(/Attacks have a (\d+)% chance to deal (\d+) spell damage to (?:ground )?(?:targets|enemies) around (this unit|the target)/))&&g.random()<Number(m[1])/100){const center=m[3]==='this unit'?u:target;if(a.name==='Mighty Fists'||a.name==='Hold my ale, watch this.')emitAbilityImpact(g,center,a.name);if(a.name==='Hold my ale, watch this.'){u.visualCastAt=g.time;u.visualCastYaw=u.visualAttackYaw;}for(const v of getFoes().filter(v=>(!t.includes('ground')||!isAirborne(g,v)||v.grounded)&&adist(v,center)<100))g.hit(v,Number(m[2]),u,true);}
  if((m=t.match(/Attacks have a (\d+)% chance to release a chain lightning, which deals (\d+) spell damage to (\d+) targets/))&&g.random()<Number(m[1])/100){const decay=1-anum(t,/bounce deals (\d+)% less/)/100;let previous=u;[target,...getFoes().filter(v=>v!==target&&adist(v,target)<180)].slice(0,Number(m[3])).forEach((v,i)=>{
     if(a.name==='Thunder Rod')emitSpellTrail(g,previous,v,a.name,i*.075,i>0);
     g.hit(v,Number(m[2])*decay**i,u,true);previous=v;
   });}
  if((m=t.match(/(\d+)% chance to cover a unit or a building in ice/))&&g.random()<Number(m[1])/100){const duration=anum(t,/cannot move or attack for ([\d.]+)s/);if(target.type==='building'){if(!blockBuildingEffect(g,target,u)){disableBuilding(g,target,g.time+duration,u);target.frozenVisualUntil=Math.min(target.disabledUntil||0,g.time+duration);status(g,target,a.name,{dot:anum(t,/take (\d+) spell damage every second/)},duration,u);}}else status(g,target,a.name,{stun:true,dot:anum(t,/take (\d+) spell damage every second/)},duration,u);}
  if((m=t.match(/All enemies hit have their attack and movement speed reduced by (\d+)% for (\d+)s/)))for(const v of [target,...getFoes().filter(v=>v!==target&&adist(v,target)<100)])status(g,v,a.name,{attackSpeed:1-Number(m[1])/100,moveSpeed:1-Number(m[1])/100},Number(m[2]),u);
  if(a.name==='Putrid Talons'){target.talonLoss=Math.min(10,(target.talonLoss||0)+2);status(g,target,a.name,{armor:-target.talonLoss},Infinity,u);}
  if(a.name==='Cremate'){u.cremateCount=u.cremateTarget===target.id?(u.cremateCount||0)+1:0;u.cremateTarget=target.id;if(u.cremateCount>0)emitAbilityImpact(g,target,a.name);g.hit(target,7*u.cremateCount,{...u,def:{...u.def,attackType:'Magic'}});}
  if(a.name==='Tremor Echo')g.hit(target,anum(t,/up to (\d+) additional/)*(1-u.hp/u.maxHP),{...u,def:{...u.def,attackType:'Siege'}});
  if(a.name==='Mirage'&&g.random()<.2){const copy=g.spawn(u,u.def);if(copy){copy.illusion=true;copy.incomingFactor=2;status(g,copy,'mirage',{damage:.6},Infinity);}}
  if(a.name==='Divide'&&t.startsWith('After 15')){u.splitHits=(u.splitHits||0)+1;if(u.splitHits>=15){u.splitHits=0;g.spawn(u,u.def);}}
  if((m=t.match(/this unit heals itself for (\d+)% of attack damage dealt/)))applyHealing(g,u,actualDamage*Number(m[1])/100,u);
 }
 g.visualAbility=previousVisual;
 extraAttack(g,u,target,damage);
 if(u.flamingArms)for(const v of getFoes().filter(v=>adist(v,target)<100))g.hit(v,damage*.5,u,false,true);
}
export function breakDuskCloak(u){
 const dusk=abilitiesOf(u).find(a=>a.name==='One with the Dusk');
 u.cloaked=false;u.cloakStrike=dusk?anum(dusk.text,/deals (\d+) bonus/):0;
}
export function passiveAuraTick(g,u){
 if((u.nextAura||0)>g.time)return;u.nextAura=g.time+.2;
 for(const a of abilitiesOf(u)){const t=a.text;let m;
  if(a.name==='Blast Field'&&(u.mineAt||0)<=g.time&&(u.mana||0)>=25){u.mana-=25;g.trappedClones??=[];g.trappedClones.push({x:u.x,y:u.y,team:u.team,source:u,damage:250,until:g.time+60});u.mineAt=g.time+10;
   u.visualCastAt=g.time;u.visualCastYaw=u.visualMoveYaw;emitAbilityImpact(g,u,a.name);}
  if(a.name==='Plague'){g.zones??=[];g.zones.push({x:u.x,y:u.y,radius:35,until:g.time+5,dps:18,visualName:a.name,source:u,plague:true});}
  if(a.name==='One with the Dusk'&&u.cloaked){const v=g.liveUnits(1-u.team).find(v=>adist(v,u)<180&&attackProfile(u.def,v,g.time)&&g.view(u.owner).visible(v)&&((v.mana||0)>0||v.hp<=u.def.max+anum(t,/deals (\d+) bonus/)));if(v){u.forcedTarget=v.id;u.forcedUntil=g.time+5;breakDuskCloak(u);}}
  if(a.name==='Spikes Aura')for(const v of g.liveUnits(u.team).filter(v=>adist(v,u)<180))status(g,v,'aura-spikes',{reflect:.35},.25,u);
  if(a.name==='Searing Torment')for(const v of g.liveUnits(1-u.team).filter(v=>adist(v,u)<80))status(g,v,'searing',{attackSpeed:.65,moveSpeed:.8},.25,u);
  if(a.name==='Reinvigoration')for(const v of g.liveUnits(u.team).filter(v=>adist(v,u)<180))status(g,v,'aura-reinvigoration',{regen:15},.25,u);
  if(a.name==='Putrefy')for(const v of g.liveUnits(1-u.team).filter(v=>adist(v,u)<100&&!mechanical(v)))status(g,v,'putrefy',{dot:Math.max(v.statuses?.putrefy?.until>g.time?v.statuses.putrefy.dot:0,anum(t,/take (\d+) spell/))},.25,u);
  if(a.name==='Bloodthirst')for(const v of g.liveUnits(u.team).filter(v=>v.def.range<=150&&adist(v,u)<180)){const factor=v===u?anum(t,/Increased to (\d+)%/)/100:.35;v.leech=Math.max(v.leechUntil>g.time?v.leech||0:0,factor);v.leechUntil=g.time+.25;}
  if(a.name==='Belligerence')for(const v of g.liveUnits(u.team).filter(v=>v.def.range<=150&&adist(v,u)<180))status(g,v,'aura-belligerence',{damage:1.3},.25,u);
  if((m=t.match(/Allies nearby have their (armor|attack speed|attack damage) increased by (\d+)(%?)/))){const field=m[1]==='armor'?'armor':m[1]==='attack speed'?'attackSpeed':'damage',value=field==='armor'?Number(m[2]):1+Number(m[2])/100;for(const v of g.liveUnits(u.team).filter(v=>adist(v,u)<180))status(g,v,'aura-'+a.name,{[field]:value},.25,u);}
  if((m=t.match(/Enemies nearby have their (armor|damage|attack speed) reduced by (\d+)(%?)/))){const field=m[1]==='armor'?'armor':m[1]==='damage'?'damage':'attackSpeed',value=field==='armor'?-Number(m[2]):1-Number(m[2])/100;for(const v of g.liveUnits(1-u.team).filter(v=>adist(v,u)<180))status(g,v,'aura-'+a.name,{[field]:value},.25,u);}
  if(a.name!=='Scorch Aura'&&(m=t.match(/(?:Enemies nearby take|enemies nearby take) (\d+) spell damage every second/)))for(const v of g.liveUnits(1-u.team).filter(v=>adist(v,u)<100))status(g,v,'aura-dot-'+a.name,{dot:Number(m[1])},.25,u);
  if(a.name==='Radiance')for(const v of g.liveUnits(u.team).filter(v=>adist(v,u)<180)){
   const mana=v.mana??v.def.mana??0;v.mana=Math.min(v.def.mana||0,mana+.1);
   if(v.mana>mana)emitStatus(g,v,'Radiance',{},u);
  }
  if(a.name==='Squall')for(const v of g.liveUnits(1-u.team).filter(v=>isAirborne(g,v)&&adist(v,u)<180)){const factor=1-anum(t,/reduced by (\d+)%/)/100;status(g,v,'aura-squall',{attackSpeed:factor,moveSpeed:factor},.25,u);}
 }
}
export function abilityOnDamage(g,u,source,damage,spell){
 if(damage<=0||u.hp<=0||!source||source.retaliation)return;
 extraReaction(g,u,source,damage,spell);
 const retaliation={...u,retaliation:true};
 for(const a of abilitiesOf(u)){const t=a.text;let m;
  if(a.name==='Wild Fury'&&g.random()<anum(t,/a (\d+)% chance/)/100){const factor=1+anum(t,/unit (\d+)% more/)/100;status(g,u,a.name,{damage:factor,attackSpeed:factor},10,u);}
  if(['Deep Sleep','Doze'].includes(a.name)&&u.hp/u.maxHP<.25&&(u.sleepAt||0)<=g.time){u.x+=u.team?150:-150;u.sleepUntil=g.time+10;u.sleepAt=g.time+40;u.wakingStrike=a.name==='Deep Sleep';status(g,u,'sleep',{stun:true,regen:anum(t,/gains (\d+) hp/)},10,u);}
  if(!spell&&source.def?.range<=150&&(m=t.match(/This unit returns (\d+)% of melee damage taken/))){if(a.name==='Spikeshell')emitAbilityImpact(g,u,'Tidecaller Spikeshell');g.hit(source,damage*Number(m[1])/100,retaliation,false,true);}
  if(a.name==='Static Jolt'&&source.def?.range<=150&&g.random()<anum(t,/a (\d+)% chance/)/100){g.hit(source,anum(t,/dealing (\d+) spell/),retaliation,true);status(g,source,a.name,{stun:true},anum(t,/for (\d+)s/),u);}
  if(a.name==='Volatility'){u.mana=Math.min(u.def.mana||1100,(u.mana||0)+damage);if(u.mana>=680)u.volatilityArmed=true;}
  if(a.name==='Blade Spray'&&(u.mana||0)>=40&&(u.sprayAt||0)<=g.time){u.mana-=40;u.sprayAt=g.time+1;for(const v of g.liveUnits(1-u.team).filter(v=>adist(v,u)<100))g.hit(v,45,retaliation,true);}
  if(a.name==='Resonant Stride'&&adist(u,source)<100&&(u.blinkAt||0)<=g.time){g.trappedClones??=[];const clone={x:u.x,y:u.y,team:u.team,source:u,until:g.time+30};g.trappedClones.push(clone);emitAbilityImpact(g,clone,'Resonant Stride');u.x+=u.team?160:-160;u.x=Math.max(0,Math.min((g.worldWidth??classicWidth),u.x));u.visualCastAt=g.time;emitAbilityImpact(g,u,'Resonant Stride');u.blinkAt=g.time+15;}
 }
}
export function initializeAbilities(g,u){
 if(abilitiesOf(u).some(a=>a.name==='Volatility')){u.mana=0;u.damageMana=true;}
 if(abilitiesOf(u).some(a=>a.name==='Gift of Havoc')){const pool=DATA.abilities.filter(a=>['Brutal Blow','Swiftfooted','Dense Skin','Fork-Spear Assault'].includes(a.name));const first=g.pick(pool);u.extraAbilities=[first,g.pick(pool.filter(a=>a.name!==first.name))];u.def={...u.def,armorType:g.pick(['Unarmored','Light','Medium','Heavy','Hero'])};emitAbilityImpact(g,u,'Gift of Havoc');}
 if(abilitiesOf(u).some(a=>a.name==='Uproot Tree')){u.originalAttack={attackType:u.def.attackType,targets:u.def.targets};u.treeHits=10;u.def={...u.def,attackType:'Siege',targets:'all'};}
 if(abilitiesOf(u).some(a=>a.name==='One with the Dusk')&&(u.mana??u.def.mana??0)>=50){u.mana=(u.mana??u.def.mana)-50;u.cloaked=true;}
}
export function abilityOnDeath(g,u,killer){
 if(u.def.name==='Gremlin Sawrig'){
  emitAbilityImpact(g,u,'Motor Meltdown');
  for(const v of g.liveUnits(1-u.team).filter(v=>adist(v,u)<100))g.hit(v,Math.min(800,50*2**(u.meltdownHits||0)),u,true);
 }
 if(u.hydraStage||abilitiesOf(u).some(a=>a.name==='Ghastly Brood')){const stage=u.hydraStage||0;if(stage<2)for(let i=0;i<2;i++){const v=g.spawn(u,{...u.def,id:'hydra-'+(stage+1),name:stage===0?'Hydra':'Lesser Hydra',hp:stage===0?950:450,min:stage===0?40:20,max:stage===0?60:30,abilities:'VorlÃƒÂ¤ufige Werte: schwÃƒÂ¤cherer Giftspeichel.',legendary:false});if(v){emitAbilityImpact(g,v,'Tidecaller Ghastly Brood');v.hydraStage=stage+1;v.extraAbilities=[{name:'Toxic Spit',text:`Attacks poison the enemy for 8s, which deals ${stage===0?10:5} spell damage every second.`}];}}}
 for(const a of abilitiesOf(u)){const t=a.text;let m;
  if((m=t.match(/Upon death, explodes for (\d+) spell damage/))){if(a.name==='Last Hurrah'||a.name==='Unleashed Brimfire')emitAbilityImpact(g,u,a.name);for(const v of g.liveUnits(1-u.team).filter(v=>adist(v,u)<100))g.hit(v,Number(m[1]),u,true);}
  if(a.name==='Spooking'&&killer?.hp>0)g.hit(killer,350,{...u,def:{...u.def,attackType:'Chaos'}});
  if(a.name==='Divide'&&t.startsWith('Upon death')){const count=anum(t,/spawns (\d+)/,1);let def=DATA.units.find(v=>t.includes(v.name)&&v.name!==u.def.name);if(!def)def={...u.def,id:'forest-spider',name:'Forest Spider',hp:150,min:8,max:12,armor:0,abilities:'VorlÃƒÂ¤ufige Testwerte'};for(let i=0;i<count;i++)g.spawn(u,def);}
 }
 if(u.overrunOwner!==undefined&&u.statuses?.Overrun?.until>g.time){const owner=u.overrunOwner,team=g.players[owner].team;for(let i=0;i<2;i++)g.spawn({...u,owner,team},{...u.def,id:'forest-spider',name:'Forest Spider',hp:150,min:8,max:12,armor:0,abilities:'VorlÃƒÂ¤ufige Testwerte'});}
 if(killer?.type!=='unit')return;
 for(const a of abilitiesOf(killer)){
  if(a.name==='Frenzy')status(g,killer,'frenzy',{attackSpeed:3,moveSpeed:1.25,damageTaken:1.1},6,killer);
  if(a.name==='Hexed Sword')killer.hp=Math.min(killer.maxHP,killer.hp+killer.maxHP*anum(a.text,/restores (\d+)%/)/100);
  if(a.name==='Cremate'){emitAbilityImpact(g,u,a.name);for(const v of g.liveUnits(u.team).filter(v=>adist(v,u)<100))g.hit(v,anum(a.text,/explode for (\d+) spell/),killer,true);}
  if(a.name==='Endless Bondage'&&!mechanical(u)){const base=DATA.units.find(v=>v.name==='Bloodsucker');const def=killer.def.name==='Bloodsucker Lord'?base:{...base,id:'lesser-bloodsucker',name:'Lesser Bloodsucker',hp:Math.round(base.hp*.5),min:Math.round(base.min*.5),max:Math.round(base.max*.5),abilities:'VorlÃƒÂ¤ufige Werte: halbe Grundwerte des Bloodsucker'};g.spawn({...killer,x:u.x,y:u.y},def);}
 }
}
