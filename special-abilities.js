import { blockBuildingEffect, clearEffects, disableBuilding, mechanical } from './extended-mechanics.js';
import { applyHealing, emitAbilityImpact, emitSpellTrail } from './combat-visuals.js';
import { status, modifiers } from './abilities.js';
import { isFlying, isAirborne } from './flight.js';
const sdist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const organic=u=>!mechanical(u);
export const expandedSpecials={
 'Holy Cactus':'Alle 15 s: Illusion eines Gegners, +25 % Schaden, −25 % eingehender Schaden, 60 s Dauer, keine Zauber.',
 'Temple of Tempest':'Alle 40 s: 6 s lang 20 Zauberschaden/s; 8 s lang −30 % Tempo und 65 % Verfehlchance.',
 'Primordial Downpour':'Alle 15 s: Fünf Wellen zu 50 oder sieben Wellen zu 30 Zauberschaden gegen Bodenziele.',
 'Starstone Barrage':'Alle 15 s: fünf Wellen zu 30 Zauberschaden und 15 Schaden/s für 3 s gegen Luftziele.',
 'City of Sorcery':'Alle 10 s: Verwandelt einen Gegner 45 s in ein Schaf; Immunitäten werden berücksichtigt.',
 'Obelisk of Radiance':'Alle 5 s: 180 Zauberschaden und Entfernen zeitlich begrenzter Effekte.',
 'Doomhorn':'Alle 7 s: +40 bis 55 % Angriffstempo für nahe Verbündete, 60 s lang.',
 'Old Ziggurat':'Alle 10 s: 40 Zauberschaden und 10 s lang −50 % Tempo gegen Bodenziele.',
 'Oracle of Sea Singers':'Alle 16 s: Übernimmt einen Gegner ohne Kontrollimmunität.',
 'Elder Sentinel':'Alle 12 s: 30 s ätherisch; keine Angriffe, +66 % Wirkung von Magie, Zaubern und Heilung.',
 'Elder of Storms':'Alle 14 s: 7 s Wirbelwind mit 40 Zauberschaden/s und −25 % Tempo.',
 'Starrain Obelisk':'Alle 30 s: 11 s Sternenregen mit 52 Zauberschaden/s.',
 'Greater Rime Hurler':'Alle 15 s: 100 Chaosschaden und 12 s Vereisung an Bodenzielen um ein Gebäude.',
 'Stamina Totem':'Alle 40 s: +33 % Angriffs- und Bewegungstempo für 8 s.',
 'Mending Totem':'Alle 40 s: 20 HP/s Heilung für 10 s.',
 'Wyvern Crag':'Alle 12 s: Giftzone gegen Bodenziele, 30 Schaden/s, −5 Rüstung, −20 % Tempo für 5 s.',
 'Wilting Hall':'Alle 12 s: Verbrennt bis zu 200 Mana und verursacht 2 Zauberschaden pro verbranntem Mana.',
 'City of Rot':'Nicht stapelbar: 10 Zauberschaden/s gegen organische Gegner auf der Karte.',
 'Reef Statue':'Nahe Verbündete: 15 HP/s; nahe Gebäude: 5 HP/s und nicht stapelbare +8 Rüstung.',
 'Obelisk of the Primals':'Alle 11 s: Feuerarme, Donnertempo, Steinbarriere oder Heilung.',
 'Obelisk of the Wilds':'Alle 7 s: Dauerhafter Schutz mit 40 % Chance auf 40 weniger Angriffsschaden und 50 % Zauberresistenz.'
};
function healUnit(g,v,n){applyHealing(g,v,n);}
export function specialAbilityTick(g,b,dt){
 const name=b.def.name;if(!expandedSpecials[name])return false;
 b.cooldown-=dt;
 const foes=g.liveUnits(1-b.team),allies=g.liveUnits(b.team),targets=g.spellTargets(b),pick=()=>g.pick(targets);
 const zone=(target,duration,dps,options={})=>{g.zones??=[];g.zones.push({x:target.x,y:target.y,radius:100,until:g.time+duration,dps,visualName:name,source:b,...options});};
 const spell=(v,n)=>g.hit(v,n,b,true);
 const tag=(v,key,data,duration)=>status(g,v,key,data,duration,b);
 if(name==='City of Rot'){const first=g.buildings.find(v=>v.hp>0&&v.buildLeft<=0&&v.enabled&&!(v.disabledUntil>g.time)&&v.team===b.team&&v.def.name===name);if(first===b)foes.filter(organic).forEach(v=>spell(v,10*dt));return true;}
 if(name==='Reef Statue'){if((b.reefGlowAt||0)<=g.time){emitAbilityImpact(g,b,'Tidecaller Recovery Aura');b.reefGlowAt=g.time+2;}allies.filter(v=>sdist(v,b)<180).forEach(v=>healUnit(g,v,15*dt));g.buildings.filter(v=>v.hp>0&&v.team===b.team&&sdist(v,b)<180).forEach(v=>{applyHealing(g,v,5*dt,b);tag(v,'reef',{armor:8},.1);});return true;}
 if(b.cooldown>0)return true;
 let used=false;
 switch(name){
 case 'Holy Cactus':{const v=pick();if(v){const copy=g.spawn({...b,x:v.x,y:v.y,lane:v.lane},{...v.def,abilities:'',suppressAbilities:true,mana:0,manaRegen:0});if(copy){copy.illusion=true;copy.expiresAt=g.time+60;copy.incomingFactor=.75;tag(copy,'illusion',{damage:1.25},60);used=true;}}b.cooldown=used?15:0;break;}
 case 'Temple of Tempest':if(foes.length){foes.forEach(v=>tag(v,name,{dot:20},6));foes.forEach(v=>tag(v,name+' slow',{attackSpeed:.7,moveSpeed:.7,miss:.65},8));g.zones??=[];g.zones.push({globalStorm:true,source:b,until:g.time+6,slowUntil:g.time+8,seen:new Set(foes.map(v=>v.id))});b.cooldown=40;}break;
 case 'Primordial Downpour':case 'Starstone Barrage':{const air=name==='Starstone Barrage',v=g.pick(targets.filter(v=>isAirborne(g,v)===air));if(v){const waves=air?5:g.random()<.5?5:7;zone(v,waves,air?30:waves===5?50:30,{air,waves,interval:1,next:g.time,impact:air?30:waves===5?50:30,afterDot:air?15:0});b.cooldown=15;}break;}
 case 'City of Sorcery':{const v=g.pick(targets.filter(v=>!/immune to[^.]*hex/i.test(v.def.abilities)));if(v){tag(v,'hex',{stun:true,hex:true},45);if(v.statuses?.hex?.started===g.time){emitSpellTrail(g,b,v,'Jinx');emitAbilityImpact(g,v,'Jinx');}b.cooldown=10;}break;}
 case 'Obelisk of Radiance':{const v=g.pick(targets.filter(v=>g.view(b.owner).visible(v)));if(v){if(!blockBuildingEffect(g,v,b)){const previousVisual=g.visualAbility;
   g.visualAbility={source:b,name:'Purging Radiance'};
   emitSpellTrail(g,b,v,'Purging Radiance');spell(v,180);clearEffects(v);
   g.visualAbility=previousVisual;}b.cooldown=5;}break;}
 case 'Doomhorn':{const list=allies.filter(v=>sdist(v,b)<180);if(list.length){const count=g.buildings.filter(v=>v.hp>0&&v.team===b.team&&v.buildLeft<=0&&v.def.name===name).length;list.forEach(v=>tag(v,name,{attackSpeed:1+Math.min(.55,.35+.05*count)},60));b.cooldown=7;}break;}
 case 'Old Ziggurat':{const v=pick();if(v){emitAbilityImpact(g,v,'Tidecaller Groundquake');foes.filter(w=>!isAirborne(g,w)&&sdist(w,v)<100).forEach(w=>{spell(w,40);tag(w,name,{attackSpeed:.5,moveSpeed:.5},10);});b.cooldown=10;}break;}
 case 'Oracle of Sea Singers':{const v=g.pick(targets.filter(v=>!/immune to[^.]*mind control/i.test(v.def.abilities)));if(v){if(blockBuildingEffect(g,v,b)){b.cooldown=16;break;}emitSpellTrail(g,b,v,'Tidecaller Chant');emitAbilityImpact(g,v,'Tidecaller Enthralling Chant');const previousTeam=v.team;v.owner=b.owner;v.team=b.team;g.reteamInGrid?.(v,previousTeam);v.path=g.path(b.team,v.lane,v.x,v.y);v.waypoint=1;b.cooldown=16;}break;}
 case 'Elder Sentinel':{const v=pick();if(v){tag(v,'ethereal',{ethereal:true},30);b.cooldown=12;}break;}
 case 'Elder of Storms':case 'Starrain Obelisk':case 'Wyvern Crag':{const v=pick();if(v){const storm=name==='Elder of Storms',rain=name==='Starrain Obelisk';zone(v,rain?11:storm?7:5,rain?52:storm?40:30,{air:rain||storm?undefined:false,status:rain?{}:storm?{attackSpeed:.75,moveSpeed:.75}:{attackSpeed:.8,moveSpeed:.8,armor:-5}});b.cooldown=rain?30:storm?14:12;}break;}
 case 'Greater Rime Hurler':{const v=g.pick(g.buildings.filter(v=>v.hp>0&&v.team!==b.team));if(v){g.hit(v,100,{...b,def:{...b.def,attackType:'Chaos'}});disableBuilding(g,v,g.time+12,b);v.frozenVisualUntil=Math.min(v.disabledUntil||0,g.time+12);foes.filter(w=>!isAirborne(g,w)&&sdist(w,v)<100).forEach(w=>{g.hit(w,100,{...b,def:{...b.def,attackType:'Chaos'}});tag(w,name,{stun:true},12);});b.cooldown=15;}break;}
 case 'Stamina Totem':case 'Mending Totem':if(allies.length){allies.forEach(v=>tag(v,name,name==='Mending Totem'?{regen:20}:{attackSpeed:1.33,moveSpeed:1.33},name==='Mending Totem'?10:8));b.cooldown=40;}break;
 case 'Wilting Hall':{const v=g.pick(targets.filter(v=>(v.mana||0)>100))||g.pick(targets.filter(v=>(v.mana||0)>0));if(v&&(v.mana||0)>0){if(blockBuildingEffect(g,v,b)){b.cooldown=12;break;}const n=Math.min(v.mana,200);emitSpellTrail(g,b,v,'Wilting Touch');emitAbilityImpact(g,v,'Wilting Touch');v.mana-=n;spell(v,n*2);b.cooldown=12;}break;}
 case 'Obelisk of the Wilds':{const v=allies.find(v=>!v.wildProtection);if(v){v.wildProtection=true;b.cooldown=7;}break;}
 case 'Obelisk of the Primals':{const choice=Math.floor(g.random()*4),v=allies.find(v=>!v.primalCharm&&(choice!==3||v.maxHP-v.hp>=350));if(v){if(choice===3)healUnit(g,v,450);else{v.primalCharm=choice+1;if(choice===0)v.flamingArms=true;else tag(v,'primalCharm',choice===1?{attackSpeed:1.7,moveSpeed:1.15}:{armor:15},Infinity);}b.cooldown=11;}break;}
 }
 return true;
}
export function zoneTick(g,dt){
 for(const z of g.zones||[]){if(z.globalStorm){if(g.time<z.until)for(const v of g.liveUnits(1-z.source.team).filter(v=>!z.seen.has(v.id))){z.seen.add(v.id);status(g,v,'Temple of Tempest',{dot:20},z.until-g.time,z.source);status(g,v,'Temple of Tempest slow',{attackSpeed:.7,moveSpeed:.7,miss:.65},z.slowUntil-g.time,z.source);}continue;}const duration=Math.max(0,Math.min(dt,z.until-(g.time-dt)));if(!duration)continue;const targets=g.liveUnits(1-z.source.team).filter(v=>sdist(v,z)<z.radius&&(z.air===undefined||isAirborne(g,v)===z.air));if(z.waves!==undefined){while(g.time>=z.next&&z.next<z.until&&z.waves>0){for(const v of targets){g.hit(v,z.impact,z.source,true);if(z.afterDot)status(g,v,'starstone-dot',{dot:z.afterDot},3,z.source);}z.waves--;z.next+=z.interval;}}else for(const v of targets){if(z.plague){if(v.statuses?.putrefy?.until>g.time||v.plagueTick===g.time)continue;v.plagueTick=g.time;}if(z.dps)g.hit(v,z.dps*duration,z.source,true);if(z.status)status(g,v,'zone-'+z.source.id,z.status,.2,z.source);}if((z.nextVisual||0)<=g.time){emitAbilityImpact(g,z,z.visualName||z.source.def.name);z.nextVisual=g.time+.55;}}
 g.zones=(g.zones||[]).filter(z=>z.until>g.time);
}
