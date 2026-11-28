import {hasTideSprites,tideScale} from './tide-art.js';
import {blightedScale,blightedSprites} from './blighted-art.js';
import {bambooSprites,bambooScale} from './bamboo-art.js';
import {commanderPanel,workerInventory} from './commander-ui.js';
import {PERKS} from './perk-data.js';
import {productionPeriod} from './production.js';
import { Renderer3D } from './renderer-3d.js';
import { abilityList } from './ability-art.js';
import { playerRoster, teamStrikes } from './player-roster.js';
import { stablePanelHTML, cameraMotion } from './ui-state.js';
import { TEST_NOTES } from './test-rules.js';
import { unitGroundScale } from './map-size.js';
import { unitPortrait, unitVisualRadius } from './unit-art.js';
import { availableRaces } from './faction-art.js';
import { hasClockworkSprites, clockworkScale } from './clockwork-art.js';
import { hasHavocSprites, havocSpriteScale } from './havoc-art.js';
import { hasSunbornSprites, sunbornSpriteScale } from './unit-sprites.js';
import { buildingArtwork } from './building-art.js';
import { activeAbilityNames } from './abilities.js';
import { provisionalDetails } from './summons.js';
import { DATA } from './data.js';
import { Game, RULES, WORLD, DAMAGE_TABLE, armorFactor, tax, upgrades, troop, buildingById, isSupported, buildingMenuCategory, specialSupport, abilitySupport, cellAt } from './engine.js';
import { Renderer, glyphFor } from './renderer.js';
import { legendaryCost, unitCard, refreshUnitCard, unitDetails, damageTable, shownUnitRange } from './unit-card.js';

const $=id=>document.getElementById(id);
const cameraKeys=new Set(),cameraBindings=new Set(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright']);
window.addEventListener('keyup',e=>cameraKeys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>cameraKeys.clear());
document.addEventListener('visibilitychange',()=>cameraKeys.clear());
document.addEventListener('focusin',e=>{if(e.target.matches('input,select,textarea,[contenteditable="true"]'))cameraKeys.clear();});
function selectWorker(){if(!game?.players[0].worker)return;commanderTarget=null;spellPlacement=null;setPlacement(null);selection=game.players[0].worker;renderer.camera.x=selection.x;renderer.camera.y=selection.y;renderer.clamp();updateUI();}
function setPanelCollapsed(collapsed,page='troops'){
  const build=!['shop','army'].includes(page);
  $('game-screen').classList.toggle('panel-collapsed',collapsed);
  $('command-panel').hidden=collapsed;
  $('teams-button').setAttribute('aria-expanded',String(!collapsed&&page==='army'));
  const button=$('panel-toggle'),openBuild=!collapsed&&build;
  button.title=openBuild?'Baumenü schließen':'Baumenü öffnen';
  button.setAttribute('aria-expanded',String(openBuild));button.setAttribute('aria-label',button.title);
  if(collapsed)return;
  tab=page;
  $('command-panel').dataset.page=page;
  document.querySelector('.panel-tabs').hidden=!build;
  document.querySelector('.command-bottom').hidden=!build;
  $('aux-heading').hidden=build;
  $('aux-title').textContent=page==='shop'?'Burg-Shop & Inventar':'Teams';
  document.querySelectorAll('.panel-tabs button').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab));});
  selection=null;commanderTarget=null;spellPlacement=null;setPlacement(null);
}
$('panel-toggle').addEventListener('click',()=>setPanelCollapsed($('panel-toggle').getAttribute('aria-expanded')==='true'));
$('teams-button').addEventListener('click',()=>setPanelCollapsed($('teams-button').getAttribute('aria-expanded')==='true','army'));
$('aux-close').addEventListener('click',()=>setPanelCollapsed(true));
const esc=value=>String(value??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const number=n=>Math.floor(n).toLocaleString('de-DE');
const clock=t=>`${String(Math.floor(t/60)).padStart(2,'0')}:${String(Math.floor(t%60)).padStart(2,'0')}`;
let spellPlacement=null;
let commanderTarget=null;
let game=null,renderer=null,placement=null,selection=null,tab='troops',difficulty='normal',speed=1,paused=false,lastTime=0,accumulator=0,uiTime=0,resultShown=false,toastTimeout=null;
let renderer2D=null,renderer3D=null;
const preview=new Renderer($('preview-map'));preview.draw(null);preview.sceneryReady.then(()=>preview.draw(null));
const raceDescriptions={Havoc:'Dämonische Frontkämpfer und verheerende Kräfte.',Blighted:'Verderbte Wächter und Kreaturen aus der Tiefe.',Dunefolk:'Wüstenkrieger, Bestien und heilende Magie.',Primordial:'Die geballte Macht der Elemente.',Sunborn:'Licht, Flammen und stolze Krieger.',Realmguard:'Standhafte Verteidiger und starke Frontlinien.',Clockwork:'Maschinen, Erfinder und schwere Konstrukte.',Tidecallers:'Die Streitmacht der Gezeiten.',Wildwood:'Waldwesen und wilde Beschützer.',Gloamkin:'Geschöpfe aus Schatten und Dämmerung.',Frostmark:'Frostige Krieger aus dem hohen Norden.',Warclan:'Kraftvolle Kämpfer und unbändiger Ansturm.','Bamboo Dominion':'Disziplin, Natur und besondere Kampfkunst.',Gravebound:'Untote Armeen aus vergessenen Gräbern.'};
$('perk-select').innerHTML='<option value="">Kein Perk</option>'+PERKS.map(p=>`<option>${esc(p.name)}</option>`).join('');
$('perk-select').addEventListener('change',()=>{const p=PERKS.find(p=>p.name===$('perk-select').value);$('perk-description').textContent=p?p.benefit+' '+p.penalty:'Optional: ein Vorteil mit einem Nachteil. KI erhält bei aktivierter Option ebenfalls einen Perk.';});
function updateRaceOptions(preferred=$('race-select').value){
 const roster=availableRaces($('finished-art-only').checked);
 $('race-select').innerHTML=roster.map(r=>`<option>${esc(r)}</option>`).join('');
 if(roster.includes(preferred))$('race-select').value=preferred;
}
$('finished-art-only').addEventListener('change',()=>updateRaceOptions());
let preferredRace='Realmguard';
try{
 const saved=JSON.parse(localStorage.getItem('chorps-setup')||'null');
 if(saved){
   $('finished-art-only').checked=saved.finishedArtOnly===true;
   if(DATA.races.includes(saved.race))preferredRace=saved.race;
   if(['classic','courts'].includes(saved.map))$('map-select').value=saved.map;
   if([1,2,3,4].includes(saved.enemies))$('enemy-select').value=saved.enemies;
   if([0,1,2,3].includes(saved.allies))$('ally-select').value=saved.allies;
 }
}catch{}
updateRaceOptions(preferredRace);
function updateMapPreview(){
  preview.setMap($('map-select').value);
  $('map-caption').textContent=$('map-select').selectedOptions[0].textContent;
  preview.draw(null);
}
$('map-select').addEventListener('change',updateMapPreview);updateMapPreview();
function setupSummary(){$('match-size').textContent=`${1+Number($('ally-select').value)} gegen ${$('enemy-select').value}`;}
setupSummary();$('enemy-select').addEventListener('change',setupSummary);$('ally-select').addEventListener('change',setupSummary);
$('difficulty').addEventListener('click',e=>{const button=e.target.closest('button');if(!button)return;difficulty=button.dataset.level;document.querySelectorAll('#difficulty button').forEach(b=>b.classList.toggle('active',b===button));});

function start(){
  const options={workers:false,map:$('map-select').value,race:$('race-select').value,finishedArtOnly:$('finished-art-only').checked,enemies:Number($('enemy-select').value),allies:Number($('ally-select').value),difficulty,perk:$('perk-select').value,aiPerks:$('ai-perks').checked,seed:Date.now()>>>0};
  try{localStorage.setItem('chorps-setup',JSON.stringify(options));}catch{}
  cameraKeys.clear();game=new Game(options);commanderTarget=null;spellPlacement=null;selection=null;placement=null;tab='troops';paused=false;speed=1;accumulator=0;resultShown=false;
  $('menu').hidden=true;$('game-screen').hidden=false;$('pause-overlay').hidden=true;$('result-overlay').hidden=true;$('speed-button').textContent='1×';
  if(!renderer){renderer=renderer2D=new Renderer($('battlefield'));bindCanvas();}else{renderer.resize();}renderer2D.setMap(options.map);renderer.setMap(options.map);renderer.base();
  $('commander-race').textContent=options.race;$('pause-button').textContent='Ⅱ';$('pause-button').setAttribute('aria-label','Pause');$('pause-button').classList.remove('active');
  document.querySelectorAll('.panel-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  setPlacement(null);updateUI();renderer.draw(game,{placement,selection});
  $('battlefield').focus({preventScroll:true});
  setPanelCollapsed(true);
  toast(compactControls()?'Ein Finger verschiebt die Karte, zwei Finger zoomen. Zum Bauen unten auf Bauen tippen.':'Bauplan wählen und auf freien Boden im eigenen Lager klicken.',4500);
}
$('start-game').addEventListener('click',start);
$('fullscreen-button').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{toast('Vollbild ist hier nicht verfügbar. Öffne das Spiel in einem eigenen Browserfenster und nutze F11.');}});
document.addEventListener('fullscreenchange',()=>{const on=!!document.fullscreenElement;$('fullscreen-button').setAttribute('aria-pressed',String(on));$('fullscreen-button').setAttribute('aria-label',on?'Vollbild verlassen':'Vollbild einschalten');$('fullscreen-button').title=on?'Vollbild verlassen (Esc)':'Vollbild einschalten';renderer?.resize();});
function toMenu(){game=null;placement=null;selection=null;$('game-screen').hidden=true;$('menu').hidden=false;preview.resize();preview.draw(null);}
$('play-again').addEventListener('click',toMenu);
$('restart-button').addEventListener('click',()=>{
  showDialog(`<h2>Neues Gefecht?</h2><p>Das laufende Gefecht wird beendet. Danach kannst du Rasse und Teams neu einstellen.</p><button id="confirm-restart" class="primary">Zurück zur Gefechtsauswahl →</button>`);
  $('confirm-restart').addEventListener('click',()=>{$('info-dialog').close();toMenu();});
});
function pause(value=!paused){if(!game||game.winner!==null)return;paused=value;accumulator=0;$('pause-overlay').hidden=!paused;$('pause-button').textContent=paused?'▶':'Ⅱ';$('pause-button').setAttribute('aria-label',paused?'Fortsetzen':'Pause');$('pause-button').classList.toggle('active',paused);}
$('pause-button').addEventListener('click',()=>pause());$('resume-button').addEventListener('click',()=>pause(false));$('game-menu').addEventListener('click',()=>pause(true));
$('speed-button').addEventListener('click',()=>{speed=speed===1?2:speed===2?4:1;$('speed-button').textContent=speed+'×';});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game&&game.winner===null)pause(true);});

