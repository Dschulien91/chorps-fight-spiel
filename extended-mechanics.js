import {DATA} from './data.js';
import {status,abilitiesOf,modifiers} from './abilities.js';
import {isFlying,isAirborne} from './flight.js';
import {applyHealing,emitStatus,emitCombat,emitAbilityImpact,emitSpellTrail} from './combat-visuals.js';
import {TEST_RULES} from './test-rules.js';
const mechDist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const mechanical=u=>/Tank|Automaton|Rotorcraft|Whirlwing|Engine|Sawrig|Walker|Ship|Thrower|Launcher|Minelayer|Missileer/i.test(u.def?.name||'');
export function removePositiveEffects(u){
 for(const [key,s] of Object.entries(u.statuses||{}))if(s.armor>0||s.damage>1||s.attackSpeed>1||s.moveSpeed>1||s.regen>0||s.reflect>0||s.damageTaken<1)delete u.statuses[key];
 if(u.clanBenediction){u.maxHP-=200;u.flatDamage=Math.max(0,(u.flatDamage||0)-20);u.clanBenediction=null;}
 if(u.lightswornHP){u.maxHP-=100;u.lightswornHP=false;}
 if(u.dynamo){u.maxHP-=150;u.dynamo=false;}
 u.hp=Math.min(u.hp,u.maxHP);u.graniteUntil=0;u.hasteUntil=0;u.leechUntil=0;u.barrier=null;u.wildProtection=false;u.flamingArms=false;u.primalCharm=null;
}
export function inCone(origin,aim,v,length=TEST_RULES.coneLength){const dx=aim.x-origin.x,dy=aim.y-origin.y,d=Math.hypot(dx,dy)||1,x=v.x-origin.x,y=v.y-origin.y,r=Math.hypot(x,y);return r<=length&&r>0&&(x*dx+y*dy)/(r*d)>=Math.cos(TEST_RULES.coneHalfAngle);}
export function clearEffects(u){removePositiveEffects(u);u.statuses={};for(const k of ['sleepUntil','stunnedUntil','sunderUntil','slowUntil','weakenUntil','fatigueUntil','burnUntil','graniteUntil','hasteUntil','leechUntil','revealedUntil','forcedUntil'])u[k]=0;u.barrier=null;u.cloaked=false;u.wakingStrike=false;u.grounded=false;u.wildProtection=false;u.flamingArms=false;u.primalCharm=null;u.causticLoss=0;u.talonLoss=0;}
export function blockBuildingEffect(g,u,source,eraser=false){
 if(!source||source.type!=='building'||source.team===u.team)return false;
 if(u.blockedBuilding?.source===source.id&&u.blockedBuilding.time===g.time)return true;
 const blocked=()=>{u.blockedBuilding={source:source.id,time:g.time};return true;};
 if(u.def?.name==='Gremlin Sawrig'){u.meltdownHits=Math.min(4,(u.meltdownHits||0)+1);u.statuses??={};u.statuses.meltdown={attackSpeed:1+u.meltdownHits*.5,until:Infinity};emitAbilityImpact(g,u,'Motor Meltdown');if(g.random()<.6)return blocked();}
 if(!u.barrier)return false;
 if(!eraser||u.barrier==='crimson')emitAbilityImpact(g,u,u.barrier==='crimson'?'Crimson Power Barrier':'Azure Power Barrier');
 if(eraser){if(u.barrier==='crimson'){u.barrier=null;delete u.statuses?.barrier;return blocked();}return false;}
 if(u.barrier==='crimson'){applyHealing(g,u,u.maxHP,source);u.barrier='azure';u.statuses??={};u.statuses.barrier={armor:2,until:Infinity};}
 else {u.barrier=null;delete u.statuses?.barrier;}
 return blocked();
}
export function reflectAttack(g,target,amount,source,spell){
 if(spell||!source||source.retaliation||source.reflected||source.def?.attackType!=='Pierce'||source.def?.range<=150)return false;
 if(!abilitiesOf(target).some(a=>a.name==='Huge Bulwark')||g.random()>=.5)return false;
 const real=g.units.find(u=>u.id===source.id)||g.buildings.find(b=>b.id===source.id)||source;
 g.hit(real,amount,{...target,def:{...target.def,attackType:'Pierce'},reflected:true,retaliation:true},false,false,true);emitStatus(g,target,'Reflexion',{},target);return true;
}
export function disableBuilding(g,target,until,source){
 const shield=g.buildings.some(b=>b.hp>0&&b.enabled!==false&&b.buildLeft<=0&&b.team===target.team&&b.def.name==='Dynamo Station'&&mechDist(b,target)<180);
 if(shield||blockBuildingEffect(g,target,source))return false;target.disabledUntil=Math.max(target.disabledUntil||0,until);return true;
}
export function manaBuilding(b){
 if(b.def.name==='Surf Warden'||b.def.unitName)return false;
 return DATA.abilities.some(a=>a.owner===b.def.name&&a.race===b.def.race&&a.cooldown>0)||['Heavenly Qi Tower'].includes(b.def.name);
}
export function prepareMana(b,dt,regenAdjustment=0){if(!manaBuilding(b))return;b.maxMana??=TEST_RULES.buildingMana;b.mana??=b.maxMana;b.mana=Math.min(b.maxMana,b.mana+dt*Math.max(0,(b.def.name==='Arc Tower'?50:TEST_RULES.buildingRegen)+regenAdjustment));}
export const castCost=b=>b.def.name==='Arc Tower'?5:TEST_RULES.buildingCastCost;
export function launchProjectile(g,b,point,kind='qi'){
 const distance=mechDist(b,point),speed=kind==='qi'?TEST_RULES.qiSpeed:260;
 const raw=kind==='qi'?(b.def.min||265)+g.random()*Math.max(0,(b.def.max||266)-(b.def.min||265)):kind==='bombard'?300+100*g.random():270;
 g.projectiles??=[];g.projectiles.push({x:b.x,y:b.y,visualX:b.x,visualY:b.y-(kind==='qi'?32:0),fromX:b.x,fromY:b.y,tx:point.x,ty:point.y,source:b,kind,raw,elapsed:0,duration:Math.max(.1,distance/speed),hit:new Set()});emitStatus(g,b,kind==='wave'?'Tidal Wall':kind==='qi'?'Celestial Bombard':'Shelling',{},b);
}
export function extendedBuilding(g,b,dt){
 const name=b.def.name;
 if(!['Scrap Pile','Heavenly Qi Tower','Bombard','Surf Warden','Arc Tower'].includes(name))return false;
 b.cooldown-=dt;
 if(name==='Scrap Pile'){
  g.repairers??=[];if(!g.repairers.some(r=>r.home===b.id)){const u=g.spawn(b);if(u){u.home=b.id;u.invulnerable=true;u.repairer=true;g.repairers.push(u);emitAbilityImpact(g,u,'Unsalaried Apprentices');}}return true;
 }
 if(b.cooldown>0)return true;
 if(name==='Arc Tower'){const v=g.pick(g.liveUnits(1-b.team).filter(v=>g.view(b.owner).visible(v)&&mechDist(v,b)<(b.def.range||800)*.28));if(v){g.hit(v,25*(g.buildings.some(d=>d.team===b.team&&d.hp>0&&d.enabled!==false&&d.buildLeft<=0&&!(d.disabledUntil>g.time)&&d.def.name==='Dynamo Station'&&mechDist(d,b)<180)?1.25:1),b,true);b.cooldown=.1;}return true;}
 if(name==='Heavenly Qi Tower'){
  let aim=b.aim;if(!aim&&g.players[b.owner].ai)aim=g.pick(g.spellTargets(b).filter(v=>!isAirborne(g,v)&&mechDist(v,b)>=TEST_RULES.qiMinimum));
  if(aim&&mechDist(b,aim)>=TEST_RULES.qiMinimum){launchProjectile(g,b,aim);b.cooldown=b.def.cooldown||7.5;}return true;
 }
 if(name==='Bombard'){const x=b.team?60+g.random()*1680:5460+g.random()*1680;launchProjectile(g,b,{x,y:130+g.random()*1940},'bombard');b.cooldown=15;return true;}
 const v=g.pick(g.spellTargets(b));if(v){launchProjectile(g,b,v,'wave');b.cooldown=15;}return true;
}
export function extendedWorldTick(g,dt){
 const claimed=new Set();
 for(const r of g.repairers||[]){const home=g.buildings.find(b=>b.id===r.home&&b.hp>0);if(!home||!home.enabled||home.disabledUntil>g.time)continue;
  const targets=[...g.liveUnits(r.team).filter(mechanical),...g.buildings.filter(b=>b.hp>0&&b.team===r.team)];
  let target=targets.find(v=>v.id===r.target&&v.hp<v.maxHP&&!claimed.has(v.id));
  target??=targets.filter(v=>v.hp<v.maxHP&&!claimed.has(v.id)).sort((a,b)=>mechDist(a,r)-mechDist(b,r))[0];r.target=target?.id;if(!target)continue;claimed.add(target.id);
  const d=mechDist(r,target);if(d>45){const step=Math.min(d-45,TEST_RULES.repairSpeed*dt);r.visualMoveYaw=Math.atan2(target.y-r.y,target.x-r.x);r.x+=(target.x-r.x)/d*step;r.y+=(target.y-r.y)/d*step;
   if(step>0){r.visualMoveAt=g.time;r.visualTravel=(r.visualTravel||0)+step;}
  }else{
   if((r.repairVisualAt??0)<=g.time){emitSpellTrail(g,r,target,'Clockwork Repair');r.repairVisualAt=g.time+.45;}
   applyHealing(g,target,TEST_RULES.repairPerSecond*dt,r);
  }
 }
 g.repairers=(g.repairers||[]).filter(r=>{const alive=g.buildings.some(b=>b.id===r.home&&b.hp>0);if(!alive)r.hp=0;return alive;});
 for(const p of g.projectiles||[]){p.elapsed+=dt;const t=Math.min(1,p.elapsed/p.duration),old={x:p.x,y:p.y};p.x=p.fromX+(p.tx-p.fromX)*t;p.y=p.fromY+(p.ty-p.fromY)*t;
  if(p.kind==='wave')for(const u of g.liveUnits(1-p.source.team).filter(u=>!isAirborne(g,u)||u.grounded)){
   const dx=p.x-old.x,dy=p.y-old.y,l=dx*dx+dy*dy;const f=l?Math.max(0,Math.min(1,((u.x-old.x)*dx+(u.y-old.y)*dy)/l)):0;
   if(!p.hit.has(u.id)&&Math.hypot(u.x-old.x-f*dx,u.y-old.y-f*dy)<=50){p.hit.add(u.id);g.hit(u,270,p.source,true);}
  }
  else if(t>=1){const targets=[...g.liveUnits(1-p.source.team).filter(u=>!isAirborne(g,u)||u.grounded),...g.buildings.filter(b=>b.hp>0&&b.team!==p.source.team),...g.castles.filter(b=>b.team!==p.source.team)];
   for(const u of targets.filter(u=>mechDist(u,p)<TEST_RULES.area)){const building=u.type!=='unit';let n=p.raw;
    if(p.kind==='qi'){n*=mechDist(u,p)<25?1:.75;if(building&&/20%/.test(p.source.def.abilities))n*=.2;}
    g.hit(u,n,{...p.source,def:{...p.source.def,attackType:p.kind==='qi'?'Chaos':'Siege'}},false,false,true);if(p.kind==='bombard')g.hit(u,20,p.source,true);
   }if(p.kind==='qi')emitAbilityImpact(g,{x:p.x,y:p.y,team:p.source.team},'Celestial Bombard');
    else g.effects.push({type:'fire',x:p.x,y:p.y,team:p.source.team,life:.6,maxLife:.6});
  }
 }
 g.projectiles=(g.projectiles||[]).filter(p=>p.elapsed<p.duration);
}
export function extraAttack(g,u,target,damage){
 const rows=abilitiesOf(u);
 let foeList;
 const getFoes=()=>foeList??=g.liveUnits(1-u.team);
 for(const a of rows){const t=a.text;
  if(['Flame Breath','Cadaver Rod'].includes(a.name)&&g.random()<Number(t.match(/(\d+)% chance/)?.[1]||0)/100){const n=Number(t.match(/deals (\d+) spell/)?.[1]);for(const v of getFoes().filter(v=>inCone(u,target,v)))g.hit(v,n,u,true);emitStatus(g,u,a.name,{},u);}
  if(a.name==='Venom Spittle'&&g.random()<.35)for(const v of getFoes().filter(v=>mechDist(v,target)<100))status(g,v,a.name,{dot:v===target?4:20,armor:-4,attackSpeed:.7,moveSpeed:.8},5,u);
  if(a.name==='Molten Pitch'){g.zones??=[];g.zones.push({x:target.x,y:target.y,radius:100,until:g.time+2.5,dps:48,visualName:a.name,source:u,air:false});}
  if(a.name==='Power Burst'){const initial=[target,...getFoes().filter(v=>v!==target&&mechDist(v,target)<180)].slice(0,3);for(const hit of initial)if(g.random()<.15)[hit,...getFoes().filter(v=>v!==hit&&mechDist(v,hit)<180)].slice(0,8).reduce((previous,v,i)=>{
    if(previous!==v)emitSpellTrail(g,previous,v,a.name,i*.035,true);
    if(i===0)emitAbilityImpact(g,v,a.name);
    g.hit(v,50*.85**i,u,true);return v;
   },hit);}
  if(a.name==='Rockslide'&&g.random()<.4){g.hit(target,100,u,true);status(g,target,'Rockslide',{stun:true},10,u);}
 }
 if(u.def.name==='Brute King'&&!u.fastHits&&g.random()<TEST_RULES.bruteChance){u.fastHits=TEST_RULES.bruteHits+1;emitStatus(g,u,'Schnelle Schlagfolge (Testdaten)',{},u);}
}
export function extraReaction(g,u,source,damage,spell){
 if(!source||damage<=0||source.retaliation)return;
 if(abilitiesOf(u).some(a=>a.name==='Birdstalker')&&source.type==='unit'&&isAirborne(g,source)){u.forcedTarget=source.id;u.forcedUntil=g.time+5;}
 if(!spell&&source.def?.range<=150){
  const ward=u.statuses?.['Icy Ward'];if(ward?.until>g.time)status(g,source,'Icy Ward slow',{attackSpeed:.7,moveSpeed:.7},ward.armor>=7?6:4,u);
  const spikes=u.statuses?.['aura-spikes'];if(spikes?.until>g.time){
   g.hit(source,damage*.35,{...u,retaliation:true},false,true,true);
   emitAbilityImpact(g,source,'Spikes Aura');
  }
 }
}
