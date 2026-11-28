import {hasTideSprites,tidePose,paintTide} from './tide-art.js';
import {blightedSprites,blightedPose,paintBlighted} from './blighted-art.js';
import {bambooSprites,bambooPose,paintBamboo} from './bamboo-art.js';
import {clockworkPose,paintClockworkSprite} from './clockwork-art.js';
import {paintFrostUnit,frostHeading} from './frostmark-sprites.js';
import {unitPortrait} from './unit-art.js';
import {DATA} from './data.js';
import {abilityImage} from './ability-art.js';
import {SHOP_ITEMS,ITEM_DEFS,itemReason,stockOf} from './items.js';
import {PERKS} from './perk-data.js';
const commanderEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function unitSelectionColor(unit,player){
 if(unit.owner===player.id)return '#62ef87';
 return unit.team===player.team?'#ffe5a4':'#ff6168';
}
export function commanderPanel(g){
 const p=g.players[0],perk=PERKS.find(v=>v.name===p.perk);
 return `<div class="castle-market"><aside class="commander-tools"><h3>Inventar <small>${p.inventory.length} / 6</small></h3>${perk?`<details><summary>âœ¦ ${abilityImage({name:perk.name,text:perk.benefit})}${commanderEsc(perk.name)}</summary><p>${commanderEsc(perk.benefit)}</p><p>${commanderEsc(perk.penalty)}</p></details>`:''}${p.perk==='Full Throttle'?`<button data-perk-command="throttle">${p.throttle?'â–  Abschalten':'â–¶ Full Throttle'} Â· ${Math.round((p.throttlePenalty||0)*100)} % Einkommensabzug</button>`:''}${['Workshop Blessing','Sorcery Blessing'].includes(p.perk)?`<button data-perk-command="blessing">âœ¦ ${commanderEsc(p.perk)}: GebÃ¤ude markieren</button>`:''}${p.workshop||p.sorcery?`<small>Markiert: ${commanderEsc(g.buildings.find(b=>b.id===(p.workshop||p.sorcery)&&b.hp>0)?.def.name||'GebÃ¤ude nicht mehr vorhanden')}</small>`:''}<div class="inventory-grid">${p.inventory.map(i=>{const d=ITEM_DEFS[i.key],active=['active','consumable'].includes(d.kind),ready=i.key==='sphere'?Math.max(0,Math.ceil((p.sphereReady||0)-g.time)):i.key==='seed'?Math.ceil(i.until-g.time):0;return `<div class="inventory-slot"><strong title="${commanderEsc(d.text)}">${abilityImage({name:d.name,text:d.text})}${commanderEsc(d.name)}</strong>${active?`<button data-use-item="${i.id}" ${ready?'disabled':''}>${ready?ready+' s':'âŒ– Einsetzen'}</button>`:`<small>${ready?'Frei in '+ready+' s':'âœ“ Passiv aktiv'}</small>`}</div>`;}).join('')||'<small class="inventory-empty">Alle PlÃ¤tze frei</small>'}</div></aside><section class="shop-catalog" aria-label="Warenangebot">${SHOP_ITEMS.map(i=>{const reason=itemReason(g,p,i.id);return `<div class="shop-card"><h3>${abilityImage({name:i.name,text:i.text})}${commanderEsc(i.name)}</h3><p>${commanderEsc(i.text)}</p><small>${i.kind==='instant'?'Sofortwirkung':'BenÃ¶tigt einen Inventarplatz'} Â· Vorrat ${stockOf(g,p,i.id)} / ${i.stock||1}</small><button data-item="${i.id}" ${reason?'disabled':''}>â—† ${i.gold}${i.wood?' Â· â™  '+i.wood:''} Â· ${commanderEsc(reason||'Kaufen')}</button></div>`;}).join('')}</section></div>`;
}
export function workerInventory(g){
 const p=g.players[0];return '<div class="worker-inventory" aria-label="Arbeiterinventar">'+Array.from({length:6},(_,slot)=>{
  const i=p.inventory[slot];if(!i)return '<span class="worker-item empty">'+(slot+1)+' Â· Frei</span>';
  const d=ITEM_DEFS[i.key],active=['active','consumable'].includes(d.kind),ready=i.key==='sphere'?Math.max(0,Math.ceil((p.sphereReady||0)-g.time)):0;
  return '<button class="worker-item" '+(active?'data-use-item="'+i.id+'"':'disabled')+' '+(ready?'disabled':'')+' title="'+commanderEsc(d.text)+'">'+abilityImage({name:d.name,text:d.text})+'<span>'+commanderEsc(d.name)+'</span><small>'+(ready?ready+' s':active?'Ziel wÃ¤hlen':d.kind==='blocked'?'Belegt':'Passiv')+'</small></button>';
 }).join('')+'</div>';
}
const builderPortraits=new Map();
export function drawCommanderMarkers(c,g,project,scale=1,selected=null,sight=g.view(0),drawPortraits=false){
 for(const p of g.players.filter(v=>v.worker&&sight.visible(v.worker))){
  const pos=project(p.worker),r=Math.max(7,14*scale);c.save();c.translate(pos.x,pos.y);c.fillStyle=p.color;c.strokeStyle='#101e29';c.lineWidth=2;
  if(p.worker.workTarget){c.strokeStyle='#f5d78b';c.beginPath();c.arc(0,0,r+5+Math.sin(g.time*10)*2,0,Math.PI*2);c.stroke();c.strokeStyle='#101e29';}if(selected?.id===p.worker.id){c.strokeStyle=unitSelectionColor(p.worker,g.players[0]);c.beginPath();c.ellipse(0,r*.5,r*1.6,r*.7,0,0,Math.PI*2);c.stroke();c.strokeStyle='#101e29';}c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#10202a';c.font=`bold ${Math.max(10,r)}px sans-serif`;c.textAlign='center';c.fillText('âš’',0,r*.35);
  let animated=false;
  if(drawPortraits&&p.race==='Frostmark'){
    const w=p.worker,working=w.workTarget!=null,moving=g.time-(w.visualMoveAt??-Infinity)<.12;
    const heading=frostHeading((working?w.visualWorkYaw:w.visualMoveYaw)??(w.team?Math.PI:0));
    const frame=working?8+Math.floor(g.time*7)%4:moving?4+Math.floor((w.visualTravel||0)/20)%4:Math.floor(g.time*1.4)%2;
    animated=paintFrostUnit(c,w.def,0,0,r*.9,{heading,frame});
  }
  if(drawPortraits&&p.race==='Clockwork'){
    const w=p.worker,pose=clockworkPose(w,g.time);
    if(w.workTarget!=null){
      pose.heading=frostHeading(w.visualWorkYaw??w.visualMoveYaw??(w.team?Math.PI:0));
      pose.frame=7+Math.floor(g.time*6)%2;
      pose.lean=0;pose.compression=0;
    }
    animated=paintClockworkSprite(c,w.def,0,0,r*.96,pose,1);
  }
  if(drawPortraits&&bambooSprites(p.worker.def)){
    const worker=p.worker,pose=bambooPose(worker,g.time);
    if(worker.workTarget!=null){
      pose.heading=frostHeading(worker.visualWorkYaw??worker.visualMoveYaw??(worker.team?Math.PI:0));
      pose.frame=7+Math.floor(g.time*6)%2;
    }
    animated=paintBamboo(c,worker.def,0,0,r*.96,pose,1);
  }
  if(drawPortraits&&blightedSprites(p.worker.def)){
    const worker=p.worker,pose=blightedPose(worker,g.time);
    if(worker.workTarget!=null){
      pose.heading=frostHeading(worker.visualWorkYaw??worker.visualMoveYaw??(worker.team?Math.PI:0));
      pose.frame=7+Math.floor(g.time*6)%2;
    }
    animated=paintBlighted(c,worker.def,0,0,r*.96,pose,1);
  }
  if(drawPortraits&&hasTideSprites(p.worker.def)){
    const worker=p.worker,pose=tidePose(worker,g.time);
    if(worker.workTarget!=null){
      pose.heading=frostHeading(worker.visualWorkYaw??worker.visualMoveYaw??(worker.team?Math.PI:0));
      pose.frame=7+Math.floor(g.time*6)%2;
    }
    animated=paintTide(c,worker.def,0,0,r*.96,pose,1);
  }
  if(drawPortraits&&!animated){
    let image=builderPortraits.get(p.race);
    if(!image){image=new Image();image.src=unitPortrait(p.worker.def,DATA.buildings,true);builderPortraits.set(p.race,image);}
    if(image.complete&&image.naturalWidth)c.drawImage(image,-1.2*r,-2.4*r,2.4*r,2.7*r);
  }
  if(p.perk==='Winged Companion'){const a=g.time*2;c.fillStyle=p.color;c.beginPath();c.moveTo(Math.cos(a)*r*2-8,Math.sin(a)*r-16);c.lineTo(Math.cos(a)*r*2,Math.sin(a)*r-10);c.lineTo(Math.cos(a)*r*2+8,Math.sin(a)*r-16);c.stroke();}c.restore();
 }
}
