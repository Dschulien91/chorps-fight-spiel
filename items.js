import {classicWidth} from './map-size.js';
import {disableBuilding} from './extended-mechanics.js';
import {applyHealing,emitStatus,emitAbilityImpact,emitSpellTrail} from './combat-visuals.js';
export const SHOP_ITEMS=[
 {id:'bolt',name:'Bolt Rod',gold:150,wood:300,restock:240,kind:'passive',text:'Jede Sekunde ein Geschoss: 60 Zauberschaden gegen einen nahen Gegner.'},
 {id:'gouda',name:'Wedge of Gouda',gold:1750,stock:2,restock:210,kind:'instant',text:'+1 persönliches Legendär-Limit.'},
 {id:'twofold',name:'Twofold Might',gold:600,restock:120,unlock:300,kind:'instant',text:'+100 % Team-Schaden für 30 Sekunden.'},
 {id:'drums',name:"Boom’n’Rumble War Drums",gold:650,restock:3600,kind:'passive',text:'Dauerhaft +33 % Team-Angriffsschaden. Nicht stapelbar.'},
 {id:'horn',name:"Boom’n’Rumble Groove Horn",gold:600,restock:3600,kind:'passive',text:'Dauerhaft +15 % Team-Lauftempo und +30 % Angriffstempo. Nicht stapelbar.'},
 {id:'trebuchet',name:'Far-Reach Trebuchet',gold:500,stock:2,restock:90,unlock:300,kind:'instant',text:'Ein Belagerungsgerät marschiert von deiner Burg auf der Nord-Lane los. Fehlende Einheitenwerte: Testdaten.'},
 {id:'multibolt',name:'Multi Bolt Rod',gold:600,wood:1200,restock:300,kind:'passive',text:'Jede Sekunde vier Geschosse mit je 60 Zauberschaden gegen nahe Gegner.'},
 {id:'sphere',name:'Sphere of Thunder',gold:550,restock:150,kind:'active',text:'Kettenblitz auf ein sichtbares Feindziel: 1.000 Zauberschaden, 4 / 6 / 8 / 10 / 12 Ziele nach 0 / 5 / 10 / 15 / 20 Minuten. Gemeinsame Abklingzeit: 60 s. Testwert: kein Schadensabfall.'},
 {id:'fourfold',name:'Fourfold Might',gold:1400,restock:120,unlock:600,kind:'instant',text:'+300 % Team-Schaden für 30 Sekunden. Mit Twofold zusammen +400 %.'},
 {id:'glyph',name:'Glyph of Mending',gold:400,restock:180,kind:'passive',text:'Repariert verbündete Gebäude im Umkreis der Burg. Stapelbar. Testwerte: 12 HP/s, Radius 300.'},
 {id:'haste',name:'Parchment of Haste',gold:100,restock:145,kind:'consumable',text:'Zielgebiet: doppeltes Bewegungstempo für 15 s. Test-Radius: 500.'},
 {id:'granite',name:'Parchment of Granite',gold:150,stock:2,restock:165,kind:'consumable',text:'Zielgebiet: +400 HP, +200 Mana und +8 Rüstung für 30 s. Test-Radius: 500.'}
];
export const ITEM_DEFS=Object.fromEntries([...SHOP_ITEMS,
 {id:'fog',name:'Pocket Fog Engine',kind:'consumable',text:'Schaltet Türme im Zielgebiet für 12 s ab. Test-Radius: 300.'},
 {id:'spire',name:'Spireless Token',kind:'consumable',text:'Errichtet einen Tiny Lookout Tower: Pierce, 900 Reichweite, 45 DPS. Weitere Werte: Testdaten.'},
 {id:'seed',name:'Seed Pouch',kind:'blocked',text:'Futter für den gefiederten Begleiter. Der Platz wird nach Ablauf frei.'}
].map(i=>[i.id,i]));
const itemDist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function stockOf(g,p,key){const d=ITEM_DEFS[key],queue=p.shopRestock?.[key]||[];return (d.stock||1)-queue.filter(t=>t>g.time).length;}
export function itemReason(g,p,key){
 const d=SHOP_ITEMS.find(i=>i.id===key);if(!d)return 'Nicht im Shop erhältlich.';
 if(!p.worker&&['bolt','multibolt'].includes(key))return 'Inaktiv ohne Bauarbeiter';
 if(g.time<(d.unlock||0))return 'Ab Minute '+d.unlock/60;
 if(stockOf(g,p,key)<=0)return 'Nachschub in '+Math.ceil(Math.min(...p.shopRestock[key].filter(t=>t>g.time))-g.time)+' s';
 if(['drums','horn'].includes(key)&&g.players.some(a=>a.team===p.team&&a.inventory?.some(v=>v.key===key)))return 'Team-Aura bereits vorhanden.';
 if(d.kind!=='instant'&&p.inventory.length>=6)return 'Inventar voll (6 Plätze).';
 if(p.gold<d.gold)return 'Nicht genug Gold.';if(p.wood<(d.wood||0))return 'Nicht genug Holz.';
 if(key==='trebuchet'&&g.units.length>=g.unitLimit)return 'Einheitenlimit erreicht.';return '';
}
export function purchaseItem(g,key,owner=0){
 const p=g.players[owner];if(!p||g.winner!==null)return {error:'Kein laufendes Gefecht.'};
 const error=itemReason(g,p,key);if(error)return {error};const d=ITEM_DEFS[key];
 p.gold-=d.gold;p.wood-=d.wood||0;p.shopRestock??={};p.shopRestock[key]=(p.shopRestock[key]||[]).filter(t=>t>g.time);p.shopRestock[key].push(g.time+d.restock);
 if(d.kind!=='instant')p.inventory.push({id:g.nextId++,key});
 else if(key==='gouda')p.food++;
 else if(key==='trebuchet'){
  const def={race:p.race,name:'Far-Reach Trebuchet',hp:600,armor:2,armorType:'Heavy',min:140,max:180,attackType:'Siege',range:1100,targets:'ground',cooldown:3,speed:180,regen:0,mana:0,manaRegen:0,abilities:'Testdaten: angeheuerte Belagerungseinheit'};
  g.spawn({owner,team:p.team,def:{},lane:p.worker?.lane||'north',x:g.castles[p.team].x,y:g.castles[p.team].y},def);
 }else for(const a of g.players.filter(a=>a.team===p.team))a.buffs[key]=g.time+30;
 if(['twofold','fourfold','gouda','trebuchet','horn','drums'].includes(key))emitAbilityImpact(g,g.castles[p.team],key);
 updateItemAuras(g);return {ok:true};
}
export function updateItemAuras(g){for(const p of g.players)for(const key of ['drums','horn'])p.items[key]=g.players.some(a=>a.team===p.team&&a.inventory?.some(i=>i.key===key));}
export function useInventoryItem(g,owner,id,point){
 const p=g.players[owner],item=p?.inventory.find(i=>i.id===id);if(!item||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>(g.worldWidth??classicWidth)||point.y<0||point.y>2200)return {error:'Ungültiges Ziel.'};
 if(g.winner!==null)return {error:'Das Gefecht ist beendet.'};
 const d=ITEM_DEFS[item.key],source={...(p.worker||g.castles[p.team]),owner,team:p.team,effect:true};
 if(item.key==='sphere'){
  if((p.sphereReady||0)>g.time)return {error:'Kettenblitz lädt noch '+Math.ceil(p.sphereReady-g.time)+' s.'};
  const targets=g.liveUnits(1-p.team).filter(u=>g.view(owner).visible(u));let target=targets.filter(u=>itemDist(u,point)<60).sort((a,b)=>itemDist(a,point)-itemDist(b,point))[0];
  if(!target)return {error:'Wähle eine sichtbare feindliche Einheit.'};
  const hit=new Set(),count=4+2*Math.min(4,Math.floor(g.time/300));let from=source;
  for(let i=0;i<count&&target;i++){hit.add(target.id);emitSpellTrail(g,from,target,'sphere',0,i>0);emitAbilityImpact(g,target,'sphere');g.hit(target,1000,{...source,x:from.x,y:from.y,visualSpell:'sphere'},true);from=target;target=targets.filter(u=>u.hp>0&&!hit.has(u.id)&&itemDist(from,u)<=300).sort((a,b)=>itemDist(from,a)-itemDist(from,b))[0];}
  p.sphereReady=g.time+60;return {ok:true};
 }
 if(item.key==='granite'||item.key==='haste'){
  const targets=g.liveUnits(p.team).filter(u=>itemDist(u,point)<=500);if(!targets.length)return {error:'Keine verbündeten Einheiten im Zielgebiet.'};
  for(const u of targets)if(item.key==='granite'){applyHealing(g,u,400,source);u.mana=Math.min(u.def.mana||0,(u.mana||0)+200);u.graniteUntil=g.time+30;emitStatus(g,u,'Parchment of Granite',{armor:8},source);}else{u.hasteUntil=g.time+15;emitStatus(g,u,'Parchment of Haste',{moveSpeed:2},source);}
 }else if(item.key==='fog'){
  const targets=g.buildings.filter(b=>b.hp>0&&b.team!==p.team&&b.def.attackType&&b.def.range<=1000&&itemDist(b,point)<=300);for(const b of targets)disableBuilding(g,b,g.time+12,{owner:p.id,team:p.team});
  emitAbilityImpact(g,{...point,team:p.team},'fog');
 }else if(item.key==='spire'){const result=g.placeTinyTower(owner,item,point);if(!result.error)emitAbilityImpact(g,{...point,team:p.team},'spire');return result;}
 else return {error:d.kind==='passive'?'Dieser Gegenstand wirkt passiv.':'Dieser Platz ist noch belegt.'};
 p.inventory=p.inventory.filter(i=>i!==item);return {ok:true};
}
export function tickItems(g,dt){
 for(const p of g.players){p.inventory=p.inventory.filter(i=>i.key!=='seed'||i.until>g.time);
  const source={...(p.worker||g.castles[p.team]),owner:p.id,team:p.team,effect:true};
  const glyphs=p.inventory.filter(i=>i.key==='glyph').length;
  if(glyphs)for(const b of [...g.buildings,...g.castles].filter(b=>b.hp>0&&b.team===p.team&&itemDist(b,source)<300)){if(applyHealing(g,b,12*glyphs*dt,source)>0)emitStatus(g,b,'glyph',{},source);}
  if(p.worker&&(p.rodAt||0)<=g.time){const shots=p.inventory.reduce((n,i)=>n+(i.key==='bolt'?1:i.key==='multibolt'?4:0),0),targets=g.liveUnits(1-p.team).filter(u=>itemDist(u,p.worker)<300&&g.view(p.id).visible(u));
   if(shots&&targets.length){for(let i=0;i<shots;i++){const live=targets.filter(u=>u.hp>0);if(!live.length)break;const victim=g.pick(live);emitSpellTrail(g,source,victim,'bolt');g.hit(victim,60,{...source,visualSpell:'bolt'},true);}p.rodAt=g.time+1;}
  }
 }
}
