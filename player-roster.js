import { tax } from './engine.js';
import { DATA } from './data.js';
import { unitPortrait } from './unit-art.js';
const rosterEscape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const strikesRemaining=p=>p.strike>0?1:0;
export const teamStrikes=(players,team)=>players.filter(p=>p.team===team).reduce((sum,p)=>sum+strikesRemaining(p),0);
export function playerRoster(players,observerTeam=0){return players.filter(p=>p.team===observerTeam).map(p=>{const representative=DATA.units.find(u=>u.race===p.race);return `<div class="roster-player ${p.team?'roster-east':'roster-west'}" title="${rosterEscape(p.race)} · ${p.team?'Ost':'West'}"><img src="${unitPortrait(representative,DATA.buildings)}" alt="${rosterEscape(p.race)}" width="30" height="30"><span><b>${rosterEscape(p.name)}</b><small title="Verbleibender Rettungsschlag">Strike <strong>${strikesRemaining(p)}</strong></small>${p.team===observerTeam?`<small class="roster-metrics"><span title="Abschüsse">K <strong>${Math.floor(p.kills||0)}</strong></span><span title="Netto-Einkommen pro 10 Sekunden">+${(tax(p.income||0)*(1-(p.throttlePenalty||0))).toFixed(1).replace('.',',')} /10s</span></small>`:''}</span></div>`;}).join('');}