function toast(message,ms=3400){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').hidden=true,ms);}
function setPlacement(def){placement=def;selection=null;if(def&&renderer)renderer.miniRect=null;$('placement-hint').querySelector('span').textContent='Freien Bauplatz wählen';$('placement-hint').hidden=!def;$('battlefield').classList.toggle('placing',!!def);updateSelection();if(game)updatePanel();}
$('cancel-placement').addEventListener('click',()=>{commanderTarget=null;spellPlacement=null;setPlacement(null);});
function selectBuild(id){commanderTarget=null;spellPlacement=null;const def=buildingById.get(Number(id));if(!def)return;
  if(!isSupported(def)){showBuildingInfo(def);return;}
  setPlacement(def);setPanelCollapsed(true);if(renderer.camera.zoom===1)toast('Tipp: Mit dem Mausrad oder „Lager“ vergrößerst du deinen Baubereich.');
}
const compactControls=()=>matchMedia('(pointer:coarse), (max-width:760px)').matches;
function bindCanvas(){
  const canvas=$('battlefield');let down=null;
  const local=e=>{const rect=canvas.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top};};
  const fingers=new Map();
  function pair(){
    const [a,b]=fingers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function pan(dx,dy){
    if(renderer.pan){renderer.pan(dx,dy);return;}
    const scale=renderer.fit*renderer.camera.zoom;
    renderer.camera.x-=dx/scale;renderer.camera.y-=dy/scale;renderer.clamp();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(![0,1,2].includes(e.button))return;
    const p=local(e);canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='touch')fingers.set(e.pointerId,p);
    if(fingers.size>1){down=null;return;}
    if(e.pointerType!=='touch'&&renderer.minimapClick(p.x,p.y)){down=null;return;}
    down={...p,lastX:p.x,lastY:p.y,moved:false,button:e.button,id:e.pointerId};
  });
  canvas.addEventListener('pointermove',e=>{
    const p=local(e);
    if(fingers.has(e.pointerId)){
      const before=fingers.size>=2?pair():null;fingers.set(e.pointerId,p);
      if(before){const after=pair();renderer.zoom(after.span/before.span,before);pan(after.x-before.x,after.y-before.y);return;}
    }
    renderer.pointer=renderer.screenToWorld(p.x,p.y);
    if(!down||down.id!==e.pointerId)return;
    if(Math.hypot(p.x-down.x,p.y-down.y)>6)down.moved=true;
    if(down.moved)pan(p.x-down.lastX,p.y-down.lastY);
    down.lastX=p.x;down.lastY=p.y;
  });
  function release(e){
    const drag=down?.id===e.pointerId?down:null;
    fingers.delete(e.pointerId);
    if(fingers.size===1){const [id,p]=fingers.entries().next().value;down={...p,lastX:p.x,lastY:p.y,id,button:0,moved:true};}
    else down=null;
    return drag;
  }
  canvas.addEventListener('pointerup',e=>{const drag=release(e);if(!drag)return;
    if(e.pointerType==='touch'&&!drag.moved){const p=local(e);if(renderer.minimapClick(p.x,p.y))return;}
    if(drag.moved)return;if(drag.button===2){
      if(commanderTarget||spellPlacement||placement){commanderTarget=null;spellPlacement=null;setPlacement(null);return;}
      if(game&&!paused&&game.winner===null&&selection?.type==='worker'&&selection.owner===0){
       const p=local(e),world=renderer.screenToWorld(p.x,p.y);
       const picked=renderer.is3D?renderer.pick(p.x,p.y):[...game.buildings,...game.castles].find(b=>b.hp>0&&Math.hypot(b.x-world.x,b.y-world.y)<(b.type==='castle'?300:55));
       const target=picked&&['building','castle'].includes(picked.type)&&picked.team===0?picked:null;
       const r=game.workerCommand(target?{kind:'repair',target:target.id}:{kind:'move',...world},e.shiftKey);
       toast(r.error||(target?'Reparaturauftrag erteilt.':'Laufbefehl erteilt.'));updateSelection();
      }return;}
    if(drag.button!==0||!game||paused||game.winner!==null)return;
    const p=local(e),world=renderer.screenToWorld(p.x,p.y);
    if(world.x<0||world.x>game.worldWidth||world.y<0||world.y>WORLD.height)return;
    if(commanderTarget){const r=commanderTarget.kind==='item'?game.useItem(commanderTarget.id,world):commanderTarget.kind==='blink'?game.blinkWorker(world):game.perkCommand('blessing',world);toast(r.error||'Befehl ausgeführt.');if(!r.error){commanderTarget=null;$('placement-hint').hidden=true;}updateUI();return;}
    if(spellPlacement){const result=game.commandBuilding(spellPlacement.id,spellPlacement.command,world);toast(result.error||'Gebäudeziel gesetzt.');if(!result.error)spellPlacement=null;return;}
    if(placement){const result=game.orderBuild(0,placement.id,world.x,world.y);if(result.error)toast(result.error);else{selection=null;if(!e.shiftKey){placement=null;$('placement-hint').hidden=true;canvas.classList.remove('placing');}toast(result.building.def.name+' wird gebaut.');updateUI();}return;}
    const sight=game.view(0);
    let target=renderer.is3D?renderer.pick(p.x,p.y):game.units.filter(u=>{const r=(u.statuses?.hex?.until>game.time?10:unitVisualRadius(u.def))*unitGroundScale(game.options.map,u.x,u.y);const side=u.statuses?.hex?.until>game.time?0:hasTideSprites(u.def)?tideScale:blightedSprites(u.def)?blightedScale:bambooSprites(u.def)?bambooScale(u.def):hasSunbornSprites(u.def)?sunbornSpriteScale:hasHavocSprites(u.def)?havocSpriteScale(u.def):hasClockworkSprites(u.def)?clockworkScale(u.def):0;return sight.visible(u)&&Math.abs(u.x-world.x)<Math.max(22,r*(side?side*.45:1.6))&&world.y>u.y-r*(side?side*.84:2.5)&&world.y<u.y+r*1.1;}).sort((a,b)=>Math.hypot(a.x-world.x,a.y-world.y)-Math.hypot(b.x-world.x,b.y-world.y))[0];
    if(!renderer.is3D)target=target||game.players.map(p=>p.worker).find(w=>w&&sight.visible(w)&&Math.hypot(w.x-world.x,w.y-world.y)<30)||game.buildings.find(b=>sight.visible(b)&&Math.hypot(b.x-world.x,b.y-world.y)<40)||game.castles.find(c=>sight.visible(c)&&Math.hypot(c.x-world.x,c.y-world.y)<300);
    if(target?.type==='castle'&&target.team===game.players[0].team){setPanelCollapsed(false,'shop');return;}
    selection=target||null;if(selection)setPanelCollapsed(true);updateSelection();
  });
  canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',e=>{if(fingers.has(e.pointerId)||down?.id===e.pointerId)release(e);});canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{e.preventDefault();renderer.zoom(e.deltaY<0?1.16:1/1.16,local(e));},{passive:false});
}
$('zoom-out').addEventListener('click',()=>renderer.zoom(1/1.35));$('zoom-in').addEventListener('click',()=>renderer.zoom(1.35));$('zoom-reset').addEventListener('click',()=>renderer.reset());$('zoom-base').addEventListener('click',()=>renderer.base());
document.querySelectorAll('.panel-tabs button').forEach(b=>b.addEventListener('click',()=>setPanelCollapsed(false,b.dataset.tab)));
$('panel-content').addEventListener('click',e=>{const b=e.target.closest('[data-build]'),item=e.target.closest('[data-item]');const info=e.target.closest('[data-preview]');if(info){showBuildingInfo(buildingById.get(Number(info.dataset.preview)));return;}if(b)selectBuild(b.dataset.build);if(item){const r=game.buyItem(item.dataset.item);toast(r.error||'Gegenstand gekauft. Inventar und Sofortwirkung aktualisiert.');updateUI();}});
$('selection-panel').addEventListener('click',e=>{
  const previewInfo=e.target.closest('[data-plan-info]');if(previewInfo){showBuildingInfo(buildingById.get(Number(previewInfo.dataset.planInfo)));return;}if(!selection||!game)return;
  if(e.target.closest('[data-unit-info]')&&selection.type==='unit'){showDialog(unitDetails(selection.def,selection,game.players[selection.owner],game.time));return;}
  const command=e.target.closest('[data-command]');if(command){if(['detonate','aim','tether','flag','sync'].includes(command.dataset.command)){spellPlacement={id:selection.id,command:command.dataset.command};toast(command.dataset.command==='flag'?'Klicke nahe am Gebäude auf die Spawn-Flagge.':command.dataset.command==='sync'?'Klicke auf das Produktionsgebäude mit längerem oder gleichem Takt.':command.dataset.command==='aim'?'Klicke auf das Artillerieziel.':command.dataset.command==='tether'?'Klicke auf ein verbündetes Mana-Gebäude.':'Klicke auf ein eigenes Schneefeld.');return;}const result=game.commandBuilding(selection.id,command.dataset.command);toast(result.error||'Gebäudebefehl ausgeführt.');updateSelection();return;}
  const upgrade=e.target.closest('[data-upgrade]');
  if(upgrade){const r=game.upgrade(selection.id,Number(upgrade.dataset.upgrade));toast(r.error||'Upgrade wird gebaut.');updateUI();}
  if(e.target.closest('[data-toggle]')){selection.enabled=!selection.enabled;updateSelection();}
  if(e.target.closest('[data-info]'))showBuildingInfo(selection.def);
  if(e.target.closest('[data-sell]')){
    const id=selection.id,name=selection.def.name;showDialog(`<h2>Gebäude abreißen?</h2><p><strong>${esc(name)}</strong> wird entfernt. Du erhältst 50 % der investierten Gold- und Holzkosten zurück. Der Einkommensbeitrag dieses Gebäudes entfällt.</p><button class="primary" id="confirm-sell">Abreißen und Kosten erstatten →</button>`);
    $('confirm-sell').addEventListener('click',()=>{game.sell(id);selection=null;$('info-dialog').close();updateUI();});
  }
});
function strike(){if(!game||paused)return;const r=game.salvation(0);toast(r.error||`Rettungsschlag! ${r.count} Feinde vernichtet.`);updateUI();}
$('salvation-button').addEventListener('click',strike);
document.addEventListener('keydown',e=>{
  if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||e.target.isContentEditable||$('info-dialog').open)return;
  if(!game)return;
  if(e.code==='Digit1'||e.code==='Numpad1'||e.key==='1'){e.preventDefault();selectWorker();return;}
  if(cameraBindings.has(e.key.toLowerCase())&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();cameraKeys.add(e.key.toLowerCase());return;}
  if(e.code==='Space'){e.preventDefault();pause();return;}
  if(e.key==='Escape'){setPanelCollapsed(true);spellPlacement=null;setPlacement(null);return;}
  if(e.key==='Home'){e.preventDefault();renderer.reset();return;}
  if(e.key.toLowerCase()==='b'){renderer.base();return;}
  if(e.key.toLowerCase()==='g'){strike();return;}
  if(paused)return;
  const key=e.key.toUpperCase();const def=baseBuildings().find(b=>b.key===key);if(def){e.preventDefault();selectBuild(def.id);}
});

