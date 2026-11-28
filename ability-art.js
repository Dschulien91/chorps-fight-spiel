import {tideAbilityIcon} from './tide-art.js';
import {blightedAbilityIcons} from './blighted-icons.js';
import { DATA } from './data.js';
const abilityNames=[...new Set(DATA.abilities.map(a=>a.name))].sort();
const abilityIconCache=new Map();
const abilityEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const abilityMotifs={
 heal:'M18 30H27V20H37V30H46V40H37V50H27V40H18Z',
 shield:'M15 19L32 12 49 19 46 39 32 53 18 39ZM23 24L32 20 41 24 39 35 32 43 25 35Z',
 fire:'M32 10Q43 25 37 30L47 24Q56 48 33 53Q10 52 17 31L27 20 26 38Q37 31 32 10Z',
 frost:'M32 10V54M13 21L51 43M13 43L51 21M25 14L32 21 39 14M25 50L32 43 39 50M14 29L23 27 23 18M41 46L41 37 50 35M14 35L23 37 23 46M41 18L41 27 50 29',
 lightning:'M34 9L16 35H30L23 55 50 26H35L43 9Z',
 poison:'M24 10H40V18H36V28L49 46Q51 53 44 54H20Q13 53 15 46L28 28V18H24ZM21 40H43M25 45V48M36 45V49',
 arrows:'M15 51L47 16M35 17L49 13 47 28M14 39L25 50M12 46L19 53M18 18L34 35M16 12L15 24 27 22',
 sword:'M17 51L24 42 19 37 23 33 29 38 45 12 52 10 52 18 35 44 41 49 37 53 31 48 23 56Z',
 skull:'M17 34V24Q32 5 47 24V34L41 40V51H23V40ZM23 27H28V33H23ZM36 27H41V33H36ZM28 43V51M35 43V51',
 summon:'M13 42L32 12 51 42ZM13 42H51L32 53ZM32 12V53M20 27L44 27M20 46L44 46',
 wings:'M30 49L13 36 9 14 26 26 32 40 38 26 55 14 51 36 34 49M15 25L27 35M49 25L37 35',
 eye:'M9 33Q32 9 55 33Q32 55 9 33ZM23 33A9 12 0 1 0 41 33A9 12 0 1 0 23 33M32 24V42',
 root:'M32 12V37L16 53M32 37L48 53M18 14Q11 30 32 30Q54 30 46 14M32 22L20 15M32 23L44 16M25 44L23 54M39 44L42 55',
 wave:'M9 24Q20 11 31 24Q42 37 55 22M9 36Q20 23 31 36Q42 49 55 34M13 48Q24 35 35 48Q44 56 52 46',
 blast:'M32 9L37 23 51 16 44 30 57 36 42 40 46 54 32 46 18 54 22 40 8 36 20 30 13 16 27 23Z',
 gear:'M25 11H39L41 21 51 25V39L41 42 39 53H25L22 42 12 39V25L22 21ZM24 32A8 8 0 1 0 40 32A8 8 0 1 0 24 32',
 speed:'M13 19H29M9 29H23M13 40H25M36 11L28 32H40L31 54 53 28H41L47 11Z',
 aura:'M32 13A19 19 0 1 0 32 51A19 19 0 1 0 32 13M32 22L42 32 32 42 22 32ZM32 6V10M32 54V58M6 32H10M54 32H58'
};
 const rules=[['heal',/heal|restor|mend|renew|grace|pilgrimage/i],['frost',/\bice\b|\bicy\b|rime|snow|frost|chill|winter/i],['poison',/poison|venom|toxic|plague|rot|putref/i],['lightning',/thunder|lightning|static|charged|power burst/i],['fire',/fire|flame|inferno|cremate|magma/i],['shield',/armor|barrier|shield|ward|bulwark|reduce.*damage|resistan/i],['skull',/death|corpse|skeleton|skull|spirit theft/i],['summon',/summon|spawns|brood|divide|illusion|mirage/i],['wings',/air unit|flying|skies|gale|wind/i],['eye',/sight|invis|cloak|hex|curse|miss|control|enthrall/i],['root',/root|net|snare|cage|thorns/i],['wave',/wave|tide|water|vapor/i],['blast',/explod|explos|splash|bomb|shell|blast/i],['gear',/repair|mechanical|machine|motor|utility|production/i],['speed',/speed|frenzy|hurry|stride|tempo/i],['arrows',/pierce|arrow|quarrel|shot|round|lance/i],['sword',/attack|sword|blow|strike|claw|talon/i]];
