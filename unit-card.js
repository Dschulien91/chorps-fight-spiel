import { DAMAGE_TABLE,RULES } from './engine.js';
import { abilityImage } from './ability-art.js';
import { modifiers, abilitiesOf } from './abilities.js';
import { isFlying, attackProfile, unitAttackReach } from './flight.js';
import { DATA } from './data.js';
import { unitPortrait, typeIcon } from './unit-art.js';

const cardEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const shownUnitRange=range=>Math.round(unitAttackReach(range,RULES.scale)/RULES.scale);
const cardNumber=n=>Number(n).toLocaleString('de-DE',{maximumFractionDigits:2});
export function legendaryCost(def){
  const slots=def?.food||0;
  return slots?`<span class="cost-legendary" title="Vom Gebäude belegte Plätze im Legendär-Limit">◈ ${slots} ${slots===1?'Legendärplatz':'Legendärplätze'}</span>`:'';
}
export function activeUnitEffects(u,p,time){
 const out=[],add=(name,text,until=Infinity,bad=false,race)=>{if(until>time)out.push({name,text,until,bad,race});};
 const labels={armor:'Rüstung',regen:'Heilung/s',damage:'Schaden',damageTaken:'Erlittener Schaden',attackSpeed:'Angriffstempo',moveSpeed:'Bewegungstempo',miss:'Fehlschlagchance',dot:'Schaden/s',reflect:'Reflexion',stun:'Betäubt',root:'Bewegungsunfähig',grounded:'Am Boden',ethereal:'Ätherisch'};
 for(const [name,s] of Object.entries(u.statuses||{})){
  const parts=[],negative=[];
  for(const [k,label] of Object.entries(labels))if(s[k]!==undefined&&s[k]!==false){const n=s.decay&&['damage','damageTaken','attackSpeed','moveSpeed'].includes(k)?1+(s[k]-1)*Math.max(0,(s.until-time)/(s.until-s.started)):s[k],factor=['damage','damageTaken','attackSpeed','moveSpeed'].includes(k);parts.push(label+': '+(typeof n==='boolean'?'ja':factor?Math.round((n-1)*100)+' %':['miss','reflect'].includes(k)?Math.round(n*100)+' %':cardNumber(n)));negative.push(['stun','root','grounded','dot','miss'].includes(k)||k==='damageTaken'&&n>1||['damage','attackSpeed','moveSpeed'].includes(k)&&n<1||['armor','regen'].includes(k)&&n<0);}
  add(name,parts.join(' · ')||'Aktiver Fähigkeitseffekt',s.until,negative.some(Boolean),s.source?.def?.race);
 }
 for(const [key,name,text,bad] of [
 ['sleepUntil','Schlaf','Unsichtbar und handlungsunfähig',true],['graniteUntil','Granite','+8 Rüstung',false],['hasteUntil','Haste','+100 % Bewegungstempo',false],['stunnedUntil','Betäubung','Kann sich nicht bewegen oder angreifen',true],['sunderUntil','Rüstungsbruch','−4 Rüstung',true],['slowUntil','Verlangsamung','−40 % Bewegungstempo',true],['weakenUntil','Schwächung','Verringerter Angriffsschaden',true],['fatigueUntil','Erschöpfung','Langsamere Angriffe',true],['burnUntil','Brennen','20 Zauberschaden/s',true],['leechUntil','Lebensraub','Heilt durch Angriffe',false],['revealedUntil','Aufgedeckt','Für Gegner sichtbar',true],['forcedUntil','Erzwungenes Ziel','Zielwahl vorgegeben',true]])add(name,text,u[key]||0,bad);
 if(u.cloaked)add('Unsichtbar','Für Verbündete sichtbar; Gegner benötigen Aufdeckung.');
 if(u.barrier)add('Barriere',String(u.barrier));
 if(u.clanBenediction)add('Clan Benediction','+200 maximale HP · +20 Schaden');
 if(u.lightswornHP)add('Lightsworn','+100 maximale HP');
 if(u.flamingArms)add('Flaming Arms','Zusätzlicher Flächenschaden');
 if(u.wildProtection)add('Wild Protection','Aktiver Schutz');
 if(u.primalCharm)add('Primal Charm','Aktiver Elementarschutz');
 if(u.illusion)add('Illusion','Beschworene Kopie');
 if(u.caged)add('Eingeschlossen','Bodeneinheit durch Gebäude eingeschlossen',Infinity,true);
 if(u.perkDamage&&u.perkDamage!==1)add('Produktionsbonus','Schaden: '+Math.round((u.perkDamage-1)*100)+' %',Infinity,u.perkDamage<1);
 if(p){
  add('Twofold Might','+100 % Schaden',p.buffs?.twofold||0);add('Fourfold Might','+300 % Schaden',p.buffs?.fourfold||0);add('Team-Haste','+100 % Bewegungstempo',p.buffs?.haste||0);
  if(p.items?.drums)add('War Drums','+33 % Schaden');if(p.items?.horn)add('Groove Horn','+30 % Angriffstempo · +15 % Bewegungstempo');
  if(p.perk)add(p.perk,'Aktiver Spieler-Perk'+(p.perk==='Full Throttle'?(p.throttle?' · aktiviert':' · deaktiviert'):''));
 }
 return out;
}
function effectIcons(effects){return effects.length?effects.map(e=>`<button type="button" class="active-effect ${e.bad?'debuff':'buff'}" title="${cardEscape(e.name+' — '+e.text)}" aria-label="${cardEscape((e.bad?'Debuff: ':'Buff: ')+e.name+' — '+e.text)}">${abilityImage({name:e.name.replace(/^aura(?:-dot)?-/,''),text:e.text,race:e.race})}<span>${e.bad?'−':'+'}</span><small data-effect-until="${e.until}"></small></button>`).join(''):'<span class="no-effects">Keine aktiven Effekte</span>';}
function effectStrip(u,p,time){if(!u)return '';return `<section class="active-effects"><h4>Buffs & Debuffs</h4><div class="effect-icons">${effectIcons(activeUnitEffects(u,p,time))}</div></section>`;}
function refreshEffects(host,u,p,time){const el=host.querySelector('.effect-icons');if(!el)return;const effects=activeUnitEffects(u,p,time),key=JSON.stringify(effects.map(e=>[e.name,e.bad,e.race]));if(el.dataset.effects!==key){el.innerHTML=effectIcons(effects);el.dataset.effects=key;}for(const [i,button] of [...el.querySelectorAll('.active-effect')].entries()){const e=effects[i],label=button.querySelector('[data-effect-until]'),until=e.until;button.title=e.name+' — '+e.text;button.setAttribute('aria-label',(e.bad?'Debuff: ':'Buff: ')+button.title);label.dataset.effectUntil=until;label.textContent=Number.isFinite(until)?Math.ceil(Math.max(0,until-time))+'s':'∞';}}
export function unitCardValues(u,live=null,player=null,time=0){
  const hp=Math.max(0,live?.hp??u.hp),maxHP=live?.maxHP??u.hp;
  const maxMana=Math.max(0,u.mana||0),mana=Math.min(maxMana,Math.max(0,live?.mana??maxMana));
  return {hp,maxHP,mana,maxMana,manaPercent:maxMana?100*mana/maxMana:0,percent:maxHP>0?Math.max(0,Math.min(100,hp/maxHP*100)):0,
    damage:`${cardNumber(u.min)}–${cardNumber(u.max)}`,interval:cardNumber(u.cooldown),armor:cardNumber(u.armor)};
}
export function attackTargetsLabel(u){
 const air=!!attackProfile(u,{type:'unit',def:{name:'Air',flying:true}}),ground=!!attackProfile(u,{type:'unit',def:{name:'Ground',flying:false}});
 return air?(ground?'Boden & Luft':'NUR LUFTZIELE'):'NUR BODENZIELE';
}
export function quickAbilities(u,live=null){
 const rows=live?abilitiesOf(live):DATA.abilities.filter(a=>a.race===u.race&&a.owner===u.name);
 return `<section class="quick-abilities"><h4>Zauber & Spezialfähigkeiten</h4><div class="spell-grid">${rows.length?rows.map(a=>`<button class="spell-tile" data-ability-info="${cardEscape(a.name)}" data-ability-description="${cardEscape(a.text)}" data-ability-cooldown="${a.cooldown||0}" data-ability-mana="${a.mana||0}" title="${cardEscape(a.text)}">${abilityImage(a)}<b>${cardEscape(a.name)}</b><span data-cast="${cardEscape(a.name)}">${a.cooldown>0?a.cooldown+' s · '+(a.mana||0)+' Mana':'Passiv / Angriffseffekt'}</span></button>`).join(''):'<p>Keine besonderen Fähigkeiten.</p>'}</div><div class="spell-inspector" hidden></div></section>`;
}
export function unitCard(u,{live=null,player=null,time=0,compact=false,context='EINHEITENVORSCHAU · GRUNDWERTE'}={}){
  const v=unitCardValues(u,live,player,time);
  const mode=(u.targets||'').includes('melee')?'melee':'ranged';
  const type=(kind,name)=>`<button class="unit-type" data-damage-table="${kind}" data-damage-type="${cardEscape(name)}" aria-label="${kind==='attack'?'Angriffstyp':'Rüstungstyp'}: ${cardEscape(name)}${kind==='attack'?' · '+(mode==='melee'?'Nahkampf':'Fernkampf'):''} – Schadenstabelle öffnen"><img src="${typeIcon(name,kind,kind==='attack'?mode:'')}" alt="" width="64" height="64"><span role="tooltip">${cardEscape(name)}${kind==='attack'?' · '+(mode==='melee'?'Nahkampf':'Fernkampf'):''} · Tabelle öffnen</span></button>`;
  return `<article class="unit-card ${compact?'unit-card-compact':''}" data-unit-card="${live?.id??'preview'}">
    <div class="unit-identity"><img class="unit-portrait" src="${unitPortrait(u,DATA.buildings)}" alt="Porträt: ${cardEscape(u.name)}" width="160" height="160"><div class="unit-health" role="progressbar" aria-label="Lebenspunkte" aria-valuemin="0" aria-valuemax="${v.maxHP}" aria-valuenow="${Math.floor(v.hp)}"><i style="width:${v.percent}%"></i><b>${Math.floor(v.hp)}/${v.maxHP} HP</b></div>${compact&&live&&v.maxMana>0?`<div class="unit-health unit-mana" role="progressbar" aria-label="Mana" aria-valuemin="0" aria-valuemax="${v.maxMana}" aria-valuenow="${Math.floor(v.mana)}"><i style="width:${v.manaPercent}%"></i><b>${Math.floor(v.mana)}/${v.maxMana} Mana</b></div>`:''}</div>
    <div class="unit-card-body"><header><span class="eyebrow">${cardEscape(context)}</span><h3>${cardEscape(u.name)}</h3><span class="unit-faction">${cardEscape(u.race)}${u.legendary?' · Legendär':''}</span>${u.legendary?legendaryCost(DATA.buildings.find(b=>b.race===u.race&&b.unitName===u.name)):''}<p class="unit-flight">${isFlying(u)?'♧ Flugeinheit':'Bodeneinheit'}</p><p class="target-badge ${attackTargetsLabel(u)==='NUR BODENZIELE'&&u.range>150?'ground-only':attackTargetsLabel(u)==='NUR LUFTZIELE'?'air-only':''}"><svg class="target-icon" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/><circle cx="12" cy="12" r="2"/></svg><span>${compact?'':'Angriffsziele: '}${attackTargetsLabel(u)}<small class="castle-target-note">+ gegnerische Burg</small></span></p>${compact?'<button class="unit-details-button" data-unit-info aria-label="Einheitenübersicht und Fähigkeiten öffnen">Übersicht ↗</button>':''}</header>
      <div class="unit-combat"><section class="unit-combat-stat"><small>ANGRIFF</small>${type('attack',u.attackType)}<strong data-unit-damage>${v.damage}</strong><span>Grundschaden</span><span class="unit-speed"><b data-unit-speed>${v.interval}</b> s / Angriff</span><span>${u.targets.includes('melee')?'Nahkampf':'Reichweite: '+shownUnitRange(u.range)}</span></section>
      <section class="unit-combat-stat"><small>RÜSTUNG</small>${type('armor',u.armorType)}<strong data-unit-armor>${v.armor}</strong><span>Grundrüstung</span></section></div>
      ${live&&!compact?effectStrip(live,player,time):''}${compact?'':'<p class="unit-type-hint">Angriffs- oder Rüstungssymbol anklicken, um die Schadenstabelle zu öffnen.</p>'}
    </div>${compact?quickAbilities(u,live).replace('<h4>',effectStrip(live,player,time)+'<h4>'):''}</article>`;
}
// Keep the card DOM stable during ticks so mouse and keyboard tooltips stay open.
export function refreshUnitCard(host,u,live,player,time){
  refreshEffects(host,live,player,time);
  const v=unitCardValues(u,live,player,time),bar=host.querySelector('.unit-health');
  bar.setAttribute('aria-valuenow',Math.floor(v.hp));bar.setAttribute('aria-valuemax',v.maxHP);
  bar.querySelector('i').style.width=v.percent+'%';bar.querySelector('i').classList.toggle('low',v.percent<30);
  bar.querySelector('b').textContent=`${Math.floor(v.hp)}/${v.maxHP} HP`;
  const manaBar=host.querySelector('.unit-mana');
  if(manaBar){
    manaBar.setAttribute('aria-valuenow',Math.floor(v.mana));manaBar.setAttribute('aria-valuemax',v.maxMana);
    manaBar.querySelector('i').style.width=v.manaPercent+'%';
    manaBar.querySelector('b').textContent=Math.floor(v.mana)+'/'+v.maxMana+' Mana';
  }
  for(const el of host.querySelectorAll('[data-cast]')){const a=abilitiesOf(live).find(a=>a.name===el.dataset.cast);if(a?.cooldown>0){const left=Math.max(0,(live.abilityTimers?.[a.name]||0)-time);el.textContent=(left>0?cardNumber(left)+' s bis bereit':'Bereit')+' · '+(a.mana||0)+' Mana';}}
  host.querySelector('[data-unit-damage]').textContent=v.damage;host.querySelector('[data-unit-speed]').textContent=v.interval;host.querySelector('[data-unit-armor]').textContent=v.armor;
}