function baseBuildings(){return DATA.buildings.filter(b=>b.race===game.players[0].race&&!b.fromName).sort((a,b)=>('QWERASDFYXCV'.indexOf(a.key))-('QWERASDFYXCV'.indexOf(b.key)));}
function card(b){const p=game.players[0],error=game.reason(p,b),unit=troop(b);return `<div class="build-plan"><button class="build-card ${placement?.id===b.id?'active':''} ${error?'unaffordable':''} ${!isSupported(b)?'locked':''}" data-build="${b.id}" title="${esc(b.name+' · '+(isSupported(b)?`${b.gold} Gold, ${b.wood} Holz`:'Spezialfähigkeit folgt'))}"><span class="building-icon"><img src="${buildingArtwork(b)}" alt="" style="width:100%;height:100%;object-fit:contain"></span><span class="build-card-copy"><b>${esc(b.name)}</b><small><span class="cost-gold">◆ ${b.gold}</span>${b.wood?`<span class="cost-wood">♠ ${b.wood}</span>`:''}${legendaryCost(b)}<span class="spawn-time">${b.unitName?b.period+' s':isSupported(b)?(buildingMenuCategory(b)==='defense'?'Verteidigung':'Spezial'):'folgt'}</span></small></span>${b.key?`<kbd>${/[WASD]/.test(b.key)?'Alt+':''}${esc(b.key)}</kbd>`:''}</button><button class="preview-button" data-preview="${b.id}" aria-label="Details zu ${esc(b.name)}">ⓘ ${unit?esc(unit.name)+' · '+unit.hp+' HP · '+unit.min+'–'+unit.max+' Schaden':'Gebäudedetails'} ↗</button></div>`;}
function updatePanel(){

  if(!game||$('command-panel').hidden)return;const p=game.players[0],panel=$('panel-content');let panelHTML='';
  if(['defense','troops','special'].includes(tab)){
    const plans=baseBuildings().filter(b=>buildingMenuCategory(b)===tab);
    $('command-panel').style.setProperty('--plan-count',String(Math.max(1,plans.length)));
    panelHTML=plans.length?`<section class="build-category ${tab}">${plans.map(card).join('')}</section>`:'<p>Für diese Rasse gibt es in dieser Kategorie keinen Bauplan.</p>';
  }else if(tab==='shop'){
    const castle=game.castles[game.players[0].team];
    panelHTML=`<p class="castle-shop-health">Eigene Burg · ${number(castle.hp)} / ${number(castle.maxHP)} HP · Rüstung ${castle.armor}</p>`+commanderPanel(game);
  }else{
    const sight=game.view(0);
    panelHTML=[0,1].map(team=>`<div class="panel-subtitle"><span>${team?'OST · GEGNER':'WEST · DEIN TEAM'}</span><span>${game.units.filter(u=>u.team===team&&sight.visible(u)).length} SICHTBAR</span></div>${game.players.filter(p=>p.team===team).map(p=>{
      const visibleBuildings=game.buildings.filter(b=>b.owner===p.id&&sight.visible(b)).length;
      const identified=!team||visibleBuildings||game.units.some(u=>u.owner===p.id&&sight.visible(u));
      return `<div class="team-card"><h3 style="color:${p.color};">● ${esc(p.name)} <span style="float:right;font-size:10px">${p.ai?'KI':'SPIELER'}</span></h3><p>${identified?esc(p.race):'Rasse noch nicht aufgeklärt'}<br>${visibleBuildings} sichtbare Gebäude${team?'':` · ${p.kills} Abschüsse`}<br>${team?'Einkommen durch Kriegsnebel verborgen':`Einkommen: ${(tax(p.income)*(1-(p.throttlePenalty||0))).toFixed(1)} Gold / 10 s`}</p></div>`;
    }).join('')}`).join('')+`<div class="panel-subtitle" style="margin-top:22px">GEFECHTSVERLAUF</div>${game.events.filter(e=>e.owner===undefined||e.owner===0).slice(0,8).map(e=>`<div class="event"><time>${clock(e.time)}</time>${esc(e.text)}</div>`).join('')}`;
  }
const switched=panel.__activeTab!==tab;stablePanelHTML(panel,panelHTML);if(switched)panel.scrollTop=0;panel.__activeTab=tab;
}
function updateSelection(){const host=$('selection-panel'),key=placement?'plan:'+placement.id:selection?selection.type+':'+selection.id:'empty',top=host.__selectionKey===key?host.scrollTop:0;renderSelection();host.scrollTop=top;host.__selectionKey=key;}
function renderSelection(){
  if(!game)return;
  if(selection&&(!game.view(0).visible(selection)||selection.hp<=0))selection=null;
  $('selection-panel').hidden=!selection||!$('command-panel').hidden;
  $('selection-panel').classList.toggle('has-unit-card',!placement&&selection?.type==='unit');
  if(placement){const u=troop(placement);stablePanelHTML($('selection-panel'),`<div class="selection-icon"><img src="${buildingArtwork(placement)}" alt="" style="width:100%;height:100%;object-fit:contain"></div><div class="selection-title"><span class="eyebrow">BAUPLAN AUSGEWÄHLT</span><h3>${esc(placement.name)}</h3><p>${u?'Erzeugt '+esc(u.name)+' alle '+placement.period+' Sekunden.':esc(specialSupport[placement.name]||'Verteidigt dein Lager gegen Feinde.')}<br>Freie Position im Bauareal anklicken. Straßen und Gebäude freihalten. <kbd>SHIFT</kbd> gedrückt halten für mehrere.</p></div>${u?stats(u):''}<div class="selection-actions"><button data-plan-info="${placement.id}">Einheit vor dem Bau ansehen ↗</button></div>`);return;}
  if(!selection){stablePanelHTML($('selection-panel'),`<div class="empty-selection"><div class="selection-icon">⌖</div><div class="selection-title"><span class="eyebrow">DEIN NÄCHSTER ZUG</span><h3>Zwei Fronten. Deine Entscheidung.</h3><p>Wähle unten einen Bauplan und platziere ihn im Westlager.<br>Klicke ein Gebäude an, um es zu verbessern oder seine Produktion zu pausieren.</p></div></div>`);return;}
  const s=selection;
  if(s.type==='worker'){
    const p=game.players[s.owner];stablePanelHTML($('selection-panel'),`<div class="selection-icon">⚒</div><div class="selection-title"><span class="eyebrow">${esc(p.name)} · ARBEITER</span><h3>${esc(p.race)}</h3><p>${esc(p.perk||'Kein Perk')} · ${p.inventory.length} / 6 Inventarplätze<br>${esc(s.activity||'Bereit')} · ${s.orders?.length||0} Aufträge<br>Rechtsklick: laufen / reparieren · Umschalt: anhängen. Gegenstände wirken vom Arbeiter aus.</p></div>${s.owner===0?workerInventory(game):''}<div class="selection-actions">${s.owner===0?'<button data-worker-build>⚒ Bauen</button><button data-worker-stop>■ Stopp</button><button data-worker-blink>⌖ Blink</button><button data-open-inventory>Inventar & Shop öffnen</button>':''}</div>`);
  }else if(s.type==='building'){
    const own=s.owner===0,u=troop(s.def),next=upgrades(s.def);
    stablePanelHTML($('selection-panel'),`<div class="selection-icon"><img src="${buildingArtwork(s.def)}" alt="" style="width:100%;height:100%;object-fit:contain"></div><div class="selection-title"><span class="eyebrow">${s.lane==='north'?'NORD':'SÜD'}-LANE · ${esc(game.players[s.owner].name)}</span><h3>${esc(s.def.name)}</h3>${legendaryCost(s.def)}<p>${s.buildLeft>0?'Bauzeit: '+s.buildLeft.toFixed(1)+' s':s.def.unitName?(s.enabled?'Nächste Einheit in '+Math.ceil(Math.max(0,productionPeriod(game,s)-s.progress))+' / '+productionPeriod(game,s).toLocaleString('de-DE')+' s':'Produktion pausiert'):'Spezialgebäude'} · ${number(s.hp)} / ${number(s.maxHP)} HP<br>${u?esc(u.name):esc(specialSupport[s.def.name]||'Verteidigungsturm')}</p>${buildingCombatStats(s.def,s)}</div><div class="selection-actions">${own&&s.buildLeft<=0?next.map(d=>`<div class="upgrade-option"><button data-plan-info="${d.id}" class="upgrade-preview">ⓘ ${esc(d.name)} ansehen</button><button data-upgrade="${d.id}" ${game.reason(game.players[0],d,s)?'disabled':''} title="${esc(game.reason(game.players[0],d,s)||d.name)}">↑ ${esc(d.name)}<br><span class="cost-gold">◆ ${d.gold}</span>${d.wood?' · ♠ '+d.wood:''} ${legendaryCost(d)}</button></div>`).join(''):''}${own&&s.def.unitName?`<button data-command="flag">⚑ Spawn-Flagge setzen</button><button data-command="${s.syncWith?'unsync':'sync'}">${s.syncWith?'Verbindung lösen':'Produktion synchronisieren'}</button><button data-toggle>${s.enabled?'Ⅱ Produktion pausieren':'▶ Produktion fortsetzen'}</button>`:''}${own&&s.buildLeft<=0?buildingCommands(s):''}<button data-info>Werte & Fähigkeiten ↗</button>${own?'<button data-sell class="danger">Abreißen · 50 % zurück</button>':''}</div>`);
  }else if(s.type==='unit'){
    const host=$('selection-panel'),player=game.players[s.owner];
    if(host.querySelector('[data-unit-card]')?.dataset.unitCard!==String(s.id))host.innerHTML=unitCard(s.def,{live:s,player,time:game.time,compact:true,context:`${s.lane==='north'?'NORD':'SÜD'}-LANE · ${player.name} · GRUNDWERTE`});
    refreshUnitCard(host,s.def,s,player,game.time);
  }else{stablePanelHTML($('selection-panel'),`<div class="selection-icon">♜</div><div class="selection-title"><span class="eyebrow">${s.team?'OST':'WEST'} · HAUPTZIEL</span><h3>${s.team?'Burg des Ostens':'Burg des Westens'}</h3><p>${number(s.hp)} / ${number(s.maxHP)} HP · Rüstung ${s.armor}<br>Fällt diese Burg, ist das Gefecht entschieden.</p></div>`);}
}
function buildingCombatStats(def,live=null){
 let min=def.min,max=def.max,interval=def.cooldown,type=def.attackType;
 if(def.name==='Arc Tower'){min=max=25;interval=.1;type='Spells';}
 if(def.name==='Bombard'){min=300;max=400;interval=15;type='Siege + 20 Spells';}
 if(def.name==='Surf Warden'){min=max=270;interval=15;type='Spells';}
 if(!type)return `<p class="building-hp">${number(live?.hp??def.hp)} / ${number(live?.maxHP??def.hp)} HP · ${def.armor} Rüstung (${esc(def.armorType||'Fortified')})</p>`;
 return `<div class="tower-stats"><strong>⚔ ${min}–${max} Schaden</strong><span>${esc(type)} · ${interval} s / Angriff · Reichweite ${def.range||'Spezial'}</span><span>${number(live?.hp??def.hp)} / ${number(live?.maxHP??def.hp)} HP · ${def.armor} Rüstung</span><small>Grundwerte vor Boni und gegnerischer Rüstung</small></div>`;
}
function buildingCommands(b){
 if(b.def.name==='Aether Generator')return '<button data-command="tether">Mana-Verbindung wählen ↗</button>';
 if(b.def.name==='Heavenly Qi Tower')return '<button data-command="aim">Artillerieziel wählen ↗</button>';
 const choices=b.def.name==='Tomes of Summoning'?['Primordial Downpour','Starstone Barrage']:b.def.name==='Mythic Totem'?['Stillness Totem','Mending Totem','Stamina Totem']:[];
 if(choices.length)return choices.map(name=>`<button data-command="${name}">${b.mode===name?'✓ ':''}${name}</button>`).join('');
 if(b.def.name==='Well of Anguish')return `<button data-command="store">${b.storeCharges?'Automatisch feuern':'Ladungen speichern'}</button><button data-command="burst">${b.charges||0} Ladungen freisetzen</button>`;
 if(b.def.name==='Flurryveil Spring')return '<button data-command="detonate">Winter’s Fury: Ziel wählen</button>';
 return '';
}
function stats(u){return `<div class="selection-stats"><div><small>LEBEN</small><b>${number(u.hp)}</b></div><div><small>SCHADEN</small><b>${u.min}–${u.max}</b></div><div><small>ANGRIFF</small><b>${u.cooldown} s</b></div></div>`;}
function updateUI(){
  if(!game)return;game.presentationRevision=(game.presentationRevision||0)+1;const p=game.players[0];
  $('gold').textContent=number(p.gold);$('wood').textContent=number(p.wood);$('food').textContent=game.foodUsed(p)+' / '+p.food;
  stablePanelHTML($('player-roster'),playerRoster(game.players,p.team));
  for(const [team,label] of [[0,'west'],[1,'east']])$(label+'-strikes').textContent='Strike '+teamStrikes(game.players,team);
  $('income').innerHTML=`+${(tax(p.income)*(1-(p.throttlePenalty||0))).toFixed(1).replace('.',',')} <span>/ 10 s</span>`;$('income-progress').style.width=(game.time%10)*10+'%';$('clock').textContent=clock(game.time);
  for(const [team,name] of [[0,'west'],[1,'east']]){const castle=game.castles[team],visible=game.view(0).visible(castle);$(name+'-hp').style.width=visible?Math.max(0,castle.hp/castle.maxHP*100)+'%':'0%';$(name+'-health').textContent=visible?number(Math.max(0,castle.hp)):'?';$(name+'-health').title=visible?'Aktuelle Burg-HP':'Burg im Kriegsnebel';}
  $('salvation-button').disabled=p.strike===0;$('salvation-button').querySelector('small').textContent=p.strike?'Einmalig · Gebiet um deine Burg':'In diesem Gefecht bereits verbraucht';
  updatePanel();updateSelection();
  if(game.winner!==null&&!resultShown){
    resultShown=true;setPlacement(null);$('pause-overlay').hidden=true;$('result-overlay').hidden=false;$('result-title').textContent=game.winner===0?'Der Westen siegt.':'Der Osten siegt.';$('result-description').textContent=game.winner===0?'Die gegnerische Burg ist gefallen. Dein Lager hat standgehalten.':'Deine Burg ist gefallen. Probiere eine andere Rasse oder verteile deine Gebäude neu.';$('result-stats').textContent=`${clock(game.time)} Gefechtsdauer · ${game.kills[0]} Abschüsse West · ${game.kills[1]} Abschüsse Ost`;
  }
}

