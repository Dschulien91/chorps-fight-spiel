import {classicWidth,mapWidth,courtyardX} from './map-size.js';
import {availableRaces} from './faction-art.js';
import {hasUnitSprites,unitHeading} from './unit-sprites.js';
import { weaponEffect } from './battle-animation.js';
import {orderWorker,stopWorker,tickWorkers,workerFree} from './worker.js';
import {productionCommand,productionPeriod,spawnPosition,updateNavigation,navigateUnit,groundPositionFree} from './production.js';
import {PERKS} from './perk-data.js';
import {initializePerk,perkSpawn,perkDamage,perkIncoming,perkManaRegen,tickPerks} from './perks.js';
import {purchaseItem,useInventoryItem,tickItems} from './items.js';
import { blockBuildingEffect, reflectAttack, extendedBuilding, extendedWorldTick, prepareMana, manaBuilding, castCost, clearEffects, disableBuilding } from './extended-mechanics.js';
import { TEST_RULES } from './test-rules.js';
import { emitCombat, emitStatus, emitAbilityImpact, emitSpellTrail, applyHealing } from './combat-visuals.js';
import { supportNames, supportTick, supportWorldTick, supportSpawn, supportDeath, supportAttacked, activeStructures } from './support-buildings.js';
import { expandedSpecials, specialAbilityTick, zoneTick } from './special-abilities.js';
import { breakDuskCloak, abilityTick, status, modifiers, defensiveAmount, attackBonus, onAbilityAttack, passiveAuraTick, abilityOnDamage, abilityOnDeath, initializeAbilities, suicideExplosion } from './abilities.js';
import { summonDef } from './summons.js';
import { isFlying, isAirborne, attackProfile, unitAttackReach, acquisitionRange } from './flight.js';
import { DATA } from './data.js';