export function unitDetails(u,live=null,player=null,time=0){
 const rows=DATA.abilities.filter(a=>a.race===u.race&&a.owner===u.name);
 return unitCard(u,{live,player,time,context:'EINHEITENÜBERSICHT · '+u.race})+
 `<h3>Fähigkeiten</h3>${rows.length?rows.map(a=>`<details open><summary>${abilityImage(a)}${cardEscape(a.name)}</summary><p>${cardEscape(a.text)}</p><p>Mana: ${a.mana||0} · Abklingzeit: ${a.cooldown||0} s</p></details>`).join(''):`<p>${cardEscape(u.abilities||'Keine besonderen Fähigkeiten verzeichnet.')}</p>`}
 <h3>Weitere Werte</h3><p>Angriffsziele: ${cardEscape(u.targets)} · Reichweite: ${shownUnitRange(u.range)}<br>Bewegungstempo: ${u.speed} · Regeneration: ${u.regen} HP/s<br>Mana: ${u.mana||0} · Mana-Regeneration: ${u.manaRegen||0}/s${u.second?'<br>Zweitangriff: '+cardEscape(u.second.replace(/Reichweite (\d+|melee)/g,(_,n)=>'Reichweite '+shownUnitRange(n==='melee'?30:Number(n)))):''}</p>
 <p class="notice">Testdaten: Fehlende Radien, Dauern und Beschwörungswerte sind vorläufig ergänzt. Vollständiges Verzeichnis: Einheiten & Fähigkeiten → Testdaten.</p>`;
}