const effectOverrides={
 'Quake Stomp':'blast','Provoke':'wave','Chambered Round':'blast','Grit Cloud':'gear','Brainjumbler Bomb':'blast',
 'Pixie Flame':'fire','Rime Salvo':'frost','Bramblebind':'root','Stampede':'blast','Cleanse':'wave','Hex Swap':'eye',
 'Benediction':'heal','Icy Ward':'frost','Seer Blessing':'shield','Molten Pitch':'fire','Temple of Tempest':'lightning',
 'Primordial Downpour':'wave','Starstone Barrage':'blast','Starrain Obelisk':'aura','Wyvern Crag':'poison',
 'Elder of Storms':'wings','Toxic Spit':'poison','Silk Net':'root',"Hag's Circle":'summon',
 'Evasion':'speed','Critical Strike':'sword','Power Burst':'lightning','Mending Wave':'heal','Beguilement':'eye','Chilling Howl':'frost'
};
const themeRows=new Map(DATA.abilities.map(row=>[row.name,row]));
const themeCache=new Map();
export function abilityTheme(a){
 const name=(typeof a==='string'?a:a.name).replace(/(?:-\d+)+$/,'');
 if(themeCache.has(name))return themeCache.get(name);
 const row=typeof a==='string'?themeRows.get(name):a;const text=name+' '+(row?.text||'');
 const kind=effectOverrides[name]||rules.find(([,re])=>re.test(name))?.[0]||rules.find(([,re])=>re.test(text))?.[0]||'aura';
 themeCache.set(name,kind);return kind;
}
export function abilityIcon(a){
 const tideIcon=tideAbilityIcon(a);if(tideIcon)return tideIcon;
 const name=typeof a==='string'?a:a.name;if(a.race==='Blighted' && Object.hasOwn(blightedAbilityIcons,name))return blightedAbilityIcons[name];
 if(abilityIconCache.has(name))return abilityIconCache.get(name);
 const kind=abilityTheme(a);
 let hash=0;for(const c of name)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
 const index=abilityNames.indexOf(name)>=0?abilityNames.indexOf(name):hash%512;
 const hue=({heal:135,frost:190,poison:85,lightning:265,fire:25,shield:205,skull:165,summon:280,wings:175,eye:310,root:70,wave:185,blast:15,gear:40,speed:55,arrows:35,sword:45,aura:240}[kind]+(index%5)*8)%360;
 const color=`hsl(${hue} 78% 72%)`,back=`hsl(${hue} 35% 17%)`;
 const frame=index%3===0?'<path d="M32 2L61 17V47L32 62 3 47V17Z"/>':index%3===1?'<rect x="3" y="3" width="58" height="58" rx="12"/>':'<circle cx="32" cy="32" r="29"/>';
 const sigils=Array.from({length:9},(_,i)=>index&(1<<i)?`<path d="M${8+i*6} 57l3-4 3 4-3 3Z"/>`:'').join('');
 const ornament=['M7 9H17V14','M47 9H57V19','M7 42V50H16','M48 48H57V39'][Math.floor(index/3)%4];
 const special={
 'The Finest Workmanship':'M32 10L49 19V39L32 54 15 39V19ZM22 37L30 44 43 25M23 15V24M40 15V24',
 'Hammered':'M12 26Q12 14 33 14T54 26L50 43Q33 54 16 43ZM18 21V46M47 21V46M12 32H53M31 26V42',
 'Merry':'M14 45H49M22 45L23 35 18 23 29 27 34 16 39 28 51 25 43 37 42 45M21 14L24 10M44 13L47 8',
 'Sloshed':'M18 22L45 30 34 51 17 46ZM44 30L52 33 49 43 39 44M12 13Q22 9 28 16T43 19',
 'Hold my ale, watch this.':'M12 36H30L27 53H16ZM38 16L53 27 46 37 31 26ZM35 31L23 48M45 10L48 5M54 17L60 19',
 'Reeling Impact':'M11 34Q11 21 27 22Q38 24 35 34Q32 42 25 38M41 17L45 9 47 17 55 18 49 23 50 31 44 27 37 30 39 23 34 18Z',
 'Overload':'M32 11L40 25 54 29 45 42 46 54 32 50 18 54 19 42 10 29 24 25ZM36 19L26 34H35L29 46 43 29H34Z',
 'Custom Shell':'M11 47L17 32 39 13Q47 8 54 12Q55 20 49 26L27 47 11 53ZM17 32L27 43M31 22L43 34M10 24L17 18',
 'Morning After':'M10 47H54M17 43A15 15 0 0 1 47 43M32 16V21M13 25L18 29M46 28L51 24M29 33L34 37 30 42',
 'Celestial Bombard':'M12 45L29 28 25 18 36 21 44 12 45 24 55 30 44 34 43 46 34 39 16 54ZM11 26L20 17M48 48L57 40',
 'Resonant Clone':'M13 48V33L19 28Q13 25 13 18A8 8 0 0 1 29 18Q29 25 23 28L29 34V48ZM36 48V33L43 28Q36 24 37 17A7 7 0 0 1 51 17Q52 24 46 28L52 33V48Z',
 'Tipsy Disc':'M32 10C48 10 55 23 55 34S45 54 32 54 9 44 9 34 16 10 32 10ZM33 21L43 32 32 42 21 32Z',
 'Mending Mist':'M11 40Q16 31 26 37Q35 42 45 32Q52 27 58 33M10 48Q20 43 27 47Q38 52 53 43M28 13V31M19 22H37',
 'Resonant Stride':'M11 46L22 39 27 24 38 27 35 38 54 42V49H28L21 46ZM6 34H15M8 52H17M45 14L49 8 53 14 49 20Z',
 'Storm Fist':'M12 48L13 32 19 28 21 20 27 22 32 16 37 20 43 17 48 23 51 35 44 49ZM29 9L34 14M46 9L43 15',
 'Wilting Touch':'M32 54V28Q18 13 10 19Q14 34 31 35M32 31Q41 16 53 18Q48 31 34 37M27 48L37 48',
 'Free Ale':'M15 20H44L39 48H21ZM44 24H51Q58 25 54 34L43 40M16 19Q21 13 29 19Q35 13 43 19',
 'Fire Jet':'M9 29L28 33 28 40 9 43ZM28 33L43 16 42 29 55 23 51 41 35 47 28 40',
 'Brainjumbler Bomb':'M23 23L37 19 47 29 45 44 35 53 18 48 13 35ZM31 21L37 10 47 10M45 7L50 15M15 35L26 38 32 33 43 34',
 'Whirling Blades':'M32 14L43 16 45 22 52 27 49 35 51 44 41 49 33 47 25 52 18 45 12 40 15 30 13 23 23 17ZM25 32A7 7 0 1 0 39 32 7 7 0 1 0 25 32Z',
 'Mighty Fists':'M13 27L18 17 25 19 30 12 37 16 45 17 51 25 48 39 42 52H23L17 43ZM16 36L23 31H33L35 40 28 44',
 'Open Skies Directive':'M10 46L20 34 29 45M35 45L44 34 54 46M22 29L32 13 42 29M32 13V39',
 'Salvo':'M11 45L30 23 39 17 34 29 17 51ZM30 47L49 25 55 21 51 32 36 51M16 19L24 11',
 'Blast Field':'M10 40L18 31 28 27 38 28 51 33 54 42 44 48H20ZM24 28L27 20H37L40 29M29 19V12M45 22L51 16',
 'Last Hurrah':'M16 40L22 27 29 31 36 14 44 30 53 36 45 47H22M13 19L21 24M48 18L54 13',
 'Visions of Glory':'M8 42L19 35 30 36 32 45 21 52H12ZM31 36L40 17 46 28 54 27 52 43 43 50 33 45',
 'Power Burst':'M34 9L19 34H30L23 53 46 29H34L43 10ZM13 17L20 22M44 42L53 47',
 'Flickering Lights':'M19 51V39L27 29 23 16 34 11 41 20 35 30 44 42V51M11 50H53M20 44H44',
 'Power Spike':'M11 48H53V54H11ZM23 47V24H41V47M37 9L24 29H35L30 44 44 23H34Z',
 'Azure Power Barrier':'M17 18L32 10 47 18V39L32 52 17 39ZM32 21V41M24 26L40 36M24 36L40 26',
 'Crimson Power Barrier':'M13 18L32 10 51 18 47 40 32 53 17 40ZM25 22H39V29H46V38H39V45H25V38H18V29H25Z',
 'Motor Meltdown':'M14 42L18 23 25 17 39 17 47 23 50 42 40 50H25ZM21 27L31 34 26 43 42 28',
 'Unsalaried Apprentices':'M13 45L34 25 31 16 40 10 43 20 51 19 48 30 37 34 22 53ZM11 19H23M17 13V25',
 'Titanic Sword':'M13 50L23 37 43 12 54 9 50 22 30 44 20 45M15 35L30 49',
 'Sweeping Cut':'M9 41Q31 17 56 25Q40 27 23 48M13 50Q30 47 43 35',
 'Spine Spray':'M9 47L36 15 26 36 9 47M21 51L51 25 39 44 21 51M36 53L57 40 52 49Z',
 'Spikes Aura':'M9 49L14 25 23 39 32 13 40 39 51 25 55 49Z',
 'Gift of Havoc':'M32 9L54 22V42L32 55 10 42V22ZM10 22L32 35 54 22M32 35V55M29 21H35',
 'Annul':'M13 15L50 51M50 15L13 51M32 10A22 22 0 1 0 32 54 22 22 0 1 0 32 10',
 'Inferno Fist':'M17 50L15 29 21 21 26 25 31 16 37 20 43 16 50 23 49 43 40 51Z',
 'Scorch Aura':'M8 47H56M14 43L16 30 21 35 24 22 28 43M31 43L39 16 42 33 49 26 52 43',
 'Magma Burst':'M9 49L23 33 27 42 37 41 41 32 55 49ZM30 33L29 16 35 25 44 12 39 32',
 'Explosive Breath':'M9 44L15 26 28 19 26 30 39 26 32 36 51 31 55 40 30 43 19 49Z',
 'Laugh and Sob':'M8 16Q17 23 26 16L25 35Q16 47 9 35ZM34 23Q45 30 55 23L53 43Q45 53 36 43M12 31Q17 37 22 31M40 42Q45 35 49 42',
 'Clobber':'M14 52L40 27M32 22L39 11 55 21 48 32ZM28 44L38 48 45 45 52 50',
 'Thunderous Bellow':'M10 30L22 20V44L10 35ZM29 23Q39 32 29 41M37 17Q53 32 37 47M46 12Q65 32 46 52',
 'Mending Wave':'M12 21H20V13H28V21H36V29H28V37H20V29H12ZM11 43Q23 32 34 43Q45 54 55 39M14 53Q25 44 36 52',
 'Renewal':'M24 26H29V20H35V26H41V32H35V39H29V32H24ZM13 31A19 19 0 1 1 23 49M13 31V17M13 31L25 26',
 'Divine Grace':'M25 25H30V17H36V25H41V32H36V47H30V32H25ZM23 28L9 16 13 39 25 45M43 28L57 16 53 39 41 45M24 9H40',
 'Swiftfooted':'M24 12L37 16 30 33 41 43 52 45V53H32L16 39ZM9 18H18M6 29H15M6 48H18',
 'Unsalaried Apprentices':'M18 13L15 23 21 31 29 28 47 49 53 43 32 25 34 16 26 10 26 20 21 22ZM12 49L23 38',
 'Thunder Strike':'M34 9L16 35H30L23 55 50 26H35L43 9ZM11 12L16 18M48 48L54 53',
 'Thunder Wave':'M27 10L18 30H29L23 42 42 22H32L39 10ZM9 48Q19 38 30 48Q43 59 56 43'
 };
 const motif=special[name]||abilityMotifs[kind];
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>${abilityEsc(name)}</title><g fill="${back}" stroke="${color}" stroke-width="2">${frame}</g><g fill="none" stroke="${color}" stroke-width="${2+index%2}" stroke-linecap="round" stroke-linejoin="round"><path d="${motif}" transform="translate(${index%3-1} ${Math.floor(index/3)%3-1})"/><path d="${ornament}"/></g><g fill="${color}">${sigils}</g></svg>`;
 const result='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);abilityIconCache.set(name,result);return result;
}
export const abilityImage=a=>`<img class="ability-icon" src="${abilityIcon(a)}" alt="${abilityEsc(typeof a==='string'?a:a.name)}" width="38" height="38">`;
export function abilityList(def){const rows=DATA.abilities.filter(a=>a.race===def.race&&a.owner===def.name);return rows.length?rows.map(a=>`<details class="ability-entry"><summary>${abilityImage(a)}${abilityEsc(a.name)}</summary><p>${abilityEsc(a.text)}</p><p>${a.cooldown>0?'Abklingzeit: '+a.cooldown+' s Â· ':''}Mana: ${a.mana||0}</p></details>`).join(''):`<p>${abilityEsc(def.abilities||'Keine besonderen FÃ¤higkeiten.')}</p>`;}
