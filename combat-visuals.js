import {drawTidePulse,drawTideTrail} from './tide-effects.js';
import {drawBlightedPulse,drawBlightedTrail} from './blighted-effects.js';
import {drawBambooPulse,drawBambooTrail} from './bamboo-effects.js';
import {projectilePlacement,projectileReleaseDelay} from './projectile-art.js';
import {drawClockworkPulse,drawClockworkTrail} from './clockwork-effects.js';
import {drawHavocPulse,drawHavocTrail} from './havoc-effects.js';
import {drawSunbornPulse,drawSunbornTrail} from './sunborn-effects.js';
import {drawNamedPulse,drawNamedTrail} from './spell-art.js';
import { abilityTheme } from './ability-art.js';
import { drawAbilityPulse, drawSpellTrail } from './battle-animation.js';
function combatConcealment(unit){return {cloaked:unit.cloaked,sleepUntil:unit.sleepUntil,revealedUntil:unit.revealedUntil};}
export function emitAbilityImpact(g,target,name){
 if(!name||!Number.isFinite(target.x)||!Number.isFinite(target.y))return;
 target.visualImpactTimes??={};
 if((target.visualImpactTimes[name]??-99)>g.time-.35)return;
 target.visualImpactTimes[name]=g.time;
 g.effects.push({type:'combat-impact',spell:name,race:g.visualAbility?.source.def?.race||target.def?.race,...combatConcealment(target),targetId:target.id,theme:abilityTheme(name),x:target.x,y:target.y,team:target.team,life:.55,maxLife:.55});
}
export function emitSpellTrail(g,source,target,spell,delay=0,fromImpact=false){
 if(!fromImpact&&source.visualAttackAt===g.time)delay=Math.max(delay,projectileReleaseDelay(source));
 const life=.45;
 g.effects.push({...projectilePlacement(source,target,g,delay,fromImpact,spell==='Salvo'||spell==='Brainjumbler Bomb'||spell==='Mending Mist'),type:'combat-bolt',spell,race:source.def?.race,theme:abilityTheme(spell),x:source.x,y:source.y,tx:target.x,ty:target.y,sourceId:source.id,...combatConcealment(source),end:{type:target.type,team:target.team,...combatConcealment(target)},targetId:target.id,team:source.team,life:life+delay,maxLife:life});
}
const customSpellTrails=new Set(['Sunbeam Strike','Thunder Rod','Flame Dart','Purging Radiance','Salvo','Brainjumbler Bomb','Power Burst','Flickering Lights']);
export const combatColors={Normal:'#f3dfb0',Pierce:'#e4c887',Siege:'#ffae65',Magic:'#bd9cff',Chaos:'#ff697e',Hero:'#ffe078',Spells:'#82dfff'};
const numberCaches=new WeakMap();
export function emitCombat(g,target,source,amount,kind,type='Spells',label=''){
 if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.y))return;
 let numbers=numberCaches.get(g.effects);
 if(!numbers){numbers=new WeakMap();numberCaches.set(g.effects,numbers);}
 let active=numbers.get(target);
 if(!active){active={};numbers.set(target,active);}
 const old=active[kind];
 if(old?.life>.65){old.amount+=amount;return;}
 const color=kind==='heal'?'#96ffc0':combatColors[type]||'#fff';
 const effect={type:'combat-number',...combatConcealment(target),targetId:target.id,x:target.x,y:target.y,amount,kind,color,label,team:target.team,life:1.1,maxLife:1.1};
 g.effects.push(effect);active[kind]=effect;
 if(kind==='damage'&&source&&!customSpellTrails.has(g.visualAbility?.name)&&!source.visualSpell&&Number.isFinite(source.x)&&Math.hypot(source.x-target.x,source.y-target.y)>35)g.effects.push({...projectilePlacement(source,target,g),type:'combat-bolt',sourceId:source.id,targetId:target.id,...combatConcealment(source),end:{type:target.type,team:target.team,...combatConcealment(target)},x:source.x,y:source.y,tx:target.x,ty:target.y,color,spell:g.visualAbility&&g.visualAbility.source.id===source.id?g.visualAbility.name:source.def?.name,theme:g.visualAbility&&g.visualAbility.source.id===source.id?abilityTheme(g.visualAbility.name):source.type==='building'?abilityTheme(source.mode||source.def.name):null,attackType:type,team:source.team,life:.35,maxLife:.35});
 if(g.effects.length>1800)for(const expired of g.effects.splice(0,g.effects.length-1800))expired.life=0;
}
export function emitStatus(g,u,key,values,source){
 u.visualStatusTimes??={};if((u.visualStatusTimes[key]??-99)>g.time-2)return;u.visualStatusTimes[key]=g.time;
 const bad=source&&source.team!==u.team;
 g.effects.push({type:'combat-number',x:u.x,y:u.y,targetId:u.id,kind:'status',race:source?.def?.race||u.def?.race,...combatConcealment(u),theme:abilityTheme(key),amount:0,label:key.replace(/^aura(-dot)?-/,'').replace(/-/g,' '),color:bad?'#ffc191':'#a8f4df',team:u.team,life:1.3,maxLife:1.3});
}
export function drawCombatEffect(c,e){
 if(!e.type.startsWith('combat-'))return false;
 const progress=1-e.life/e.maxLife;c.save();c.globalAlpha=Math.min(1,e.life*3);c.strokeStyle=e.color;c.fillStyle=e.color;c.lineWidth=2;
 if(e.type==='combat-impact'){if(!((e.race==='Tidecallers'||e.spell?.startsWith('Tidecaller '))&&drawTidePulse(c,e.spell.replace(/^Tidecaller /,''),e.x,e.y,progress))&&!drawBlightedPulse(c,e.spell,e.x,e.y,progress,e.race)&&!(e.race==='Bamboo Dominion'&&drawBambooPulse(c,e.spell,e.x,e.y,progress))&&!drawClockworkPulse(c,e.spell,e.x,e.y,progress)&&!drawSunbornPulse(c,e.spell,e.x,e.y,progress)&&!drawHavocPulse(c,e.spell,e.x,e.y,progress)&&!drawNamedPulse(c,e.spell,e.x,e.y,progress)&&!drawBambooPulse(c,e.spell,e.x,e.y,progress))drawAbilityPulse(c,e.theme,e.x,e.y,progress);}
 else if(e.type==='combat-number'){
  if(e.kind==='status'){
    if(!(e.race==='Tidecallers'&&drawTidePulse(c,e.label,e.x,e.y,progress))&&!drawBlightedPulse(c,e.label,e.x,e.y,progress,e.race)&&!(e.race==='Bamboo Dominion'&&drawBambooPulse(c,e.label,e.x,e.y,progress))&&!drawClockworkPulse(c,e.label,e.x,e.y,progress)&&!drawSunbornPulse(c,e.label,e.x,e.y,progress)&&!drawHavocPulse(c,e.label,e.x,e.y,progress)&&!drawNamedPulse(c,e.label,e.x,e.y,progress)&&!drawBambooPulse(c,e.label,e.x,e.y,progress))drawAbilityPulse(c,e.theme,e.x,e.y,progress);
    c.restore();return true;
  }
  if(e.theme)drawAbilityPulse(c,e.theme,e.x,e.y,progress);
  const y=e.y-25-progress*38;c.font='bold 12px Segoe UI';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#102119';
  const text=e.label||(e.kind==='heal'?'+':'−')+Math.max(1,Math.round(e.amount));c.strokeText(text,e.x,y);c.fillText(text,e.x,y);
  if(e.kind==='heal'){c.beginPath();c.arc(e.x,e.y,14+progress*24,0,Math.PI*2);c.strokeStyle=e.color;c.lineWidth=2;c.stroke();}
 }else if(e.spell&&(drawTideTrail(c,e,progress)||drawBlightedTrail(c,e,progress)||((e.spell!=='Salvo'||e.race==='Bamboo Dominion')&&drawBambooTrail(c,e,progress))||drawClockworkTrail(c,e,progress)||drawSunbornTrail(c,e,progress)||drawHavocTrail(c,e,progress)||drawNamedTrail(c,e,progress))){
  // The projectile has its own silhouette.
 }else if(e.theme){
  drawSpellTrail(c,e,progress);
 }else{
  const p=Math.min(1,progress*1.8),x=e.x+(e.tx-e.x)*p,y=e.y+(e.ty-e.y)*p;
  c.beginPath();c.moveTo(e.x+(e.tx-e.x)*Math.max(0,p-.18),e.y+(e.ty-e.y)*Math.max(0,p-.18));c.lineTo(x,y);c.stroke();
  c.beginPath();c.arc(x,y,e.attackType==='Siege'?7:4,0,Math.PI*2);c.fill();
  if(p===1){c.beginPath();c.arc(e.tx,e.ty,6+progress*15,0,Math.PI*2);c.stroke();}
 }
 c.restore();return true;
}
export function drawIceShell(c,r,time){
 c.save();c.fillStyle='#86ddfa55';c.strokeStyle='#d9faff';c.lineWidth=1.5;
 c.beginPath();c.moveTo(-r,3);c.lineTo(-r*.7,-r);c.lineTo(-r*.18,-r*1.38);c.lineTo(r*.7,-r*1.15);c.lineTo(r,2);c.lineTo(r*.4,r*.45);c.lineTo(-r*.5,r*.5);c.closePath();c.fill();c.stroke();
 c.globalAlpha*=.55+.25*Math.sin(time*4);c.beginPath();c.moveTo(-r*.7,-r);c.lineTo(-r*.22,-r*.2);c.lineTo(-r*.5,r*.5);c.moveTo(-r*.22,-r*.2);c.lineTo(r*.7,-r*1.15);c.stroke();c.restore();
}
export function drawUnitStates(c,u,time,r=u.radius||12,cloakRing=true){
 const entries=Object.entries(u.statuses||{}).filter(([,s])=>s.until>time);
 const frozen=entries.some(([name,s])=>(s.stun||s.dot)&&['Rod of Frost','Icy Spears','winterIce','Greater Rime Hurler'].includes(name));
 const stun=u.stunnedUntil>time||entries.some(([,s])=>s.stun),root=entries.some(([,s])=>s.root),poison=u.burnUntil>time||entries.some(([,s])=>s.dot),shield=u.barrier||entries.some(([,s])=>s.armor>0),slow=entries.some(([,s])=>s.moveSpeed<1||s.attackSpeed<1),buff=entries.some(([,s])=>s.damage>1||s.attackSpeed>1);
 c.save();c.lineWidth=2;
 if(u.statuses?.['Icy Ward']?.until>time){
   c.save();c.rotate(.12*Math.sin(time*2));c.strokeStyle='#c5f7ff';c.lineWidth=2;
   for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);c.beginPath();c.moveTo(r+7,-5);c.lineTo(r+11,0);c.lineTo(r+7,5);c.stroke();}c.restore();
 }
 if(shield){c.strokeStyle=u.barrier==='crimson'?'#fc6783':'#80e4ff';c.beginPath();c.ellipse(0,0,r+7,r+11,0,0,Math.PI*2);c.stroke();}
 if(root){c.strokeStyle='#d6c39b';for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(-r-5,i*6);c.lineTo(r+5,i*6);c.stroke();}for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(i*6,-r-5);c.lineTo(i*6,r+5);c.stroke();}}
 if(frozen){drawIceShell(c,r,time);}else if(poison){c.fillStyle='#a9e775';for(let i=0;i<3;i++){c.beginPath();c.arc(Math.cos(time*2+i*2)*r,-r-3-(time*12+i*7)%15,2.5,0,Math.PI*2);c.fill();}}
 if(stun&&!frozen){c.fillStyle='#ffe280';c.font='bold 15px Segoe UI';c.textAlign='center';c.fillText('✦',Math.sin(time*4)*9,-r-14);}
 if(slow){c.strokeStyle='#9ecbff';c.beginPath();c.arc(0,0,r+5,0,Math.PI*2);c.stroke();}
 if(buff){c.fillStyle='#ffd980';c.font='bold 14px Segoe UI';c.fillText('↑',r+7,-3);}
 if(cloakRing&&u.cloaked){c.strokeStyle='#b5a4de';c.setLineDash([3,3]);c.beginPath();c.arc(0,0,r+5,0,Math.PI*2);c.stroke();}
 c.restore();
}

export function applyHealing(g,target,amount,source=null){
 if(target.hp<=0||amount<=0||!Number.isFinite(amount))return 0;
 const before=target.hp;
 const ethereal=Object.values(target.statuses||{}).some(s=>s.ethereal&&s.until>g.time);
 target.hp=Math.min(target.maxHP,target.hp+amount*(ethereal?1.66:1));
 const restored=target.hp-before;
 if(restored>0)emitCombat(g,target,source,restored,'heal');
 return restored;
}