export function damageTable(kind,type){
 const armorTypes=Object.keys(DAMAGE_TABLE.Normal);
 return `<h2>Schaden gegen Rüstung</h2><p>Prozent des Grundschadens vor Anwendung des Rüstungswerts. Markiert: ${cardEscape(type)}.</p><div class="damage-table-wrap"><table class="damage-table"><thead><tr><th>Angriff ↓ / Rüstung →</th>${armorTypes.map(a=>`<th class="${kind==='armor'&&a===type?'match-highlight':''}">${cardEscape(a)}</th>`).join('')}</tr></thead><tbody>${Object.entries(DAMAGE_TABLE).map(([attack,row])=>`<tr class="${kind==='attack'&&attack===type?'match-highlight':''}"><th>${cardEscape(attack)}</th>${armorTypes.map(a=>`<td class="${kind==='armor'&&a===type?'match-highlight':''}">${row[a]===null?'100 %*':Math.round(row[a]*100)+' %'}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p>* Testdaten: Für diese Kombinationen fehlen finale Werte; aktuell gelten 100 %. Nah- und Fernkampf desselben Schadenstyps verwenden dieselben Multiplikatoren.</p><p>Zusätzlich gilt der Rüstungsfaktor: bei Rüstung ≥ 0: 1 / (1 + 0,06 × Rüstung); bei negativer Rüstung: 2 − 0,94^(−Rüstung).</p>`;
}