function showDialog(html){$('dialog-content').innerHTML=html;if(!$('info-dialog').open)$('info-dialog').showModal();$('info-dialog').scrollTop=0;}
$('close-dialog').addEventListener('click',()=>$('info-dialog').close());
$('info-dialog').addEventListener('click',e=>{if(e.target===$('info-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
function help(){showDialog(`<h2>Dein erstes Gefecht</h2><ol><li><strong>Baue dein Lager.</strong> Wähle rechts ein Gebäude. Klicke anschließend eine freie Position im Bauareal des Westlagers an. Bau und Upgrades starten sofort und laufen selbstständig. Mit Umschalt kannst du mehrere Gebäude platzieren.</li><li><strong>Wähle deine Front.</strong> Gebäude in der oberen Lagerhälfte erzeugen Truppen für die Nord-Lane, Gebäude in der unteren Hälfte für die Süd-Lane. Jede Lane führt zur gegnerischen Burg.</li><li><strong>Verstärke deine Armee.</strong> Klicke gebaute Gebäude an, um Upgrades zu kaufen. Mehr Gebäude erhöhen dein Einkommen. Reine Goldgebäude geben beim Bau Holz zurück.</li><li><strong>Verteidige deine Burg.</strong> Dein einmaliger Rettungsschlag vernichtet Feinde im Gebiet um deine Burg. Nutze ihn, wenn eine Front zusammenbricht.</li><li><strong>Erobere den Osten.</strong> Die Zerstörung der gegnerischen Burg entscheidet das Gefecht. Es gibt kein Zeitlimit.</li></ol><h3>Kriegsnebel & Orientierung</h3><p>Dein Baubereich ist immer sichtbar. Außerhalb siehst du nur die Umgebung deiner und aller verbündeten Truppen. Ohne aktuelle Sicht liegt ein grauer Schleier über der Landschaft. Feindeinheiten verschwinden; entdeckte Gebäude bleiben als Erinnerung an den zuletzt gesehenen Stand. Feinde im Nebel können nicht angeklickt werden; ihre Lebenspunkte und Wirtschaft bleiben verborgen.</p><p>Klicke auf die Minikarte unten links, um schnell an eine andere Stelle zu springen. <strong>B</strong> bringt dich ins eigene Lager zurück.</p><h3>Kampfeffekte lesen</h3><p>Normale Angriffe zeigen Geschosse oder Nahkampfanimationen, aber keine Schadenszahlen oder Zusatzmarkierungen. Natürliche Regeneration bleibt ohne Effekte. Magische Heilung zeigt grüne Heilzahlen; Zauber und Spezialfähigkeiten bleiben sichtbar. Ein Stern zeigt Betäubung, ein Netz Festhalten, grüne Partikel Schaden über Zeit, ein blauer Ring Verlangsamung, eine hellblaue Hülle Schutz und ein goldener Pfeil Verstärkung. Zaubernamen erscheinen beim Wirken; Flächen markieren aktive Zonen.</p><h3>Touchsteuerung</h3><p>Tippen zum Auswählen oder Bauen. Mit einem Finger die Karte verschieben, mit zwei Fingern zoomen.</p><h3>Maus & Tastatur</h3><p><kbd>MAUSRAD</kbd> Zoomen · <kbd>ZIEHEN</kbd> Karte verschieben<br><kbd>B</kbd> Eigenes Lager · <kbd>POS1</kbd> Ganze Karte<br><kbd>WASD / PFEILE</kbd> Kamera bewegen · mit zwei Fingern zoomen<br><kbd>Q E R F / Y X C V</kbd> Baupläne · <kbd>ALT + W A S D</kbd> weitere Baupläne<br><kbd>SHIFT + KLICK</kbd> Mehrfach bauen · <kbd>ESC</kbd> Bauplan abwählen<br><kbd>LEERTASTE</kbd> Pause · <kbd>G</kbd> Rettungsschlag<br>Kampftruppen greifen selbstständig an; der Arbeiter wird direkt gesteuert. Vollbild: Schaltfläche oben rechts, Esc zum Verlassen.</p><p>Wechselst du den Browser-Tab, pausiert das Gefecht automatisch.</p>`);}
function notes(){showDialog(`<h2>Inhalte & Entwicklungsstand</h2><p>14 Rassen · 234 Gebäudedefinitionen · 162 Einheiten · 379 Fähigkeitenzeilen. Die Daten und Beschreibungen stammen aus der Bauanleitung.</p><h3>Spielbare Systeme</h3><p>Automatische Truppen, freie Baupositionen, zwei Lanes, Upgrades, Spezialgebäude, Schaden-/Rüstungstabelle, Luftziele, gemeinsamer Kriegsnebel, Erinnerungen an Feindgebäude und immer sichtbare Burgen.</p><p>Neu: 12 kaufbare Shop-Items, sechs Inventarplätze, gezielte Schriftrollen, wiederverwendbarer Kettenblitz, und alle 19 auswählbaren Perks. Seed Pouch, Pocket Fog Engine und Spireless Token werden durch ihre Perks vergeben. Spawn-Flaggen, Synchronisierung und Gebäudehindernisse sind aktiv.</p><h3>Bedienung</h3><p>Perk vor dem Gefecht wählen. Im Shop stehen Inventar und Gegenstände. „Einsetzen“ wählen, dann auf die Karte klicken; Rechtsklick oder Escape bricht ab. Passive Gegenstände wirken automatisch. Über ein Produktionsgebäude kannst du dessen Flagge setzen oder es mit einem eigenen Gebäude mit gleichem oder längerem Takt synchronisieren.</p><h3>Noch nicht final</h3><p>Balance und nicht spezifizierte Werte bleiben Testdaten. Das Verzeichnis zeigt alle Annahmen. Die 3D-Grafik ist weiterhin in Entwicklung: Frostmark besitzt eigene Modelle, andere Rassen verwenden noch vereinfachte Formen. Es gibt noch keinen vollständigen Audio-/Musik-Satz. PC mit KI ist der aktuelle Umfang; Multiplayer, Touch-Steuerung, Kampagne und zusätzliche Spielmodi sind nicht enthalten.</p><p>Die automatisierten Tests belegen konkrete Funktionen und Stabilität, nicht die Fehlerfreiheit aller möglichen Kombinationen.</p><button data-test-notes>Testdaten-Verzeichnis öffnen</button>`);}

function showBuildingInfo(def){
 const u=troop(def);
 showDialog(`${u?unitDetails(u):`<h2>${esc(def.name)}</h2><h3>Fähigkeiten & Funktion</h3>${abilityList(def).replaceAll('<details class="ability-entry">','<details class="ability-entry" open>')}`}
 <section class="unit-building-info"><img class="building-preview-art" src="${buildingArtwork(def)}" alt="${esc(def.name)}" width="112" height="112"><h3>${u?'Produktionsgebäude: ':''}${esc(def.name)}</h3><p>${def.gold} Gold · ${def.wood} Holz ${legendaryCost(def)} · ${def.buildTime} s Bauzeit${def.unitName?' · Eine Einheit alle '+def.period+' s':''}</p>${buildingCombatStats(def)}<h3>Gebäudewerte</h3><p>${esc(def.race)} · ${def.hp} HP · ${def.armor} Rüstung · ${esc(def.armorType)}</p></section>
 ${provisionalDetails[def.name]?`<p class="notice"><strong>Vorläufige Testwerte</strong><br>${esc(provisionalDetails[def.name])}</p>`:''}`);
}

function showTestNotes(){showDialog('<h2>Testdaten – noch nicht final</h2>'+[...TEST_NOTES,...Object.entries(provisionalDetails).map(([name,value])=>[name,value,'Gebäudespezifische Testdaten'])].map(([name,value,scope])=>`<details open><summary>${esc(name)}</summary><p>${esc(value)}</p><p>Gilt für: ${esc(scope)}</p></details>`).join(''));}
function codex(){
  const race=game?.players[0].race||$('race-select').value;
  showDialog(`<h2>Einheiten & Fähigkeiten</h2><button data-test-notes>Testdaten-Verzeichnis ↗</button><p><strong>${esc(race)}</strong> · ${esc(raceDescriptions[race])}</p><input class="codex-filter" id="codex-search" aria-label="Einheiten suchen" placeholder="Einheit suchen …"><div id="codex-results"></div><p class="notice">Grundwerte und Regeneration sind aktiv. Alle Fähigkeiten sind angebunden. Unvollständige Originalangaben werden im Testdaten-Verzeichnis ausgewiesen; Balancewerte sind noch vorläufig.</p>`);
  const draw=()=>{$('codex-results').innerHTML=DATA.units.filter(u=>u.race===race&&u.name.toLowerCase().includes($('codex-search').value.toLowerCase())).map(u=>`<details><summary><span class="codex-entry"><img src="${unitPortrait(u,DATA.buildings)}" alt="" width="36" height="36"><b>${esc(u.name)}</b><small>${u.hp} HP · ${u.min}–${u.max} Schaden</small></span></summary><p>${u.cooldown} s Angriff · ${shownUnitRange(u.range)} Reichweite · Rüstung ${u.armor}<br>Regeneration ${u.regen} HP/s · Lauftempo ${u.speed}</p>${[...new Set([...Object.keys(abilitySupport),...activeAbilityNames])].filter(n=>u.abilities.includes(n)).map(n=>`<span class="status-tag">Aktiv: ${esc(n)}</span>`).join('')}${abilityList(u)}</details>`).join('')||'<p>Keine passende Einheit.</p>';};draw();$('codex-search').addEventListener('input',draw);$('dialog-content').querySelector('[data-test-notes]').onclick=()=>{$('info-dialog').close();showTestNotes();};
}
$('menu-help').addEventListener('click',help);$('help-button').addEventListener('click',help);$('alpha-notes').addEventListener('click',notes);$('codex-button').addEventListener('click',codex);
const battlefieldResizeObserver=new ResizeObserver(()=>{if(game&&renderer){renderer.resize();renderer.clamp();}});
battlefieldResizeObserver.observe($('canvas-wrap'));
window.addEventListener('resize',()=>{preview.resize();preview.draw(null);if(renderer){renderer.resize();renderer.clamp();}});
let panX=0,panY=0;
function frame(now){
  const delta=Math.min(.2,(now-lastTime)/1000||0);lastTime=now;
  if(game){
    const dt=Math.min(delta,.04);
    if(!$('info-dialog').open&&dt>0){
      const target=cameraMotion(cameraKeys,1,650*Math.sqrt(renderer.camera.zoom));
      const weight=1-Math.exp(-dt*24);
      panX+=(target.x-panX)*weight;panY+=(target.y-panY)*weight;
      if(Math.abs(panX)+Math.abs(panY)>2){
        if(renderer.pan)renderer.pan(-panX*dt,-panY*dt);
        else{const scale=renderer.fit*renderer.camera.zoom;renderer.camera.x+=panX*dt/scale;renderer.camera.y+=panY*dt/scale;renderer.clamp();}
      }
    }else{cameraKeys.clear();panX=panY=0;}

    if(!paused&&game.winner===null){accumulator+=delta*speed;const step=game.tickInterval;let count=0;while(accumulator>=step&&count<30){game.tick(step);accumulator-=step;count++;}}
    if(selection&&!renderer.playerView(game).visible(selection)){selection=null;updateSelection();}
    renderer.draw(game,{placement,selection});uiTime+=delta;
    if(uiTime>.3){updateUI();uiTime=0;}
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

let detailReturn=null;
document.addEventListener('click',e=>{
 const spellBack=e.target.closest('[data-spell-back]');
 if(spellBack){const section=spellBack.closest('.quick-abilities');section.querySelector('.spell-inspector').hidden=true;section.querySelector('.spell-grid').hidden=false;section.querySelector('.spell-tile')?.focus({preventScroll:true});return;}
 const back=e.target.closest('[data-detail-back]');
 if(back&&detailReturn){const saved=detailReturn;detailReturn=null;showDialog(saved.html);$('info-dialog').scrollTop=saved.scroll;return;}
 const typeButton=e.target.closest('[data-damage-table]'),abilityButton=e.target.closest('[data-ability-info]');
 if(!typeButton&&!abilityButton)return;
 detailReturn=$('info-dialog').open?{html:$('dialog-content').innerHTML,scroll:$('info-dialog').scrollTop}:null;
 const backHTML=detailReturn?'<button class="unit-details-button" data-detail-back>← Zurück zur Einheit / zum Gebäude</button>':'';
 if(typeButton){showDialog(backHTML+damageTable(typeButton.dataset.damageTable,typeButton.dataset.damageType));return;}
 const section=abilityButton.closest('.quick-abilities'),inspector=section?.querySelector('.spell-inspector');
 if(!inspector)return;
 const a={name:abilityButton.dataset.abilityInfo,text:abilityButton.dataset.abilityDescription,cooldown:Number(abilityButton.dataset.abilityCooldown),mana:Number(abilityButton.dataset.abilityMana)};
 section.querySelector('.spell-grid').hidden=true;inspector.hidden=false;
 inspector.innerHTML=`<button class="spell-back" data-spell-back>← Alle Fähigkeiten</button><h4>${esc(a.name)}</h4><p>${esc(a.text)}</p><small>${a.cooldown>0?'Abklingzeit: '+a.cooldown+' s · ':'Passiv / Angriffseffekt · '}Mana: ${a.mana||0}</small>`;
 inspector.querySelector('button').focus({preventScroll:true});
});

function setGraphics3D(enabled){
 if(!game)return;
 try{
  if(enabled&&!renderer3D){renderer3D=new Renderer3D($('battlefield'));renderer3D.onUnavailable=()=>{setGraphics3D(false);toast('3D-Grafik wurde unterbrochen. Die Partie läuft in 2D weiter.',6000);};}
  if(enabled&&renderer3D.gl.isContextLost())throw new Error('3D ist momentan nicht verfügbar. Bitte die Seite nach der Partie neu laden.');
  const camera={...renderer.camera},pointer=renderer.pointer;
  renderer=enabled?renderer3D:renderer2D;renderer.setMap(game.options.map);renderer.camera=camera;renderer.pointer=pointer;renderer.resize();renderer.clamp();renderer3D?.setActive(enabled);
  $('graphics-button').textContent=enabled?'3D · Alpha':'2D';$('graphics-button').setAttribute('aria-pressed',String(enabled));
  $('graphics-button').title=enabled?'Zu 2D wechseln · Frostmark hat eigene 3D-Modelle; andere Rassen sind vorläufig.':'Zu 3D wechseln · Frostmark-Vorschau';
  renderer.draw(game,{placement,selection});
 }catch(e){renderer3D?.setActive(false);renderer=renderer2D;renderer.resize();$('graphics-button').textContent='2D';$('graphics-button').setAttribute('aria-pressed','false');toast(e.message||'3D ist nicht verfügbar. 2D bleibt spielbar.',6000);}
}
$('graphics-button').addEventListener('click',()=>setGraphics3D(!renderer?.is3D));

function commanderClick(e){
 if(!game||paused||game.winner!==null)return;
 if(e.target.closest('[data-worker-stop]')){game.stopWorker();updateSelection();return;}
 if(e.target.closest('[data-worker-select]')){selectWorker();return;}
 if(e.target.closest('[data-worker-build]')){setPanelCollapsed(false);return;}
 if(e.target.closest('[data-open-inventory]')){setPanelCollapsed(false,'shop');return;}
 const use=e.target.closest('[data-use-item]'),blink=e.target.closest('[data-worker-blink]'),perk=e.target.closest('[data-perk-command]');
 if(use){setPanelCollapsed(true);commanderTarget={kind:'item',id:Number(use.dataset.useItem)};setPlacement(null);$('placement-hint').hidden=false;$('placement-hint').querySelector('span').textContent='Ziel wählen';toast('Klicke auf das Zielgebiet oder die feindliche Einheit. Rechtsklick bricht ab.');}
 if(blink){commanderTarget={kind:'blink'};setPlacement(null);toast('Klicke auf eine Position im eigenen Lager.');}
 if(perk){if(perk.dataset.perkCommand==='throttle'){const r=game.perkCommand('throttle');toast(r.error||'Full Throttle umgeschaltet.');updatePanel();}else{commanderTarget={kind:'blessing'};setPlacement(null);toast('Klicke auf ein passendes eigenes Gebäude.');}}
}
$('panel-content').addEventListener('click',commanderClick);$('selection-panel').addEventListener('click',commanderClick);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){commanderTarget=null;spellPlacement=null;}});