// Renderer-independent simulation. All distances are world units, all times seconds.
export const WORLD = { width: classicWidth, height: 2200, north: 833.5, south: 1366.5, roadWidth: 266, base: 1800, castleX: 420, exit: 1760, vision: 310 };
// Shared sampled curves: rendering, routing and construction exclusion agree.
export function laneRoute(lane){
 const y=WORLD[lane],mid=WORLD.height/2,left=[{x:WORLD.castleX,y:mid},{x:760,y:mid}];
 for(let i=1;i<=16;i++){const t=i/16,q=1-t;left.push({x:q*q*q*760+3*q*q*t*980+3*q*t*t*1100+t*t*t*1360,y:q*q*q*mid+3*q*q*t*mid+3*q*t*t*y+t*t*t*y});}
 return [...left,{x:WORLD.exit,y},{x:2600,y},{x:3600,y},{x:4600,y},{x:WORLD.width-WORLD.exit,y},...left.slice().reverse().map(p=>({x:WORLD.width-p.x,y:p.y}))];
}
export const ROAD_ROUTES={north:laneRoute('north'),south:laneRoute('south')};
function courtyardLane(lane){
  const y=lane==='north'?715:1485,mid=WORLD.height/2,sign=lane==='north'?-1:1;
  const approach=[[WORLD.castleX,mid],[590,mid],[680,mid+sign*35],[738,mid+sign*100],
    [782,y-sign*97],[825,y-sign*42],[895,y-sign*10],[980,y],[WORLD.exit,y]];
  const points=[...approach,[WORLD.width/2,y],...approach.slice().reverse().map(([x,py])=>[WORLD.width-x,py])];
  return points.map(([x,py])=>({x:courtyardX(x),y:py}));
}
export const MAP_ROUTES={classic:ROAD_ROUTES,courts:{north:courtyardLane('north'),south:courtyardLane('south')}};
export const GRID = { x: 130, dx: 85, dy: 80, cols: 18, rows: 8, north: 180, south: 1460 };
export const RULES = { castleHP: 12000, baseIncome: 20, incomeTick: 10, bounty: 5, scale: .28, maxUnits: 2000, separationRadius: 8 };
export const COLORS = ['#64d9be','#92b9ed','#c8a1e5','#a8c979','#ec8975','#eab96c','#dc92bd','#c9a887'];
export const buildingById = new Map(DATA.buildings.map(b => [b.id,b]));
export const unitByName = new Map(DATA.units.map(u => [u.race+'|'+u.name,u]));
export const upgrades = b => DATA.buildings.filter(n => n.race===b.race && n.fromName===b.name);
export const troop = b => unitByName.get(b.race+'|'+b.unitName);
export const abilitySupport = {
  'Titanic Sword': 'Flächenschaden beim Angriff',
  'Scorch Aura': '33 Zauberschaden pro Sekunde im Umkreis',
};
export const specialSupport = {
  ...expandedSpecials,
  ...Object.fromEntries(supportNames.map(name=>[name,'Aktiv: siehe Fähigkeiten und Gebäudebefehle.'])),
  'Arcane Wreckage':'Alle 10 s einer von acht vorläufigen Zufallseffekten.',
  'Nameless One':'Alle 12 s: Sechs Tentakel um ein Bodenziel. Beschwörungswerte vorläufig.',
  'Skull Heap':'Alle 12 s: Verbraucht eine Leiche für ein Skelett der Stufe I (90 %) oder II (10 %).',
  'Skull Altar':'Alle 12 s: Verbraucht eine Leiche für ein Skelett der Stufe II oder III. Werte vorläufig.',
  'Annuller (Level 1)': 'Alle 50 s: Vernichtet Gegner mit demselben Namen wie ein zufälliges Ziel.',
  'Annuller (Level 2)': 'Alle 37,5 s: Vernichtet Gegner mit demselben Namen wie ein zufälliges Ziel.',
  'Annuller (Level 3)': 'Alle 25 s: Vernichtet Gegner mit demselben Namen wie ein zufälliges Ziel.',
  'Corpse Pit': 'Alle 15 s: Tötet einen zufälligen Gegner ohne Immunität gegen sofortigen Tod.',
  'Stillness Totem': 'Alle 40 s: Betäubt gegnerische Einheiten für 4 s.',
  'Shivercap': 'Alle 6 s: 200 Zauberschaden gegen ein Luftziel und 2,5 s Betäubung.',
  'Rime Hurler': 'Alle 12 s: 50 Chaosschaden und 10 s Stilllegung eines gegnerischen Gebäudes.',

  'Lantern of the Mirage': 'Heilt alle 5 s einen verwundeten Verbündeten um 170 HP.',
  'Well of Anguish': '160 Zauberschaden alle 5 s; bei Tötung erscheint ein Ghost of Sorrow. Ladungen können gespeichert und manuell freigesetzt werden.',
  'Magma Vent': 'Alle 12 s: 100 Schaden/s für 2,75 s an bis zu 6 nahen Gegnern.',
  'Eye of Blight': 'Gegner erhalten −6 Rüstung und +12 % eingehenden Zauberschaden.',
};
export const buildingMenuCategory=b=>b.unitName?'troops':b.attackType&&b.range>0&&b.range<=1000?'defense':'special';
export const isSupported = b => !!b.unitName || !!b.attackType || !!specialSupport[b.name];
// Missing bounty values use a documented cost-based test scale.
export function unitBounty(def){
 const building=DATA.buildings.find(b=>b.race===def.race&&b.unitName===def.name);
 if(!building)return 5;
 let cost=0,b=building,seen=new Set();while(b&&!seen.has(b.id)){seen.add(b.id);cost+=b.gold;b=DATA.buildings.find(v=>v.race===b.race&&v.name===b.fromName);}
 return Math.max(2,Math.round(cost*.02));
}
export function incomeRate(def){if(def.unitName)return troop(def)?.attackType==='Siege'?.018:.02;if(buildingMenuCategory(def)==='defense')return .008;return /enemy|enemies|opponent/i.test(def.abilities||'')?.009:.012;}
export function tax(gross) {
  let result=0, remaining=gross;
  for(let i=0;remaining>0;i++){ const chunk=Math.min(25,remaining); result+=chunk*(1-Math.min(.8,i*.1)); remaining-=chunk; }
  return result;
}
export function armorFactor(armor) { return armor>=0 ? 1/(1+.06*armor) : 2-Math.pow(.94,-armor); }
export const DAMAGE_TABLE = {"Normal": {"Light": 1.0, "Medium": 1.5, "Heavy": 1.0, "Fortified": 0.7, "Hero": 1.0, "Unarmored": 1.0, "Divine": null}, "Pierce": {"Light": 2.0, "Medium": 0.75, "Heavy": 1.0, "Fortified": 0.35, "Hero": 0.5, "Unarmored": 1.5, "Divine": null}, "Siege": {"Light": 1.0, "Medium": 0.5, "Heavy": 1.0, "Fortified": 1.5, "Hero": 0.5, "Unarmored": 1.5, "Divine": null}, "Magic": {"Light": 1.25, "Medium": 0.75, "Heavy": 2.0, "Fortified": 0.35, "Hero": 0.5, "Unarmored": 1.0, "Divine": null}, "Chaos": {"Light": 1.0, "Medium": 1.0, "Heavy": 1.0, "Fortified": 1.0, "Hero": 1.0, "Unarmored": 1.0, "Divine": null}, "Spells": {"Light": 1.0, "Medium": 1.0, "Heavy": 1.0, "Fortified": 1.0, "Hero": 0.7, "Unarmored": 1.0, "Divine": 0.25}, "Hero": {"Light": 1.0, "Medium": 1.0, "Heavy": 1.0, "Fortified": 0.5, "Hero": 1.0, "Unarmored": 1.0, "Divine": null}};
export function typeFactor(attackType,armorType){return DAMAGE_TABLE[attackType]?.[armorType]??1;}
export function damageAfterArmor(amount,attackType,armorType,armor){return amount*typeFactor(attackType,armorType)*armorFactor(armor);}
export function rollDamage(def,random){return def.min+Math.floor(random()*(def.max-def.min+1));}
export function cellAt(x,y,team=0,routes=ROAD_ROUTES) {
  const rx=team===0?x:(routes===MAP_ROUTES.courts?mapWidth('courts'):classicWidth)-x;
  if(!Number.isFinite(x)||!Number.isFinite(y)||rx<60||rx>WORLD.base-60||y<130||y>WORLD.height-130)return null;
  if(routes===MAP_ROUTES.courts&&rx<103&&(y<602||y>WORLD.height-602))return null;
  // Keep the entire 80 x 80 footprint away from the castle and road edges.
  if(Math.hypot(rx-WORLD.castleX,y-WORLD.height/2)<342)return null;
  for(const points of Object.values(routes))for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((rx-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
    if(Math.hypot(rx-a.x-t*dx,y-a.y-t*dy)<WORLD.roadWidth/2+57.5)return null;
  }
  return {x,y,lane:y<WORLD.height/2?'north':'south'};
}
export function allCells(team,routes=ROAD_ROUTES) {
  const a=[]; for(const lane of ['north','south'])for(let row=0;row<GRID.rows;row++)for(let col=0;col<GRID.cols;col++){const x=GRID.x+col*GRID.dx;a.push(cellAt(team===0?x:(routes===MAP_ROUTES.courts?mapWidth('courts'):classicWidth)-x,GRID[lane]+row*GRID.dy,team,routes));}return a.filter(Boolean);
}
const distance=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2);
export class Game {
  constructor(options={}) {
    this.options={race:'Realmguard',enemies:1,allies:0,difficulty:'normal',solidBuildings:false,...options};
    this.worldWidth=mapWidth(this.options.map);
    this.routes=this.options.map==='courts'?MAP_ROUTES.courts:ROAD_ROUTES;
    this.seed=options.seed??1234567; this.time=0;this.nextId=1;this.buildings=[];this.units=[];this.effects=[];this.events=[];this.winner=null;this.kills=[0,0];this.spawned=[0,0];
    this.castles=[0,1].map(team=>({id:'castle'+team,type:'castle',team,x:team?this.worldWidth-WORLD.castleX:WORLD.castleX,y:WORLD.height/2,hp:RULES.castleHP,maxHP:RULES.castleHP,armor:8,cooldown:0,radius:285}));
    this.players=[];this.corpses=[];
    this.buildingMemory=[new Map(),new Map()];
    const roster=availableRaces(this.options.finishedArtOnly);
    if(this.options.finishedArtOnly&&!roster.includes(this.options.race))this.options.race=roster[0];
    this.addPlayer(0,this.options.race,false);
    const botRace=()=>!this.options.finishedArtOnly&&this.options.sameRace?this.options.race:this.pick(roster);
    for(let i=0;i<this.options.allies;i++)this.addPlayer(0,botRace(),true);
    for(let i=0;i<this.options.enemies;i++)this.addPlayer(1,botRace(),true);
    for(const p of this.players){p.perk=p.ai?(options.aiPerks?this.pick(PERKS).name:''):(PERKS.some(v=>v.name===options.perk)?options.perk:'');initializePerk(this,p);}
    this.log('Das Gefecht beginnt. Baue im Norden oder Süden deines Lagers.');
  }
  random(){ this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296; }
  pick(a){return a[Math.floor(this.random()*a.length)];}
  // Visibility is an observation rule shared by rendering, selection, HUD and spells.
  // Only the observer's living troops reveal terrain outside their own camp.
  view(owner=0){
    const team=this.players[owner].team;
    const sources=[],detectors=[],byId=new Map(),cells=new Map(),covered=new Map();
    const add=unit=>{
      sources.push(unit);
      const key=(Math.floor(unit.x/320)+8)*64+Math.floor(unit.y/320)+8;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(unit);
      if(unit.def?.abilities?.includes('Keen Sight'))detectors.push(unit);
    };
    for(const u of this.units){byId.set(u.id,u);if(u.hp>0&&(u.team??this.players[u.owner]?.team)===team)add(u);}
    for(const p of this.players)if(p.team===team&&p.worker)add(p.worker);
    const base={x:team?this.worldWidth-WORLD.base:0,y:0,width:WORLD.base,height:WORLD.height};
    const visible=point=>{
      if(point.sourceId){const subject=byId.get(point.sourceId);if(subject&&!visible(subject))return false;}
      if(point.targetId){const subject=byId.get(point.targetId);if(subject&&!visible(subject))return false;}
      if(point.type==='castle')return true;
      if(point.team!==team&&(point.cloaked||point.sleepUntil>this.time)&&!(point.revealedUntil>this.time)&&!detectors.some(u=>distance(u,point)<400))return false;
      if(point.revealedUntil>this.time)return true;
      if(point.x<0||point.y<0||point.x>this.worldWidth||point.y>WORLD.height)return false;
      if(point.x>=base.x&&point.x<=base.x+base.width)return true;
      if(point.type==='unit'&&point.team===team&&point.hp>0)return true;
      // A single observer at most vision - halfDiagonal from the tile centre sees the whole tile.
      const tileX=Math.floor(point.x/64),tileY=Math.floor(point.y/64),key=tileX*64+tileY;
      const witness=covered.get(key),mx=tileX*64+32,my=tileY*64+32,inner=(WORLD.vision-46)**2;
      if(witness&&(witness.x-mx)**2+(witness.y-my)**2<=inner)return true;
      const cx=Math.floor(point.x/320),cy=Math.floor(point.y/320);
      for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++){
        const list=cells.get((x+8)*64+y+8);
        if(list)for(const u of list)if((u.x-point.x)**2+(u.y-point.y)**2<=WORLD.vision**2){
          if((u.x-mx)**2+(u.y-my)**2<=inner)covered.set(key,u);
          return true;
        }
      }
      return false;
    };
    return {base,sources,visible};
  }
  // Global specials retain map-wide reach, but cannot acquire undetected stealth targets.
  localVisible(observer,target){
    if((target.cloaked||target.sleepUntil>this.time)&&!(target.revealedUntil>this.time)){
      return this.units.some(u=>u.team===observer.team&&u.hp>0&&u.def.abilities?.includes('Keen Sight')&&distance(u,target)<400);
    }
    return true;
  }
  get tickInterval(){return this.units.length>=1200?1/12:this.units.length>=650?1/20:1/30;}
  get unitLimit(){return RULES.maxUnits;}
  spellTargets(source){return this.liveUnits(1-source.team).filter(v=>!v.cloaked&&!(v.sleepUntil>this.time)||this.view(source.owner).visible(v));}
  rememberBuildings(){
    for(const team of [0,1]){
      const observer=this.players.find(p=>p.team===team);if(!observer)continue;
      const memory=this.buildingMemory[team];let sight;
      const visible=b=>b.type==='castle'||(sight??=this.view(observer.id)).visible(b);
      const structures=[...this.buildings,...this.castles];
      for(const [id,old] of memory)if(visible(old)&&!structures.some(b=>b.id===id&&b.hp>0))memory.delete(id);
      for(const b of structures)if(b.team!==team&&visible(b)){
        if(b.hp<=0)memory.delete(b.id);
        else memory.set(b.id,{...b,def:b.def?{...b.def}:undefined,lastSeen:this.time,remembered:true});
      }
    }
  }
  addPlayer(team,race,ai){ const id=this.players.length;this.players.push({id,team,race,ai,name:!ai?'Du':'bot'+id,gold:250,wood:125,food:1,income:RULES.baseIncome,strike:1,nextAI:2+id*1.2,spent:0,kills:0,items:{},itemCooldowns:{},buffs:{},color:COLORS[team?4+this.players.filter(p=>p.team===1).length:this.players.filter(p=>p.team===0).length]}); }
  log(text,owner){this.events.unshift({text,time:this.time,owner});this.events.length=Math.min(this.events.length,30);}
  foodUsed(p){return this.buildings.filter(b=>b.owner===p.id&&b.hp>0).reduce((s,b)=>s+b.def.food,0);}
  reason(p,def,old=null){
    if(def.name==='Mythic Totem'&&['Stillness Totem','Mending Totem','Stamina Totem'].every(mode=>this.buildings.some(v=>v!==old&&v.owner===p.id&&v.hp>0&&(v.mode===mode||v.def.name===mode))))return 'Alle drei Totem-Kategorien sind bereits vorhanden.';
    if(['Gilded Shrine of Law','Valiant Shrine'].includes(def.name)&&this.buildings.filter(b=>b.owner===p.id&&b.hp>0&&b!==old&&b.def.name===def.name).length>=2)return 'Maximal zwei dieser Schreine.';
    if(p.perk==='Spireless'&&def.key==='Y')return 'Spireless: Y-Gebäude sind gesperrt.';
    if(!isSupported(def))return 'Diese Spezialfähigkeit ist noch nicht spielbar.';
    if(p.gold+1e-6<def.gold)return 'Nicht genug Gold.';
    if(p.wood+1e-6<def.wood)return 'Nicht genug Holz.';
    if(this.foodUsed(p)-(old?.def.food||0)+def.food>p.food)return 'Legendär-Limit erreicht. Kaufe einen Wedge of Gouda.';
    return '';
  }
  isFree(cell,ignore=null){return cell&&!this.buildings.some(b=>b!==ignore&&b.hp>0&&Math.abs(b.x-cell.x)<80&&Math.abs(b.y-cell.y)<80);}
  buy(p,def){
    p.gold-=def.gold;p.wood-=def.wood;p.spent+=def.gold;
    const u=troop(def);const siege=u?.attackType==='Siege';
    if(def.unitName){p.income+=def.gold*(siege?.018:.02);if(!def.wood)p.wood+=def.gold*(siege?.75:1);}
    else p.income+=def.gold*incomeRate(def);
  }
  build(owner,defId,x,y){
    if(this.winner!==null)return {error:'Das Gefecht ist beendet.'};
    const p=this.players[owner],def=buildingById.get(defId);if(!p||!def||def.race!==p.race||def.fromName)return {error:'Ungültiger Bauplan.'};
    const cell=cellAt(x,y,p.team,this.routes);if(!cell)return {error:'Baue innerhalb deines Bauareals, abseits von Straßen und Schloss.'};
    if(!this.isFree(cell))return {error:'Hier überschneidet sich das Gebäude mit einem bestehenden Gebäude.'};
    const error=this.reason(p,def);if(error)return {error};
    const priorIncome=p.income;this.buy(p,def);
    const b={id:this.nextId++,type:'building',owner,team:p.team,def,...cell,hp:buildingMenuCategory(def)==='defense'?def.hp*.1:def.hp,maxHP:def.hp,armor:def.armor,buildLeft:def.buildTime,progress:0,cooldown:0,enabled:true,radius:27,investedGold:def.gold,investedWood:def.wood,incomeValue:p.income-priorIncome};
    if(def.name==='Mythic Totem')b.mode=['Stillness Totem','Mending Totem','Stamina Totem'].find(mode=>!this.buildings.some(v=>v.owner===owner&&v.hp>0&&(v.mode===mode||v.def.name===mode)));
    this.buildings.push(b);if(owner===0)this.log(def.name+' wird in der '+(b.lane==='north'?'Nord':'Süd')+'-Lane gebaut.');return {building:b};
  }
  upgrade(id,defId){
    const b=this.buildings.find(b=>b.id===id),def=buildingById.get(defId);if(!b||!def||b.buildLeft>0||!upgrades(b.def).includes(def))return {error:'Upgrade nicht verfügbar.'};
    const p=this.players[b.owner],error=this.reason(p,def,b);if(error)return {error};
    const priorIncome=p.income;this.buy(p,def);b.investedGold+=def.gold;b.investedWood+=def.wood;b.incomeValue+=p.income-priorIncome;b.hp=def.hp*(b.hp/b.maxHP);b.maxHP=def.hp;b.armor=def.armor;b.def=def;b.buildLeft=def.buildTime;b.progress=0;return {building:b};
  }
  sell(id){const b=this.buildings.find(b=>b.id===id);if(!b||b.owner!==0||b.hp<=0)return false;const p=this.players[0];p.gold+=b.investedGold*.5;p.wood+=b.investedWood*.5;p.income-=b.incomeValue;b.incomeValue=0;b.hp=0;this.log(b.def.name+' abgerissen (50 % der investierten Kosten zurück).');return true;}
  path(team,lane,x,y){const points=this.routes[lane].map(p=>({x:team?this.worldWidth-p.x:p.x,y:p.y}));const forward=points.filter(p=>(team?this.worldWidth-p.x:p.x)>=Math.max(WORLD.exit,team?this.worldWidth-x:x));if(this.routes===MAP_ROUTES.courts&&(team?this.worldWidth-x:x)<WORLD.exit){
      const join=Math.max(980,team?this.worldWidth-x:x);
      return [{x,y},{x:team?this.worldWidth-join:join,y:this.routes[lane][7].y},...forward];
    }return [{x,y},...forward];}
  spawn(b,override=null){
    if(this.units.length>=RULES.maxUnits)return false;
    let def=override||troop(b.def);if(!def)return false;
    if(def.perkBaseRange!==undefined){def={...def,range:def.perkBaseRange,second:def.perkBaseSecond};delete def.perkBaseRange;delete def.perkBaseSecond;}
    const spawn=spawnPosition(this,b,def);if(!spawn)return false;
    const jitter=(this.random()-.5)*40;
    const u={id:this.nextId++,type:'unit',owner:b.owner,team:b.team,def,lane:b.lane,x:spawn.x,y:spawn.y,hp:def.hp,maxHP:def.hp,mana:def.mana||0,armor:def.armor,cooldown:this.random()*.2,radius:def.legendary?16:10,path:this.path(b.team,b.lane,spawn.x,spawn.y),waypoint:1,offset:jitter};
    if(hasUnitSprites(def))u.visualBornAt=this.time;
    perkSpawn(this,u,b);initializeAbilities(this,u);this.units.push(u);this.tickIds?.set(u.id,u);this.addToBattleGrid?.(u);if(b.type==='building'&&b.def.unitName)supportSpawn(this,b,u);this.spawned[b.team]++;this.effects.push({type:'spawn',x:u.x,y:u.y,team:u.team,life:.7,maxLife:.7});return u;
  }
  summon(b,key,x,y){const u=this.spawn({...b,x,y},summonDef(key,this.players[b.owner].race));if(u){u.x=x;u.y=y;u.summoned=true;if(u.def.lifetime)u.expiresAt=this.time+u.def.lifetime;}return u;}
  liveUnits(team,lane){return this.units.filter(u=>u.hp>0&&(team===undefined||u.team===team)&&(!lane||u.lane===lane));}
  hit(target,amount,source,spell=false,absolute=false,showDamage=spell){
    if(target.hp<=0||target.invulnerable)return;
    if(reflectAttack(this,target,amount,source,spell))return;
    if((spell||absolute||source?.effect)&&source?.type==='building'&&source.team!==target.team&&blockBuildingEffect(this,target,source,absolute))return;
    let armor=(target.armor||0)+modifiers(this,target).armor-(target.sunderUntil>this.time?4:0);
    const blight=target.type==='unit'&&this.buildings.some(b=>b.hp>0&&b.buildLeft<=0&&b.enabled&&!(b.disabledUntil>this.time)&&b.team!==target.team&&b.def.name==='Eye of Blight');
    if(blight){
      armor-=6;
      if((target.blightVisualAt??0)<=this.time){emitAbilityImpact(this,target,'Gaze of Blight');target.blightVisualAt=this.time+2.5;}
    }
    const attackType=spell?'Spells':source?.def?.attackType||source?.attackType||'Normal';
    const armorType=target.type==='unit'?target.def.armorType:'Fortified';
    if(!absolute&&modifiers(this,target).ethereal){if(!spell&&!['Magic','Spells'].includes(attackType))return;amount*=1.66;}
    if(!absolute)amount=perkDamage(this,source,target,amount,spell);
    if(!absolute)amount*=target.incomingFactor??1;
    amount=defensiveAmount(this,target,amount,source,spell,absolute);
    const beforeHP=target.hp;
    const resolved=absolute?amount:perkIncoming(this,target,damageAfterArmor(amount,attackType,armorType,armor)*(spell&&blight?1.12:1)*modifiers(this,target).damageTaken,spell);
    target.hp-=resolved;
    const actor=source?.retaliation?source:(this.tickIds?this.tickIds.get(source?.id):this.units.find(v=>v.id===source?.id))||source;
    const actualDamage=Math.min(beforeHP,Math.max(0,beforeHP-target.hp));
    if(actualDamage>0&&hasUnitSprites(target.def)){target.visualHurtAt=this.time;if(target.hp<=0)target.visualDeathAt=this.time;}
    const sourceAlive=source?.type==='unit'?(this.tickIds?this.tickIds.get(source.id)?.hp>0:this.units.some(v=>v.id===source.id&&v.hp>0)):source?.hp===undefined||source.hp>0;
    if(actualDamage>0){
      const ability=this.visualAbility?.source===actor?this.visualAbility.name:showDamage&&actor?.type==='building'?(actor.mode||actor.def.name):null;
      if(ability)emitAbilityImpact(this,target,ability);
    }
    if(actualDamage>0&&showDamage)emitCombat(this,target,sourceAlive?source:null,actualDamage,'damage',attackType);
    supportAttacked(this,target,actor,actualDamage,spell);
    abilityOnDamage(this,target,actor,actualDamage,spell);
    if(!spell&&actor?.leechUntil>this.time)applyHealing(this,actor,actualDamage*actor.leech,actor);
    if(target.hp<=0&&source){
      const p=this.players[source.owner];if(p){p.gold+=target.type==='unit'?unitBounty(target.def)*(target.caged&&this.players[target.owner]?.perk==='Gilded Mail'?2:1):25;p.kills++;}
      if(target.type==='unit'){abilityOnDeath(this,target,actor);supportDeath(this,target,actor);if(!target.summoned)this.corpses.push({x:target.x,y:target.y,lane:target.lane,unit:target,expiresAt:this.time+30});this.kills[source.team]++;this.effects.push({type:'death',x:target.x,y:target.y,team:target.team,cloaked:target.cloaked,sleepUntil:target.sleepUntil,revealedUntil:target.revealedUntil,life:.6,maxLife:.6});}
      if(target.type==='building'){const owner=this.players[target.owner];owner.income-=target.incomeValue;target.incomeValue=0;}
      if(target.type==='castle'&&this.winner===null){this.winner=source.team;this.log((source.team===0?'West':'Ost')+' gewinnt! Die gegnerische Burg ist gefallen.');}
    }
  }
  attack(u,target){
    if(u.hp<=0||target.hp<=0)return;
    if((target.cloaked||target.sleepUntil>this.time)&&!this.view(u.owner).visible(target))return;
    const def=attackProfile(u.def,target,this.time),p=this.players[u.owner];
    if(!def||modifiers(this,u).ethereal||modifiers(this,u).stun)return;
    if(u.cloaked){
      if(target.type!=='castle'||target.team===u.team)return;
      breakDuskCloak(u);
    }
    if(u.volatilityArmed){suicideExplosion(this,u,target,375);return;}
    if(target.type!=='castle'&&def.abilities.includes('Faintheart')&&(u.abilityTimers?.['Chambered Round']||0)>this.time)return;
    if(hasUnitSprites(u.def)){u.visualHeavy=false;u.visualAttackAt=this.time;u.visualAttackYaw=Math.atan2(target.y-u.y,target.x-u.x);}
    let damage=((def.abilities.includes('Thunder Strike')||def.abilities.includes('Visions of Glory'))?0:rollDamage(def,()=>this.random()))*(u.weakenUntil>this.time?.7:1);
    // The Pair has no catalogue base damage; use its Clobber value for the objective.
    if(target.type==='castle'&&def.name==='The Pair'&&def.max===0)damage=25*(u.weakenUntil>this.time?.7:1);
    damage*=1+(p.buffs.twofold>this.time?1:0)+(p.buffs.fourfold>this.time?3:0)+(p.items.drums?.33:0);
    damage=attackBonus(this,u,target,damage);
    let hitLanded=false;
    if(this.random()>=modifiers(this,u).miss){const before=target.hp;this.hit(target,damage,{...u,def},def.attackType==='Spells',false,false);if(target.hp<before||def.abilities.includes('Thunder Strike')||def.abilities.includes('Visions of Glory')){hitLanded=true;if(u.hp>0)onAbilityAttack(this,u,target,damage,Math.min(before,Math.max(0,before-target.hp)));}}
    if(u.hp<=0)return;
    if(hitLanded&&def.abilities.includes('Titanic Sword')){ emitAbilityImpact(this,target,'Titanic Sword');const factor=def.name==='Havoc Paragon'?.35:.25;for(const enemy of this.liveUnits(1-u.team,u.lane))if(enemy!==target&&attackProfile(def,enemy,this.time)&&distance(enemy,target)<65)this.hit(enemy,damage*factor,u); }
    this.effects.push(weaponEffect(u,target,def.attackType,def.range>150,this));
    u.cooldown=def.cooldown/Math.max(.1,modifiers(this,u).attackSpeed)/(p.items.horn?1.3:1)*(u.fatigueUntil>this.time?1.5:1);
    if(u.fastHits>0){u.fastHits--;u.cooldown=TEST_RULES.bruteInterval;}
  }
  salvation(owner){
    const p=this.players[owner];if(!p.strike)return {error:'Dein Rettungsschlag ist bereits verbraucht.'};
    const base=p.worker||this.castles[p.team],targets=this.liveUnits(1-p.team).filter(u=>distance(u,base)<850);
    if(!targets.length)return {error:'Keine Feinde im Schutzbereich deiner Burg.'};
    p.strike--;for(const u of targets)this.hit(u,u.hp,{owner,team:p.team},true,true);
    this.effects.push({type:'strike',x:base.x,y:base.y,team:p.team,life:1.3,maxLife:1.3});this.log('Rettungsschlag: '+targets.length+' Feinde im Lager vernichtet.',owner);return {count:targets.length};
  }
  workerCommand(order,append=false,owner=0){return orderWorker(this,owner,order,append);}
  orderBuild(owner,id,x,y){return this.build(owner,id,x,y);}
  stopWorker(owner=0){stopWorker(this,owner);}
  netIncome(p){return tax(p.income);}
  buyItem(key,owner=0){return purchaseItem(this,key,owner);}
  useItem(id,point,owner=0){return useInventoryItem(this,owner,id,point);}
  blinkWorker(point,owner=0){
    const p=this.players[owner];if(!p?.worker||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return {error:'Ungültiges Ziel.'};
    const x=p.team?this.worldWidth-point.x:point.x;
    if(x<60||x>WORLD.base-60||point.y<60||point.y>WORLD.height-60)return {error:'Der Arbeiter muss im eigenen Lager bleiben.'};
    if(!workerFree(this,point))return {error:'Blink benötigt freien Boden.'};
    if(p.worker.blinkReady>this.time)return {error:'Blink lädt noch auf.'};
    stopWorker(this,owner);Object.assign(p.worker,{x:point.x,y:point.y,lane:point.y<WORLD.height/2?'north':'south',blinkReady:this.time+5});
    this.effects.push({type:'spawn',x:point.x,y:point.y,team:p.team,life:.7,maxLife:.7});return {ok:true};
  }
  perkCommand(command,point=null,owner=0){
    const p=this.players[owner];if(!p)return {error:'Spieler nicht gefunden.'};
    if(command==='throttle'&&p.perk==='Full Throttle'){
      if(p.throttle&&this.time<p.throttleLock)return {error:'Mindestens einen Einkommenstakt aktiv lassen.'};
      p.throttle=!p.throttle;if(p.throttle){p.throttlePenalty=Math.max(.1,p.throttlePenalty||0);p.throttleLock=this.time+RULES.incomeTick;}return {ok:true};
    }
    const key=p.perk==='Workshop Blessing'?'workshop':p.perk==='Sorcery Blessing'?'sorcery':null;
    const b=point&&this.buildings.find(b=>b.owner===owner&&b.hp>0&&b.buildLeft<=0&&distance(b,point)<50);
    if(!key||!b||(key==='workshop'?!b.def.unitName:!manaBuilding(b)))return {error:'Wähle ein passendes eigenes, fertiges Gebäude.'};
    p[key]=b.id;emitStatus(this,b,p.perk,{},b);return {ok:true};
  }
  placeTinyTower(owner,item,point){
    const p=this.players[owner],cell=cellAt(point.x,point.y,p.team,this.routes);if(!cell||!this.isFree(cell))return {error:'Freien Bauplatz im eigenen Lager wählen.'};
    const def={id:'tiny-'+owner,race:p.race,name:'Tiny Lookout Tower',hp:600,armor:3,armorType:'Fortified',attackType:'Pierce',min:45,max:45,cooldown:1,range:900,gold:0,wood:0,food:0,buildTime:5,abilities:'Testdaten: 600 HP, 3 Rüstung, 5 s Bauzeit'};
    this.buildings.push({id:this.nextId++,type:'building',owner,team:p.team,def,...cell,hp:600,maxHP:600,armor:3,buildLeft:5,progress:0,cooldown:0,enabled:true,radius:27,investedGold:0,investedWood:0,incomeValue:0});
    p.inventory=p.inventory.filter(i=>i!==item);return {ok:true};
  }
  ai(p){
    const pacing={easy:9,normal:5,hard:2.5}[this.options.difficulty];p.nextAI=this.time+pacing+this.random()*2;
    const own=this.buildings.filter(b=>b.owner===p.id&&b.hp>0);
    // Use the same inventory, visibility and cooldown rules as the human player.
    const visibleFoes=this.liveUnits(1-p.team).filter(u=>this.view(p.id).visible(u));
    const allies=this.liveUnits(p.team),injured=allies.filter(u=>u.hp<u.maxHP*.55).sort((a,b)=>a.hp/a.maxHP-b.hp/b.maxHP)[0];
    for(const item of [...p.inventory]){
      if(item.key==='sphere'&&visibleFoes.length)this.useItem(item.id,this.pick(visibleFoes),p.id);
      if(item.key==='granite'&&injured)this.useItem(item.id,injured,p.id);
      if(item.key==='haste'&&allies.length>=6)this.useItem(item.id,this.pick(allies),p.id);
      if(item.key==='fog'){const tower=this.buildings.find(b=>b.team!==p.team&&b.hp>0&&b.def.attackType&&b.def.range<=1000&&this.view(p.id).visible(b));if(tower)this.useItem(item.id,tower,p.id);}
      if(item.key==='spire'){const cell=allCells(p.team,this.routes).find(c=>this.isFree(c));if(cell)this.useItem(item.id,cell,p.id);}
    }
    if(p.gold>2000&&this.foodUsed(p)>=p.food)this.buyItem('gouda',p.id);
    if(p.gold>1000&&this.random()<.2)this.buyItem(this.pick(['drums','horn','sphere','glyph','granite','haste','bolt','multibolt','trebuchet','twofold','fourfold']),p.id);
    if(p.perk==='Workshop Blessing'&&!own.some(b=>b.id===p.workshop))p.workshop=own.filter(b=>b.def.unitName).sort((a,b)=>b.investedGold-a.investedGold)[0]?.id;
    if(p.perk==='Sorcery Blessing'&&!own.some(b=>b.id===p.sorcery))p.sorcery=own.find(b=>manaBuilding(b))?.id;
    if(p.perk==='Full Throttle'&&!p.throttle&&own.length>6){p.throttle=true;p.throttlePenalty=.1;p.throttleLock=this.time+10;}
    if(p.strike&&visibleFoes.filter(u=>distance(u,p.worker||this.castles[p.team])<850).length>=8)this.salvation(p.id);
    if(p.worker?.orders?.length)return;
    const damaged=own.find(b=>b.buildLeft<=0&&b.hp<b.maxHP*.7);if(p.worker&&damaged){orderWorker(this,p.id,{kind:'repair',target:damaged.id});return;}
    const ready=own.filter(b=>b.buildLeft<=0&&upgrades(b.def).some(d=>!this.reason(p,d,b)));
    if(ready.length&&(own.length>=6||this.random()<.25)){
      const b=this.pick(ready),def=this.pick(upgrades(b.def).filter(d=>!this.reason(p,d,b)));this.upgrade(b.id,def.id);return;
    }
    const wantSupport=own.length>=4&&this.random()<.25;
    const options=DATA.buildings.filter(b=>b.race===p.race&&!b.fromName&&isSupported(b)&&(wantSupport?!b.unitName:!!b.unitName)&&!this.reason(p,b));
    const cells=allCells(p.team,this.routes).filter(c=>this.isFree(c));
    if(options.length&&cells.length){const b=this.pick(options);const north=own.filter(b=>b.lane==='north').length;const south=own.length-north;const lane=north>south?'south':north<south?'north':this.pick(['north','south']);const usable=cells.filter(c=>c.lane===lane);const c=this.pick(usable.length?usable:cells);this.orderBuild(p.id,b.id,c.x,c.y);}

  }
  tick(dt){
    if(this.winner!==null)return;
    this.rememberBuildings();
    this.corpses=this.corpses.filter(c=>c.expiresAt>this.time);
    const previous=this.time;this.time+=dt;
    if(Math.floor(previous/RULES.incomeTick)<Math.floor(this.time/RULES.incomeTick))for(const p of this.players){p.gold+=Math.max(0,tax(p.income)-(p.throttleDebt||0));p.throttleDebt=0;}
    if(this.options.workers!==false)tickWorkers(this,dt);tickItems(this,dt);tickPerks(this,dt);
    for(const p of this.players)if(p.ai&&p.nextAI<=this.time)this.ai(p);
    updateNavigation(this);this.productionSpawns=new Set();
    for(const b of this.buildings){
      if(b.hp<=0)continue;
      if(b.buildLeft>0){if(buildingMenuCategory(b.def)==='defense')b.hp=Math.min(b.maxHP,b.hp+b.maxHP*.9*Math.min(dt,b.buildLeft)/Math.max(.01,b.def.buildTime));b.buildLeft=Math.max(0,b.buildLeft-dt);continue;}
      prepareMana(b,dt,perkManaRegen(this,b));
      for(const effect of Object.values(b.statuses||{}))if(effect.dot&&effect.until>previous)this.hit(b,effect.dot*Math.min(dt,effect.until-previous),effect.source,true);
      if(b.hp<=0||!b.enabled||b.disabledUntil>this.time)continue;
      passiveAuraTick(this,b);
      if(b.syncWith&&!this.buildings.some(v=>v.id===b.syncWith&&v.hp>0&&v.def.unitName&&v.def.period>=b.def.period)){b.syncWith=null;b.progress=0;}
      if(b.def.unitName&&b.def.name!=='Scrap Pile'&&!b.syncWith){b.progress+=dt;if(b.progress>=b.def.period&&this.spawn(b)){b.progress-=b.def.period;this.productionSpawns.add(b.id);}}
      if(!b.def.unitName||DATA.abilities.some(a=>a.owner===b.def.name&&a.race===b.def.race)){const priorCooldown=b.cooldown;const manaUser=manaBuilding(b);if(!manaUser||b.mana>=castCost(b)){this.specialTick(b,dt);if(b.cooldown>priorCooldown){if(manaUser)b.mana=Math.max(0,b.mana-castCost(b));if(!b.def.attackType)emitStatus(this,b,b.mode||b.def.name,{},b);}}else b.cooldown=Math.max(0,b.cooldown-dt);}
    }
    for(const b of this.buildings)if(b.syncWith&&b.hp>0&&b.buildLeft<=0&&b.enabled&&!(b.disabledUntil>this.time)){const parent=this.buildings.find(v=>v.id===b.syncWith);if(parent){b.progress=parent.progress;if(this.productionSpawns.has(parent.id))this.spawn(b);}}
    supportWorldTick(this,dt);zoneTick(this,dt);extendedWorldTick(this,dt);
    for(const clone of this.trappedClones||[])if(clone.until>this.time&&this.liveUnits(1-clone.team).some(v=>(!isFlying(v.def)||v.grounded)&&distance(v,clone)<80)){clone.until=0;if(clone.source?.def.name==='Minelayer')emitAbilityImpact(this,clone,'Clockwork Mine Burst');else if(clone.source?.def.name==='Resonstep Mystic')emitAbilityImpact(this,clone,'Resonant Clone');for(const v of this.liveUnits(1-clone.team).filter(v=>distance(v,clone)<100))this.hit(v,clone.damage||150,clone.source,true);}
    this.trappedClones=(this.trappedClones||[]).filter(v=>v.until>this.time);
    // Spatial buckets keep large armies responsive; combat only considers nearby enemies.
    const largeArmy=this.units.length>=650;
    const cellWidth=largeArmy?96:200;
    const buckets=[new Map(),new Map()];
    const addToGrid=u=>{
      const key=Math.floor(u.x/cellWidth)*64+Math.floor(u.y/cellWidth);
      const grid=buckets[u.team];
      if(!grid.has(key))grid.set(key,[]);
      const cell=grid.get(key);
      cell.push(u);
      return cell;
    };
    for(const u of this.units)if(u.hp>0)addToGrid(u);
    const nearby=(u,r,team=1-u.team)=>{
      const list=[],grid=buckets[team],r2=r*r;
      const right=Math.floor((u.x+r)/cellWidth),bottom=Math.floor((u.y+r)/cellWidth);
      for(let x=Math.floor((u.x-r)/cellWidth);x<=right;x++)for(let y=Math.floor((u.y-r)/cellWidth);y<=bottom;y++){
        const cell=grid.get(x*64+y);
        if(cell)for(const v of cell)if(v.team===team&&v.hp>0&&(u.x-v.x)**2+(u.y-v.y)**2<=r2)list.push(v);
      }
      return list;
    };
    this.addToBattleGrid=addToGrid;
    this.reteamInGrid=(u,oldTeam)=>{
      for(const cell of buckets[oldTeam].values()){
        const i=cell.indexOf(u);
        if(i!==-1){cell.splice(i,1);break;}
      }
      addToGrid(u);
    };
    if(largeArmy)this.nearbyUnits=nearby;
    // Long-range weapons can use allied vision while the reveal radius stays fixed.
    const combatSight=[];
    const targetVisible=(u,v,d2)=>d2<=WORLD.vision**2
      ?this.localVisible(u,v)
      :(combatSight[u.team]??=this.view(u.owner)).visible(v);
    this.tickIds=new Map(this.units.map(u=>[u.id,u]));
    this.moveBlockers=this.units.filter(v=>v.cageTarget||v.statuses?.['tree-growth']?.until>this.time);
    for(const u of this.units){
      if(u.hp<=0||u.repairer)continue;
      if(u.expiresAt<=this.time){u.hp=0;continue;}
      if(u.burnUntil>this.time){this.hit(u,20*Math.min(dt,u.burnUntil-this.time),u.burnSource,true);if(u.hp<=0)continue;}
      navigateUnit(this,u,u);
      const p=this.players[u.owner];u.hp=Math.min(u.maxHP,u.hp+(u.def.regen+(p.perk==='Wild Bloom'&&!u.caged?7:0))*dt);u.cooldown=Math.max(0,u.cooldown-dt);u.armor=u.def.armor;
      passiveAuraTick(this,u);abilityTick(this,u,dt);if(u.hp<=0)continue;const state=modifiers(this,u);u.grounded=state.grounded;
      if(hasUnitSprites(u.def))u.visualInReach=false;
      if(u.stunnedUntil>this.time||state.stun)continue;
      const reluctant=u.def.abilities.includes('Faintheart')&&(u.abilityTimers?.['Chambered Round']||0)>this.time;
      const reach=unitAttackReach(u.def.range,RULES.scale),aggro=acquisitionRange(u.def,RULES.scale);
      let target=u.forcedUntil>this.time?this.units.find(v=>v.id===u.forcedTarget&&v.hp>0&&this.view(u.owner).visible(v)&&attackProfile(u.def,v,this.time)):null,nearest=target?distance(u,target):Infinity;
      const cached=largeArmy&&!target&&!reluctant&&u.searchAt>this.time;
      if(cached&&u.combatTarget){
        const v=u.combatTarget,d=distance(u,v);
        if(v.hp>0&&v.team!==u.team&&d<=aggro&&attackProfile(u.def,v,this.time)&&targetVisible(u,v,d*d)) {target=v;nearest=d;}
      }
      if(!cached&&!reluctant&&!(target&&u.forcedUntil>this.time)){
        let bestSquared=aggro*aggro;
        for(let x=Math.floor((u.x-aggro)/cellWidth);x<=Math.floor((u.x+aggro)/cellWidth);x++){
          for(let y=Math.floor((u.y-aggro)/cellWidth);y<=Math.floor((u.y+aggro)/cellWidth);y++){
            const cell=buckets[1-u.team].get(x*64+y);
            if(!cell)continue;
            for(const v of cell){
              if(v.team===u.team||v.hp<=0)continue;
              const d=(v.x-u.x)**2+(v.y-u.y)**2;
              if(d>bestSquared||(target&&d===bestSquared))continue;
              if(u.cloaked&&!(v.mana>0||v.hp<=u.def.max+(u.def.name==='Royal Nightblade'?300:150)))continue;
              if(!attackProfile(u.def,v,this.time)||!targetVisible(u,v,d))continue;
              bestSquared=d;target=v;
            }
          }
        }
        if(target)nearest=Math.sqrt(bestSquared);
      }
      if(largeArmy&&!cached){u.searchAt=this.time+.14+(u.id%8)*.018;u.combatTarget=target;}
      if(!target){const castle=this.castles[1-u.team],d=distance(u,castle);if(attackProfile(u.def,castle,this.time)&&d<=reach+castle.radius+20){target=castle;nearest=d;}}
      if(!target&&!reluctant&&!u.cloaked)for(const b of this.buildings){
        if(b.team===u.team||b.hp<=0)continue;
        const profile=attackProfile(u.def,b,this.time),d=distance(u,b);
        if(profile&&d<nearest&&d<=unitAttackReach(profile.range,RULES.scale)+(b.radius??27)+3&&targetVisible(u,b,d*d)){target=b;nearest=d;}
      }
      if(u.def.abilities.includes('Scorch Aura')){
        const scorched=nearby(u,100);
        if(scorched.length)emitAbilityImpact(this,u,'Scorch Aura');
        for(const v of scorched)this.hit(v,33*dt,u,true);
      }
      if(target){
        const profile=attackProfile(u.def,target,this.time);
        const stop=unitAttackReach(profile?.range,RULES.scale)+(target.radius??(target.type==='building'?27:0));
        const inReach=nearest<=stop+.01;
        if(hasUnitSprites(u.def)){u.visualInReach=inReach;u.visualTargetYaw=Math.atan2(target.y-u.y,target.x-u.x);}
        if(inReach){if(u.cooldown<=0)this.attack(u,target);}
        else this.move(u,target,dt,nearest-stop);
      }else{
        let dest=u.path[u.waypoint];if(dest){const point={x:dest.x,y:dest.y+(u.waypoint<u.path.length-1?u.offset:0)};if(distance(u,point)<10)u.waypoint++;else this.move(u,point,dt);}
      }
    }
    this.moveBlockers=null;this.tickIds=null;this.nearbyUnits=null;this.addToBattleGrid=null;this.reteamInGrid=null;
    if(!largeArmy||this.time>=(this.separationAt||0)){
      const elapsed=this.lastSeparation===undefined?dt:this.time-this.lastSeparation;
      this.separateUnits(elapsed);this.lastSeparation=this.time;this.separationAt=this.time+.08;
    }
    for(const castle of this.castles){
      castle.cooldown-=dt;if(castle.cooldown<=0&&!(castle.disabledUntil>this.time)){const target=nearby(castle,300).filter(v=>this.view(this.players.find(p=>p.team===castle.team).id).visible(v)).sort((a,b)=>distance(a,castle)-distance(b,castle))[0];if(target){const owner=this.players.find(p=>p.team===castle.team).id;this.hit(target,85,{owner,team:castle.team});this.effects.push(weaponEffect(castle,target,'Pierce',true,this));castle.cooldown=1;}}
    }
    for(const u of this.units)if(u.hp<=0&&hasUnitSprites(u.def)){
      const yaw=(u.visualAttackAt??-Infinity)>=(u.visualMoveAt??-Infinity)?u.visualAttackYaw:u.visualMoveYaw;
      this.effects.push({type:'unit-fall',def:u.def,x:u.x,y:u.y,team:u.team,heading:unitHeading(yaw??(u.team?Math.PI:0)),life:1,maxLife:1,airborne:isAirborne(this,u),cloaked:u.cloaked,sleepUntil:u.sleepUntil,revealedUntil:u.revealedUntil});
    }
    this.units=this.units.filter(u=>u.hp>0);this.buildings=this.buildings.filter(b=>b.hp>0);
    this.rememberBuildings();
    let remaining=0;
    for(const e of this.effects){
      e.life-=dt;
      if(e.life>0)this.effects[remaining++]=e;
    }
    this.effects.length=remaining;
  }
  // Soft personal space, independent of damage and selection radii. Test radius: 8 world units.
  separateUnits(dt){
    const gap=RULES.separationRadius*2,live=this.units.filter(u=>u.hp>0),buckets=new Map(),budget=new Map(),fixed=new Set();
    const caged=new Map();for(const u of live)if(u.cageTarget&&u.expiresAt>this.time)caged.set(u.cageTarget,(caged.get(u.cageTarget)||0)+1);
    for(const u of live){
      const m=modifiers(this,u);
      if(u.repairer||u.def.speed<=0||u.stunnedUntil>this.time||m.root||m.stun||(caged.get(u.id)||0)>=3)fixed.add(u.id);
      budget.set(u.id,Math.max(0,dt)*30);
      const key=Math.floor(u.x/gap)*512+Math.floor(u.y/gap);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(u);
    }
    for(const u of live){const cx=Math.floor(u.x/gap),cy=Math.floor(u.y/gap);
      for(let x=cx-1;x<=cx+1;x++)for(let y=cy-1;y<=cy+1;y++)for(const v of buckets.get(x*512+y)||[]){
        if(v.id<=u.id||(isFlying(u.def)&&!u.grounded)!==(isFlying(v.def)&&!v.grounded))continue;
        let dx=v.x-u.x,dy=v.y-u.y,d=Math.sqrt(dx*dx+dy*dy);if(d>=gap)continue;const overlap=gap-d;
        if(d<.001){const angle=((u.id*97+v.id*31)%360)*Math.PI/180;dx=Math.cos(angle);dy=Math.sin(angle);d=1;}else{dx/=d;dy/=d;}
        const a=fixed.has(u.id)?0:Math.min(budget.get(u.id),overlap/(fixed.has(v.id)?1:2)),b=fixed.has(v.id)?0:Math.min(budget.get(v.id),overlap/(fixed.has(u.id)?1:2));
        if(isFlying(u.def)&&!u.grounded||groundPositionFree(this,u.x-dx*a,u.y-dy*a)){u.x=Math.max(0,Math.min(this.worldWidth,u.x-dx*a));u.y=Math.max(0,Math.min(WORLD.height,u.y-dy*a));}
        if(isFlying(v.def)&&!v.grounded||groundPositionFree(this,v.x+dx*b,v.y+dy*b)){v.x=Math.max(0,Math.min(this.worldWidth,v.x+dx*b));v.y=Math.max(0,Math.min(WORLD.height,v.y+dy*b));}
        budget.set(u.id,budget.get(u.id)-a);budget.set(v.id,budget.get(v.id)-b);
      }
    }
  }
  move(u,point,dt,travel=Infinity){const mods=modifiers(this,u);point=navigateUnit(this,u,point);if(!point)return;if(mods.root||mods.stun)return;if(!isFlying(u.def)&&(this.moveBlockers||this.units).some(t=>t!==u&&t.hp>0&&t.statuses?.['tree-growth']?.until>this.time&&Math.hypot(t.x-u.x,t.y-u.y)<22))return;if(!isFlying(u.def)&&(this.moveBlockers||this.units).filter(t=>t.hp>0&&t.cageTarget===u.id&&t.expiresAt>this.time).length>=3)return;const d=distance(u,point);if(d<.01)return;const p=this.players[u.owner];const speed=u.def.speed*RULES.scale*(p.items.horn?1.15:1)*(p.buffs.haste>this.time||u.hasteUntil>this.time?2:1);const step=Math.min(d,travel,speed*dt*Math.max(0,mods.moveSpeed)*(u.slowUntil>this.time?.6:1));const ox=u.x,oy=u.y;const nx=u.x+(point.x-u.x)/d*step,ny=u.y+(point.y-u.y)/d*step;if(isFlying(u.def)&&!u.grounded||groundPositionFree(this,nx,ny)){u.x=nx;u.y=ny;}else if(groundPositionFree(this,nx,u.y))u.x=nx;else if(groundPositionFree(this,u.x,ny))u.y=ny;
    if(hasUnitSprites(u.def)&&(u.x!==ox||u.y!==oy)){
      u.visualMoveAt=this.time;u.visualMoveYaw=Math.atan2(u.y-oy,u.x-ox);
      u.visualTravel=(u.visualTravel||0)+Math.hypot(u.x-ox,u.y-oy);
    }
  }
  commandBuilding(id,command,point=null){
    const b=this.buildings.find(b=>b.id===id&&b.owner===0&&b.hp>0&&b.buildLeft<=0);if(!b)return {error:'Gebäude nicht bereit.'};
    if(['flag','sync','unsync'].includes(command))return productionCommand(this,b,command,point);
    if(command==='tether'&&b.def.name==='Aether Generator'){
      const target=this.buildings.find(v=>v.hp>0&&v.team===b.team&&point&&Math.hypot(v.x-point.x,v.y-point.y)<45);
      if(!target||target===b||!manaBuilding(target)||target.def.name==='Surf Warden')return {error:'Wähle ein verbündetes Mana-Gebäude.'};
      if(this.buildings.some(v=>v!==b&&v.hp>0&&v.def.name==='Aether Generator'&&v.tether===target.id))return {error:'Dieses Gebäude besitzt bereits eine Verbindung.'};b.tether=target.id;return {ok:true};
    }
    if(command==='aim'&&b.def.name==='Heavenly Qi Tower'){
      if(!point||point.x<0||point.y<0||point.x>this.worldWidth||point.y>WORLD.height||distance(b,point)<TEST_RULES.qiMinimum)return {error:'Wähle einen Punkt auf der Karte, mindestens 240 Karteneinheiten entfernt (Testwert).'};
      b.aim={x:point.x,y:point.y};return {ok:true};
    }
    const choices=b.def.name==='Tomes of Summoning'?['Primordial Downpour','Starstone Barrage']:b.def.name==='Mythic Totem'?['Stillness Totem','Mending Totem','Stamina Totem']:[];
    if(choices.includes(command)){if(b.def.name==='Mythic Totem'&&this.buildings.some(v=>v!==b&&v.owner===b.owner&&v.hp>0&&(v.def.name===command||v.mode===command)))return {error:'Diese Totem-Kategorie existiert bereits.'};b.mode=command;return {ok:true};}
    if(b.def.name==='Well of Anguish'&&command==='store'){b.storeCharges=!b.storeCharges;return {ok:true};}
    if(b.def.name==='Well of Anguish'&&command==='burst'){let fired=0;while(b.charges>0){const target=this.liveUnits(1-b.team).filter(v=>this.view(b.owner).visible(v)).sort((a,c)=>a.hp-c.hp)[0];if(!target)break;emitSpellTrail(this,b,target,'Touch of Anguish');emitAbilityImpact(this,target,'Touch of Anguish');this.hit(target,160,b,true);if(target.hp<=0)this.summon({...b,lane:target.lane},'ghost',target.x,target.y);b.charges--;fired++;}return fired?{ok:true}:{error:'Keine Ladung oder kein sichtbares Ziel.'};}
    if(b.def.name==='Flurryveil Spring'&&command==='detonate'){if((b.detonateAt||0)>this.time)return {error:'Winter’s Fury lädt noch auf.'};const snow=(this.snow||[]).filter(s=>s.owner===b.id&&(!point||Math.hypot(s.x-point.x,s.y-point.y)<100));if(!snow.length)return {error:'An dieser Stelle liegt kein eigener Schnee.'};for(const patch of snow)emitAbilityImpact(this,patch,'Winter’s Fury');for(const v of this.liveUnits(1-b.team))if(snow.some(s=>Math.hypot(v.x-s.x,v.y-s.y)<100))this.hit(v,350,b,true);this.snow=this.snow.filter(s=>!snow.includes(s));b.detonateAt=this.time+20;return {ok:true};}
    return {error:'Unbekannter Gebäudebefehl.'};
  }
  specialTick(b,dt){
    if(b.def.name==='Tomes of Summoning'||b.def.name==='Mythic Totem'){
      const mode=b.mode||(b.def.name==='Tomes of Summoning'?'Primordial Downpour':'Stillness Totem');
      const original=b.def;b.def={...b.def,name:mode};this.specialTick(b,dt);b.def=original;return;
    }
    if(manaBuilding(b)&&activeStructures(this,b.team,'Dynamo Station').some(v=>distance(v,b)<180))b.cooldown-=dt*.25;
    if(extendedBuilding(this,b,dt))return;
    if(supportTick(this,b,dt))return;
    if(specialAbilityTick(this,b,dt))return;
    b.cooldown-=dt;
    const name=b.def.name;
    if(b.cooldown<=0&&['Arcane Wreckage','Nameless One','Skull Heap','Skull Altar'].includes(name)){
      if(name.startsWith('Skull ')){const corpse=this.corpses.find(c=>c.expiresAt>this.time);if(corpse&&this.units.length<RULES.maxUnits){const key=name==='Skull Heap'?(this.random()<.1?'skeleton2':'skeleton1'):(this.random()<.5?'skeleton2':'skeleton3');if(this.summon({...b,lane:corpse.lane},key,corpse.x,corpse.y)){this.corpses.splice(this.corpses.indexOf(corpse),1);b.cooldown=12;}}return;}
      const target=this.pick(this.spellTargets(b).filter(u=>name!=='Nameless One'||!isAirborne(this,u)));if(!target)return;
      if(name==='Nameless One'){emitSpellTrail(this,b,target,'Uncanny Cage');emitAbilityImpact(this,target,'Uncanny Cage');for(let i=0;i<6;i++){const a=i*Math.PI/3,t=this.summon({...b,lane:target.lane},'tentacle',target.x+Math.cos(a)*45,target.y+Math.sin(a)*45);if(t)t.cageTarget=target.id;}b.cooldown=12;return;}
      const effect=Math.floor(this.random()*8);b.cooldown=10;
      if(effect===0)this.hit(target,120,b,true);
      if(effect===1)status(this,target,'wreckage-stun',{stun:true},3,b);
      if(effect===2)status(this,target,'wreckage-armor',{armor:-4},10,b);
      if(effect===3)status(this,target,'wreckage-slow',{moveSpeed:.6},8,b);
      if(effect===4)status(this,target,'wreckage-weaken',{damage:.7},8,b);
      if(effect===5)status(this,target,'wreckage-fatigue',{attackSpeed:1/1.5},8,b);
      if(effect===6)status(this,target,'wreckage-burn',{dot:20},6,b);
      if(effect===7)for(const u of this.liveUnits(1-b.team).filter(u=>distance(u,target)<100))this.hit(u,80,b,true);
      emitSpellTrail(this,b,target,'Arcane Wreckage');emitAbilityImpact(this,target,'Arcane Wreckage');return;
    }
    if(b.cooldown<=0){
      const enemies=this.liveUnits(1-b.team);
      const immune=u=>/immune to[^.]*instant death/i.test(u.def.abilities);
      if(name.startsWith('Annuller (Level ')||name==='Corpse Pit'){
        const target=this.pick(this.spellTargets(b).filter(u=>!immune(u)));
        if(target){const victims=name==='Corpse Pit'?[target]:enemies.filter(u=>u.def.name===target.def.name&&!immune(u));for(const v of victims){this.hit(v,v.hp,b,true,true);if(v.hp<=0&&name!=='Corpse Pit')emitAbilityImpact(this,v,'Annul');}b.cooldown=name==='Corpse Pit'?15:({1:50,2:37.5,3:25})[Number(name.match(/Level (\d)/)[1])];}return;
      }
      if(name==='Stillness Totem'){
        if(enemies.length){for(const u of enemies)status(this,u,'Stillness',{stun:true},4,b);b.cooldown=40;}return;
      }
      if(name==='Shivercap'){
        const target=this.pick(this.spellTargets(b).filter(u=>isAirborne(this,u)));if(target){this.hit(target,200,b,true);status(this,target,'Packed Snowball',{stun:true},2.5,b);b.cooldown=6;}return;
      }
      if(name==='Rime Hurler'){
        const target=this.pick(this.buildings.filter(v=>v.hp>0&&v.team!==b.team));if(target){this.hit(target,50,{...b,def:{...b.def,attackType:'Chaos'}});disableBuilding(this,target,this.time+10,b);target.frozenVisualUntil=Math.min(target.disabledUntil||0,this.time+10);b.cooldown=12;}return;
      }
    }
    if(b.def.attackType){if(b.cooldown>0)return;const sight=this.view(b.owner);const target=this.liveUnits(1-b.team).filter(u=>distance(u,b)<(b.def.range||800)*RULES.scale&&sight.visible(u)).sort((a,c)=>distance(a,b)-distance(c,b))[0];if(target){const raw=rollDamage({min:b.def.min??20,max:b.def.max??40},()=>this.random())*(activeStructures(this,b.team,'Dynamo Station').some(v=>distance(v,b)<180)?1.25:1);const before=target.hp;this.hit(target,attackBonus(this,b,target,raw),b,b.def.attackType==='Spells',false,false);if(target.hp<before)onAbilityAttack(this,b,target,raw);b.cooldown=b.def.cooldown||1.5;this.effects.push(weaponEffect(b,target,b.def.attackType,true,this));}return;}
    if(b.def.name==='Lantern of the Mirage'&&b.cooldown<=0){const allies=this.liveUnits(b.team);const target=this.pick(allies.filter(u=>u.maxHP-u.hp>200))||this.pick(allies.filter(u=>u.hp<u.maxHP))||this.pick(allies.filter(u=>(u.mana||0)<u.def.mana));if(target){applyHealing(this,target,170,b);target.mana=Math.min(target.def.mana||0,(target.mana||0)+40);b.cooldown=5;}}
    if(b.def.name==='Well of Anguish'){
      if(b.cooldown<=0){b.charges=(b.charges||0)+1;b.cooldown=5;}
      if(!b.storeCharges&&b.charges>0){const target=this.liveUnits(1-b.team).filter(v=>this.view(b.owner).visible(v)).sort((a,c)=>a.hp-c.hp)[0];if(target){emitSpellTrail(this,b,target,'Touch of Anguish');emitAbilityImpact(this,target,'Touch of Anguish');this.hit(target,160,b,true);if(target.hp<=0)this.summon({...b,lane:target.lane},'ghost',target.x,target.y);b.charges--;}}
    }
    if(b.def.name==='Magma Vent'){
      if(b.cooldown<=0){const sight=this.view(b.owner);const target=this.pick(this.liveUnits(1-b.team).filter(u=>sight.visible(u)));if(target){b.burst={x:target.x,y:target.y,left:2.75,team:b.team};b.cooldown=12;}}
      if(b.burst?.left>0){const duration=Math.min(dt,b.burst.left);b.burst.left-=duration;for(const u of this.liveUnits(1-b.team).filter(u=>distance(u,b.burst)<110).slice(0,6))this.hit(u,100*duration,b,true);emitAbilityImpact(this,b.burst,'Magma Burst');}
    }
  }
}
