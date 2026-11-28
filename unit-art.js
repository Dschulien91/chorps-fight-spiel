import {tideRadius} from './tide-art.js';
import {blightedRadius} from './blighted-art.js';
import {bambooBodyRadius} from './bamboo-art.js';
import { factionArtwork } from './faction-art.js';
import { drawFieldKit } from './field-kits.js';
import { DATA } from './data.js';
// Original vector portraits: explicit creature silhouettes, faction materials,
// armour and investment tier. Cached data URLs also work in the offline edition.
const artPalettes = {
  Havoc:['#471e29','#df674b','#8e3437','#ffcb77'],Blighted:['#26322d','#95b665','#596f48','#d3ef80'],
  Dunefolk:['#483526','#daa65b','#9c7044','#ffe1a0'],Primordial:['#253747','#77bfc9','#437e98','#cefbff'],
  Sunborn:['#46342d','#edbd6d','#b26c54','#fff2b2'],Realmguard:['#253a50','#a5becb','#516e91','#e8cf87'],
  Clockwork:['#3a3430','#c6a87b','#746a5b','#86f4e2'],Tidecallers:['#183d46','#6fc2b0','#3f8088','#b1ffdc'],
  Wildwood:['#243e30','#a4b878','#6a8550','#dcf7ac'],Gloamkin:['#322a48','#b39bce','#73629b','#e8c9ff'],
  Frostmark:['#354b60','#edf3f2','#98bacd','#d9faff'],Warclan:['#3d3429','#b9b36e','#718447','#ffd08a'],
  'Bamboo Dominion':['#283e39','#d8ceb2','#668f79','#d0f0b5'],Gravebound:['#2d303f','#bfccbe','#667383','#9bffe0']
};
// One art direction for every spreadsheet unit; upgrades retain visual ancestry.
const artForms = [
 'demon','demon','demon','golem','spined','dragon','goat','sorceress','twins',
 'golem','tree','tree','hound','demon','machine','dragon','dragon','wraith','wraith','machine',
 'hyena','hyena','harpy','harpy','harpy','crawler','ogre','ogre','boar','boar','lizard','crawler',
 'stone','flame','thunder','water','wind','stone','flame','thunder','water','wind','water','wind','elementlord',
 'archer','ballista','knight','mage','birdrider','knight','archer','mage','mage',
 'knight','knight','knight','birdrider','gunner','knight','gunner','gunner','knight','gunner','mage',
 'robot','tank','masked','masked','gremlin','gremlin','saw','robot','copter','tank','robot','tank','gremlin','tank','tank','copter',
 'hydra','turtle','fish','fish','fish','fish','fish','sorceress','toad','eel','eel',
 'bear','tree','bear','spider','spider','dryad','dragon','bear','bear','spider','dryad','golem','mage',
 'angel','rogue','wraith','wraith','dryad','dragon','ballista','rogue','archer','rogue','dryad',
 'yeti','ogre','dragon','wolf','ogre','sorceress','troll','troll','mammoth','bear','yeti',
 'orc','mage','ogre','rider','troll','orc','rogue','rhino','rider','mage','rider','troll','troll','orc','dragonrider',
 'panda','ship','panda','panda','panda','panda','golem','panda','panda',
 'wraith','hulk','bonedragon','skeleton','necromancer','necromancer','ghoul','ghoul','vampire','vampire','ghoul'
];
const artCache = new Map();
const artXML = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const artURL = svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
export function unitInvestment(u,buildings){
 let cost=0,current=buildings.find(b=>b.race===u.race&&b.unitName===u.name),seen=new Set();
 while(current&&!seen.has(current.id)){seen.add(current.id);cost+=current.gold+current.wood*2;current=buildings.find(b=>b.race===u.race&&b.name===current.fromName);}
 return cost;
}
// World-space display radii, calibrated against the occupied part of each
// standing sprite. Humanoids keep their stature across equipment upgrades.
const unitRadii = {
  "Goatfiend":24, "Temptress":24, "Havoc Brute":34, "Havoc Paragon":36,
  "Gore Fiend":31, "Spine Fiend":34, "Brimstone Colossus":41, "Cinder Wyrm":31, "The Pair":32,
  "Bowman":20, "Master Bowman":21, "Swordsage":22, "Elder Swordsage":23,
  "Sanguine Reaver":22, "Spellweaver":21, "Magus":22, "Bolt Thrower":23, "Sunhawk Rider":28,
  "Rime Wolf":20, "Snow Grizzly":24, "Rimegiant":30, "Furious Rimegiant":33,
  "Cobalt Drake":28, "Snow Empress":21, "Snow Troll Dusk Priest":23, "Snow Troll Hexdoctor":26,
  "Yeti":27, "Elder Yeti":31, "Tuskataur":35,
  "Blighted Sapling":18, "Blighted Obliterator":32, "Brimstone Juggernaut":31,
  "Dunecrawler":19, "Monstrous Dunecrawler":30, "Brute King":30,
  "Lesser Primal Of Tide":19, "Lesser Primal Of Gale":19,
  "Greater Primal Of Stone":29, "Greater Primal Of Flame":27, "Greater Primal Of Thunder":27,
  "Greater Primal Of Tide":27, "Greater Primal Of Gale":27, "Griffin Rider":26,
  "Scout Tank":23, "Titan Walker":34, "Storm Tank":29, "Ironclad Tank":29,
  "Whirlwing":23, "Adamantine Automaton":30, "Iron Automaton":27, "Rotorcraft":26,
  "Pyrotrooper":18, "Pyrotrooper Sergeant":19, "Gremlin Missileer":18, "Gremlin Sawrig":22,
  "Minelayer":24, "Missile Tank":28, "Wyrmshell Tortoise":30,
  "Winged Eel":19, "Warden of the Thicket":26, "Elder Grovewarden":31,
  "Elder Grizzly":27, "Weaver Queen":27, "Giant Weaver":27, "Hill Titan":33,
  "Pixie Wyrmling":17, "Incarnation of Retribution":25, "Wyvern Lancer":28,
  "Thunderhoof":27, "Jadestone Elder":30, "Stitched Hulk":27,
  "Lesser Bloodsucker":17, "Lesser Hydra":21, "Forest Wisp":14, "Forest Spider":16,
  "Lobster":17, "Treant":25, "Far-Reach Trebuchet":25,
};
const formedUnitRadius = {
  gremlin:17, hyena:19, hound:19, ghoul:19, skeleton:19, spider:19, wraith:20,
  archer:20, mage:20, necromancer:20, gunner:20, dryad:20, sorceress:20, rogue:20,
  masked:20, fish:21, vampire:21, knight:21, harpy:21, panda:21, toad:21,
  boar:22, goat:22, lizard:22, robot:22, eel:22, orc:23, demon:23, angel:23,
  troll:24, birdrider:24, rider:25, saw:24, bear:24, copter:24, tank:25,
  flame:24, thunder:24, stone:25, water:24, wind:24, golem:27, tree:27,
  machine:25, ballista:25, turtle:27, spined:25, hulk:26, ogre:28, hydra:31,
  dragon:27, bonedragon:29, dragonrider:28, rhino:28, mammoth:31, ship:32,
  elementlord:31,
};
export function unitVisualRadius(u){
 const marineRadius=tideRadius(u);if(marineRadius!==undefined)return marineRadius;
 if(u?.race==='Blighted'&&blightedRadius(u)!==undefined)return blightedRadius(u);
 const bambooRadius=bambooBodyRadius(u);if(bambooRadius!==undefined)return bambooRadius;
  const form=DATA.units[u.id]?.name===u.name?artForms[u.id]:undefined;
  return Object.hasOwn(unitRadii,u.name)?unitRadii[u.name]:formedUnitRadius[form]??21;
}
export function unitPortrait(u, buildings, battlefield=false){
  const painted=factionArtwork(u);if(painted)return painted;
  const key=u.race+'|'+u.id+'|'+u.name+'|'+battlefield;
  if(artCache.has(key))return artCache.get(key);
  const cost=unitInvestment(u,buildings);
  const tier=u.legendary?4:Math.min(3,Math.floor(cost/220));
  const summonForms={'Ghost of Sorrow':'wraith','Cage Tentacle':'tentacle','Raised Skeleton I':'skeleton','Raised Skeleton II':'skeleton','Raised Skeleton III':'skeleton','Circle Harpy':'harpy','Treant':'tree','Lobster':'lobster','Forest Wisp':'wisp','Forest Spider':'spider','Lesser Bloodsucker':'vampire','Hydra':'hydra','Lesser Hydra':'hydra','Far-Reach Trebuchet':'trebuchet'};
  const builders={Havoc:'demon',Blighted:'hulk',Dunefolk:'masked',Primordial:'stone',Sunborn:'angel',Realmguard:'knight',Clockwork:'gremlin',Tidecallers:'fish',Wildwood:'dryad',Gloamkin:'rogue',Frostmark:'yeti',Warclan:'orc','Bamboo Dominion':'panda',Gravebound:'skeleton'};
  const builder=u.name===u.race+' Builder';
  const form=artForms[u.id]||summonForms[u.name]||(builder?builders[u.race]:null)||'knight';
  let [bg,skin,metal,glow]=artPalettes[u.race]||artPalettes.Gravebound;
  if(/flame|Ember|Cinder|Fire|Brimstone/i.test(u.name)){skin='#db824b';glow='#ffdb7b';}
  if(form==='stone'){skin='#b0aaa0';metal='#676c71';}
  if(form==='thunder'){skin='#b2a0ed';glow='#f0dbff';}
  if(form==='water'){skin='#68c7d3';glow='#b8fff2';}
  const heavy=['Heavy','Fortified','Divine','Hero'].includes(u.armorType),v=Number.isFinite(u.id)?u.id%7:0;
  const path=(d,fill,stroke='#101a22',w=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const ellipse=(cx,cy,rx,ry,fill)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
  const eyes=(y=78)=>path(`M64 ${y}l12 3-10 3m29-6-12 3 10 3`,glow,glow,1.5);
  const head=()=>path(`M55 56Q80 ${30+v} 105 56L101 91 88 105 70 104 57 88Z`,skin)+path('M80 61L76 87 84 87',metal,'none')+eyes()+path('M70 94h19','none',metal);
  const shoulders=()=>path(`M14 160L24 123 58 105 80 115 102 105 136 123 146 160Z`,heavy?metal:bg)+path('M60 112L80 126 101 112 111 160H50Z',metal)+path('M80 126v34','none',glow,1);
  const horns=()=>path(`M60 59Q${28-v} 42 35 17L64 44M98 59Q${132+v} 42 126 17L95 44`,metal);
  const ears=()=>path('M58 63L31 45 45 80 59 86M102 63L131 45 117 80 101 86',skin);
  const crown=()=>path(`M57 54L52 33 67 43 80 ${20-tier*2} 93 43 108 33 103 54Z`,tier>2?'#e0b56d':metal)+ellipse(80,43,4,6,glow);
  const beard=()=>path('M59 89L63 124 75 116 81 136 91 116 100 123 102 88 89 101 72 102Z',skin);
  const staff=()=>path('M128 159L121 47','none',metal,6)+path('M121 21L132 39 122 57 111 40Z',glow);
  const sword=()=>path('M124 153L117 117 99 123 98 115 115 109 97 40 101 21 114 35 128 105 141 102 144 110 131 116 138 150Z','#c8d9d8')+path('M102 33L122 107','none','#edf5e4',2);
  const catalog=DATA.units[u.id]?.name===u.name;
  let figure='';
  if(['tank','machine','ballista','copter','ship','saw'].includes(form)){
    figure=path('M18 109L40 85 120 85 144 109 134 147 26 147Z',metal)+path('M28 120H132V144H28Z',bg);
    for(let i=0;i<5;i++)figure+=ellipse(38+i*21,133,10,10,'#19232a')+ellipse(38+i*21,133,4,4,skin);
    figure+=path('M48 91L51 60 103 60 113 96Z',skin)+path('M81 65L137 46 144 60 86 81Z',metal);
    if(form==='ballista')figure+=path('M21 56Q80 13 142 56M25 56H138M80 24V112','none',skin,7)+path('M72 39L80 20 89 39Z',glow);
    if(form==='copter')figure=ellipse(80,90,43,31,metal)+ellipse(99,81,17,17,glow)+path('M40 91L8 61 4 92 42 110Z',skin)+path('M80 61V24M8 28L151 21','none',skin,6)+path('M54 116L45 136H119L109 116','none',metal,5);
    if(form==='ship')figure=path('M15 113L147 102 126 143 40 151Z',metal)+path('M78 22V122','none',skin,5)+path('M84 28Q123 51 124 94L84 98ZM71 39L27 93 70 92Z',skin)+path('M88 43L108 78 88 82Z',glow);
    if(form==='saw')figure+=path(Array.from({length:32},(_,i)=>{const a=i*Math.PI/16,r=i%2?25:35;return `${i?'L':'M'}${47+Math.cos(a)*r} ${79+Math.sin(a)*r}`;}).join('')+'Z',skin)+ellipse(47,79,11,11,bg);
    if(tier>1)figure+=ellipse(63,71,7,7,glow);
  }else if(['dragon','bonedragon','lizard','hydra','eel','dragonrider'].includes(form)){
    figure=path('M56 117L8 99 16 33 45 63 61 101M99 113L151 86 146 28 111 65Z',metal)+path('M37 160Q121 135 98 101L70 72 93 39 122 48 140 75 116 87 91 76 106 110Q129 143 98 160Z',skin)+path('M98 46L88 18 111 38M116 48L127 24 126 60Z',metal)+ellipse(115,60,5,3,glow)+path('M119 77L138 75','none',bg,3);
    if(form==='hydra')figure+=path('M61 143L49 99 22 85 21 64 44 56 62 71 56 91 78 123M94 143L117 111 136 108 151 87 137 69 117 76 119 95 91 111Z',skin)+ellipse(35,72,4,3,glow)+ellipse(138,84,4,3,glow);
    if(form==='eel')figure+=path('M72 100L24 90 39 115 79 130M94 97L144 91 125 123 101 135Z',glow);
    if(form==='bonedragon')figure+=path('M76 96l23-8m-18 23l25-10m-24 23l27-10m-24 23l23-10','none','#e1e4cc',5);
    if(form==='dragonrider')figure+=ellipse(66,86,12,16,metal)+ellipse(65,66,10,11,skin)+path('M45 100L111 37','none',glow,3);
  }else if(['spider','crawler','turtle','toad','boar'].includes(form)){
    for(const side of [-1,1])for(let i=0;i<4;i++)figure+=path(`M${80+side*22} ${78+i*13}L${80+side*(57-i*4)} ${45+i*22}L${80+side*72} ${75+i*22}`,'none',metal,7);
    figure+=ellipse(80,95,40,48,metal)+path('M48 78L60 51 101 51 114 78 106 107 81 123 53 105Z',skin)+eyes(82);
    if(form==='spider')figure+=ellipse(69,70,4,4,glow)+ellipse(91,70,4,4,glow)+path('M65 102L62 125 77 111M95 102L98 125 83 111Z','#dce4cf');
    if(form==='turtle')figure=ellipse(80,105,64,49,metal)+path('M30 90L51 66 80 60 110 67 133 94 109 115 53 115Z',skin)+path('M80 61V109M51 68L58 100 30 91M110 68L103 100 132 94','none',bg,4)+path('M60 102Q80 88 101 102L107 138 81 154 56 136Z',skin)+eyes(123);
    if(form==='boar')figure+=path('M47 97L36 79 39 119 62 125M110 96L125 78 120 118 98 125Z','#e7d6b4')+ellipse(80,106,18,14,metal)+ellipse(73,108,3,5,bg)+ellipse(87,108,3,5,bg);
  }else if(['stone','flame','thunder','water','wind','elementlord'].includes(form)){
    figure=path('M19 159L33 113 22 82 54 94 44 58 61 40 80 15 102 52 128 68 115 96 144 123 137 159Z',metal)+path('M40 159L55 118 43 93 64 100 58 61 81 36 99 72 111 83 101 120 121 159Z',skin)+eyes(83);
    if(form==='stone')figure+=path('M61 54L79 67 102 52M56 98L77 114 102 98M78 68L75 112 86 147','none',bg,4);
    if(form==='thunder')figure+=path('M82 32L61 90H78L64 145 104 76H84L101 32Z',glow,'none');
    if(['water','wind'].includes(form))figure+=path('M24 126Q123 158 132 103M33 107Q136 128 111 80M39 78Q112 102 112 66','none',glow,4);
    if(form==='flame')figure+=path('M74 154Q38 136 73 89L75 117 94 76Q119 129 89 154Z',glow,'none');
    if(form==='elementlord')figure+=crown()+ellipse(80,119,12,16,glow);
  }else if(form==='tree'){
    figure=path('M14 159L38 112 49 64 26 44 24 13 39 36 58 44 64 15 77 36 93 20 101 46 127 30 138 8 137 48 111 71 120 118 149 159 100 153 80 138 56 159Z',metal)+path('M60 64L83 44 103 66 98 103 81 125 61 101Z',skin)+eyes()+path('M80 66L76 106M68 94L82 99 95 93','none',bg,3);
    for(let i=0;i<6;i++)figure+=ellipse(30+i*20,30+(i%2)*16,16,10,skin);
  }else{
    figure=shoulders();
    const beasts=['bear','panda','yeti','wolf','hyena','hound','goat','rhino','mammoth','rider'];
    if(beasts.includes(form)){
      figure+=ears()+head()+ellipse(80,94,25,18,metal)+ellipse(80,87,11,7,bg);
      if(['bear','panda','yeti'].includes(form))figure+=ellipse(54,46,13,14,form==='panda'?bg:skin)+ellipse(104,46,13,14,form==='panda'?bg:skin);
      if(form==='panda')figure+=ellipse(66,76,9,12,bg)+ellipse(95,76,9,12,bg)+eyes(74);
      if(form==='goat')figure+=horns()+beard();
      if(['rhino','rider'].includes(form))figure+=path('M75 97L84 51 94 99Z','#e4dcc3');
      if(form==='mammoth')figure+=path('M72 87Q101 145 66 147L63 131Q81 141 68 99Z',skin)+path('M58 104Q27 116 42 73Q37 102 63 93M100 105Q130 115 120 74Q125 101 98 94Z','#e9dec3');
      if(form==='yeti')figure+=beard();
      if(['bear','panda'].includes(form)&&/Seer|Monk|Soulwarden|Mystic/.test(u.name))figure+=staff();
    }else if(['wraith','necromancer','skeleton','ghoul','vampire','hulk'].includes(form)){
      figure+=path('M36 105Q37 16 81 25Q124 26 125 111L99 99 81 117 58 100Z',metal)+head();
      if(['wraith','necromancer','skeleton'].includes(form))figure+=path('M59 69L76 73 73 85 60 82M86 74L102 68 100 83 88 85M79 87L74 96H85Z',bg)+path('M68 102v9m8-9v12m8-12v12m8-12v9','none',bg,3);
      if(form==='vampire')figure+=path('M35 98L22 73 72 115 80 147 89 115 137 74 124 111Z','#813948')+path('M68 96L72 107 76 96M86 96L90 107 94 96Z','#f5e6c5');
      if(form==='hulk')figure+=path('M60 61L96 93M68 63l-5 8m17 0-6 8m17 1-5 8','none',bg,2);
    }else if(['demon','spined','twins','golem','ogre','orc','troll','gremlin','fish','robot','masked'].includes(form)){
      figure+=(['troll','gremlin','fish'].includes(form)?ears():'')+head();
      if(['demon','spined','twins'].includes(form))figure+=horns();
      if(['orc','ogre','troll'].includes(form))figure+=path('M63 98L61 82 73 98M89 98L103 82 100 101Z','#eee0b8');
      if(form==='fish')figure+=path('M66 52L79 17 94 49M55 67L36 82 57 91M104 68L125 82 102 91Z',metal);
      if(form==='robot')figure+=path('M54 53L80 38 106 53 104 99 80 112 56 99Z',metal)+path('M61 71H99V84H61Z',bg)+eyes()+ellipse(80,128,10,10,glow);
      if(form==='masked')figure+=ellipse(68,74,11,11,glow)+ellipse(94,74,11,11,glow)+path('M68 87H93V106H68Z',metal)+ellipse(81,97,7,7,bg);
      if(['golem','spined'].includes(form))figure+=path('M24 126L13 83 48 112M109 112L149 83 136 126Z',skin);
      if(form==='twins')figure+=`<g transform="translate(78 40) scale(.48)">${horns()+head()}</g>`;
    }else{
      if(['birdrider','angel','harpy'].includes(form))figure=path('M58 119Q0 97 12 28L65 77M103 118Q161 98 149 24L97 77Z',skin)+figure;
      if(['mage','sorceress','dryad'].includes(form))figure+=path('M40 114Q33 37 80 29Q126 37 122 116L97 100 63 101Z',metal);
      figure+=head();
      if(form==='knight')figure+=path('M53 62L59 38 80 29 102 38 109 63 99 70 80 64 60 71Z',metal)+path('M80 31V91L73 98H87','none',glow,3)+path('M59 73L71 77M89 77L102 72','none',bg,4);
      if(form==='rogue')figure+=path('M54 87L80 93 103 86 97 110 79 119 61 109Z',metal);
      if(form==='archer')figure+=path('M122 25Q158 82 120 150M122 25V150','none',skin,3);
      if(form==='gunner')figure+=path('M122 151L106 89 96 92 91 79 102 75 88 29 99 25 115 72 122 70 128 83 118 87 137 147Z',metal)+path('M92 29L105 70','none',skin,4);
      if(form==='dryad')figure+=ears()+path('M52 54L41 25 63 38 80 21 97 38 119 25 107 55Z',skin);
      if(form==='birdrider')figure+=path('M16 149L18 113 37 96 52 109 44 123 25 124Z',skin)+path('M44 108L68 125 43 124Z',glow)+ellipse(36,110,3,3,bg);
    }
    if(!['robot','masked'].includes(form)&&heavy)figure+=path('M17 132L29 110 55 112 49 137ZM105 112L133 110 145 132 111 137Z',metal)+path('M30 118L48 120M115 120L132 118','none',glow,1.5);
    if(!catalog&&['Magic','Chaos'].includes(u.attackType)&&!['robot','masked'].includes(form))figure+=staff();
    else if(!catalog&&['Normal','Hero'].includes(u.attackType)&&!['rhino','mammoth','hound','wolf','hyena','goat','ghoul','golem'].includes(form))figure+=sword();
    if(!catalog&&tier>=2&&!['robot','masked'].includes(form))figure+=/King|Royal|Lord|Sovereign|Empress|Paragon|Master|Templar|Lightsworn/i.test(u.name)||u.legendary?crown():path(`M${60+v} 42L${69+v} 20 ${80+v} 43Z`,glow);
  }
  // Equipment communicates damage and armour independently of faction colour.
  const creature=['dragon','bonedragon','hydra','eel','lizard','spider','crawler','turtle','toad','boar','bear','wolf','hyena','hound','mammoth','rhino','stone','flame','water','wind','thunder','tree'].includes(form);
  if(!catalog){
  switch(u.armorType){
   case 'Light':figure+=path('M35 119L51 111 57 132 43 142ZM105 111L123 119 115 142 101 132Z',bg)+path('M41 124L51 129M109 129L118 124','none',skin,2);break;
   case 'Medium':figure+=path('M31 120L50 109 59 133 42 144ZM104 109L127 120 117 144 99 133Z',metal)+path('M36 124L53 120M39 132L56 128M106 120L123 124M103 128L120 132','none',skin,2);break;
   case 'Heavy':figure+=path('M17 123L32 101 57 107 52 137 28 145ZM103 107L129 101 145 123 133 145 108 137Z',metal)+path('M29 112L46 117M115 117L132 112','none',glow,3);break;
   case 'Fortified':figure+=path('M11 139V113L25 99 42 105 45 141ZM115 141L118 105 135 99 149 113V139Z',metal)+path('M16 120H40M120 120H145','none',skin,6);break;
   case 'Divine':figure+=ellipse(80,18,31,8,glow)+ellipse(80,18,23,4,bg)+path('M21 132L35 107 49 132M111 132L125 107 139 132','none',glow,4);break;
   case 'Hero':figure+=path('M17 150L25 110 45 116 37 154ZM115 116L135 110 143 150 123 154Z',glow)+crown();break;
   case 'Unarmored':figure+=path('M37 143Q80 153 123 143','none',skin,3);break;
  }
  if(u.attackType==='Pierce')figure+=creature?path('M46 103L35 80 58 99M104 99L126 80 115 104Z',skin):path('M134 146L120 26M113 39L120 17 127 38Z',skin)+path('M118 49Q149 88 131 119','none',metal,3);
  if(u.attackType==='Siege')figure+=path('M111 145L103 112 131 57 149 66 126 122 133 140Z',metal)+ellipse(119,133,12,12,bg)+ellipse(119,133,5,5,skin);
  if(['Magic','Spells'].includes(u.attackType))figure+=path('M18 148L25 77','none',metal,5)+ellipse(25,68,12,13,glow)+path('M19 63L29 73M20 74L30 62','none',skin,2);
  if(u.attackType==='Chaos')figure+=path('M18 109L31 82 25 62 42 78 48 111 32 127Z',glow)+path('M31 111L38 94 30 87','none',metal,3);
  if(u.attackType==='Hero')figure+=sword()+path('M101 115L140 103','none',glow,6);
  if(u.attackType==='Normal'&&creature)figure+=path('M36 119L28 139 42 128M113 128L128 139 121 118Z',skin);
  }
  // Shared materials and motifs unify each race without recolouring its entire army.
  const fur=()=>path('M25 119L33 105 42 112 48 102 57 113 65 106 79 122 94 107 103 113 112 103 120 111 130 105 139 119 130 136 120 127 113 138 102 127 94 137 80 129 67 138 57 127 47 138 40 127 31 136Z','#f2f3ea','#9baeb8',2);
  switch(u.race){
   case 'Frostmark':
    if(['dragon','bonedragon'].includes(form))figure+=path('M71 105L59 80 80 93 81 69 96 100 111 109 113 133 100 122Z','#d9faff','#729db5');
    else {figure+=fur();if(['ogre','troll','sorceress','yeti'].includes(form))figure+=path('M50 64Q47 22 80 21Q113 22 113 64L103 66Q103 37 80 36Q57 37 60 66Z','#f2f3ea','#9baeb8',3)+path('M67 139L65 159M94 139L96 159','none','#c9d9df',5);}
    break;
   case 'Havoc':figure+=path('M28 127L20 104 44 120M115 120L140 104 133 128Z',metal)+ellipse(80,121,5,7,glow);break;
   case 'Blighted':figure+=path('M37 135Q51 111 41 97M117 136Q104 114 118 98','none',metal,5)+ellipse(39,103,6,4,glow)+ellipse(119,108,5,4,glow);break;
   case 'Dunefolk':figure+=path('M46 109L78 121 111 109 116 119 82 136 44 123Z','#d6b482')+path('M49 119L81 129 109 117','none',metal,2);break;
   case 'Primordial':figure+=path('M17 135L25 115 36 139ZM126 139L137 114 145 136Z',glow)+ellipse(80,117,5,8,glow);break;
   case 'Sunborn':figure+=ellipse(80,120,9,9,glow)+path('M80 105V101M80 135V139M65 120H61M95 120H99','none',glow,3);break;
   case 'Realmguard':figure+=path('M25 120L44 114 49 133 37 147 23 133Z',metal)+path('M36 118V139M27 127H45','none',glow,3);break;
   case 'Clockwork':figure+=ellipse(35,124,12,12,metal)+ellipse(35,124,5,5,glow)+path('M35 109V139M20 124H50','none',skin,3);break;
   case 'Tidecallers':figure+=path('M29 125Q43 110 51 127Q62 141 74 124M89 124Q101 140 111 125Q122 110 132 126','none',glow,4);break;
   case 'Wildwood':figure+=path('M24 124Q25 102 47 107Q47 127 24 124M113 108Q136 101 138 125Q115 128 113 108Z',skin)+path('M28 121L44 110M117 111L134 122','none',glow,2);break;
   case 'Gloamkin':figure+=path('M40 109Q16 122 42 139Q27 124 40 109Z',glow)+ellipse(122,121,4,6,glow);break;
   case 'Warclan':figure+=path('M24 119L32 140 41 115M116 115L126 141 135 119Z','#ded6b5')+path('M58 128L102 147M102 128L58 147','none',metal,5);break;
   case 'Bamboo Dominion':figure+=path('M42 116L80 136 118 116M80 136V158','none',metal,9)+ellipse(80,137,6,6,glow);break;
   case 'Gravebound':figure+=path('M26 117L45 136M26 136L45 117M116 117L135 136M116 136L135 117','none','#d7dbcd',4);break;
  }
  // Members of a shared creature family receive conspicuous equipment/silhouettes.
  // The ordinal is local to race + body form, so related upgrades stay recognisable.
  const family=DATA.units.filter(d=>d.race===u.race&&(artForms[d.id]||'knight')===form);
  const variant=Math.max(0,family.findIndex(d=>d.id===u.id&&d.name===u.name));
  const proportions=[1,.85,1.10,.92,1.04,.78,.96,1.12,.88];
  const width=proportions[variant%proportions.length];
  figure=`<g transform="translate(${80*(1-width)} 0) scale(${width} 1)">${figure}</g>`;
  if(!catalog){
  if(['tank','machine','robot','copter','gremlin','masked'].includes(form)){
   const gear=[
    path('M20 104V56L31 42 42 56V104Z',metal)+ellipse(31,62,7,9,glow),
    path('M20 95V22H37V95ZM43 95V30H57V95Z',metal)+path('M24 33H33M47 41H54','none',glow,4),
    path('M13 102L21 20 34 9 47 20 54 102Z',metal)+path('M24 32H43M23 46H45M21 60H47','none',skin,5),
    path('M12 98L17 57 32 43 48 57 51 98Z',metal)+ellipse(32,50,24,24,skin)+ellipse(32,50,14,14,glow),
    path('M15 103V18H24V89H49V103Z',metal)+path('M20 19L62 31 20 44Z',skin),
    path('M9 106V38L31 14 53 38V106Z',metal)+[33,53,73].map(y=>ellipse(31,y,10,8,glow)).join('')
   ];figure+=gear[variant%gear.length];
  }else if(creature){
   const crests=[
    path('M54 40L44 15 63 30M100 38L120 14 109 49Z',metal),
    path('M43 44Q17 23 24 5L53 29M107 44Q143 22 135 5L104 28Z',skin),
    path('M48 42L60 12 70 31 80 2 91 31 101 12 114 42Z',metal),
    path('M48 42L26 29 34 64M111 42L139 29 126 65Z',glow)+path('M20 131L9 92 36 115M127 115L153 92 141 131Z',metal),
    path('M37 40L46 8 67 20 80 3 94 20 118 8 126 41Z',skin),
    path('M42 41Q80 4 118 41L109 53Q80 26 51 53Z',metal)+path('M80 10V1','none',glow,7)
   ];figure+=crests[variant%crests.length];
  }else{
   const headgear=[
    path('M51 44L80 24 109 44Z',metal),
    path('M17 51L80 8 143 51Q80 66 17 51Z',skin)+path('M80 10V48','none',metal,3),
    path('M43 66V27Q80 0 117 27V66L100 53V31H60V53Z',metal),
    path('M48 45V12H112V45Z',skin)+path('M45 30H115','none',metal,8),
    path('M40 54L25 15 60 35 80 4 100 35 138 15 120 54Z',metal),
    path('M47 44L65 8 80 29 98 8 115 44Z',skin)+path('M20 148V19H29V148','none',metal,6),
    path('M48 45L43 13 78 28 115 13 110 45Z',metal)+ellipse(80,30,13,13,glow),
    path('M44 56Q26 6 80 7Q135 6 116 56L103 50Q116 24 80 23Q44 24 57 50Z',skin),
    path('M42 49L57 9 80 2 104 9 119 49 99 38 80 20 61 38Z',metal)
   ];figure+=headgear[variant%headgear.length];
  }
  }
  // Summons have no catalogue row. Give their silhouettes the same treatment as production troops.
  if(form==='tentacle'){
    figure=path('M21 151Q18 128 57 111Q111 86 87 64Q52 35 80 13Q102 1 129 15Q91 17 90 32Q90 45 111 59Q148 91 110 125L132 151Z',metal)
      +path('M36 142Q127 98 98 66Q67 38 86 24','none',skin,7);
    for(const [x,y,r] of [[64,129,7],[86,115,6],[103,99,5],[107,82,4]])figure+=ellipse(x,y,r,r,glow)+ellipse(x,y,r*.45,r*.45,bg);
  }
  if(form==='lobster'){
    figure=path('M60 87L38 69 13 68 3 40 15 18 23 42 38 17 44 44 41 55 70 71ZM100 87L122 69 147 68 157 40 145 18 137 42 122 17 116 44 119 55 90 71Z','#bd6547');
    for(const y of [86,101,116])figure+=path('M62 '+y+'l-25 -6 -14 15M98 '+y+'l25 -6 14 15','none','#994d3d',5);
    figure+=path('M79 47Q109 58 105 95L93 127 113 143 83 153 50 143 67 125 55 92Q52 63 79 47Z','#d98859')+eyes(66)+path('M62 96Q80 107 99 96M64 109Q80 120 96 109','none',bg,4);
  }
  if(form==='wisp')figure=path('M79 150Q67 124 48 109Q22 90 32 57Q43 74 56 69Q53 31 96 7Q80 40 106 50Q132 61 128 91Q122 114 98 124Z',metal)+ellipse(82,85,26,30,glow)+ellipse(85,78,11,15,'#f4fff1');
  if(form==='trebuchet')figure=path('M23 132H136L128 146H22Z',metal)+path('M41 130L76 47 105 131ZM56 127H91L76 82Z',skin)+path('M23 20L140 92 134 101 18 28Z',metal)+path('M30 31L19 71M45 38L39 71','none',bg,4)+path('M9 69H49L44 91H15Z',skin)+path('M133 98Q148 123 150 69','none',metal,4)+ellipse(34,142,11,11,bg)+ellipse(117,142,11,11,bg);
  if(u.name==='Ghost of Sorrow')figure=path('M79 9Q116 12 116 54L137 87 151 118 117 101 129 144 101 127 81 156 64 124 33 145 43 107 7 127 25 84 45 54Q45 20 79 9Z',metal)+path('M80 26Q105 31 100 66L81 86 59 63Q56 34 80 26Z',bg)+eyes(49)+path('M48 90L64 111M110 87L98 111','none',glow,5);
  if(u.name==='Raised Skeleton I')figure+=path('M123 147L113 91 101 76 97 46 107 59 115 42 121 72 118 87 136 145Z','#c9c5a4');
  if(u.name==='Raised Skeleton II')figure+=path('M11 78Q35 65 56 81L51 119 32 143 13 121Z',metal)+path('M31 82V128M18 98H45','none',skin,5);
  if(u.name==='Raised Skeleton III')figure+=crown()+path('M129 150L108 38M83 42L96 16 112 29 127 10 141 36 118 55Z',metal)+ellipse(111,37,6,8,glow);
  if(u.name==='Lesser Hydra')figure=path('M36 146Q84 127 57 89L32 75 15 47 48 42 72 63Q114 105 101 123Q129 117 147 93Q143 153 92 154Z',skin)+path('M36 46L40 22 54 44 58 31 65 56Z',metal)+ellipse(42,56,5,4,glow);
  // Distinguish siblings by anatomy or battlefield equipment even at equal portrait size.
  if(form==='wind'){
    const stream=(dx,dy)=>path(`M${11+dx} ${57+dy}q15 -37 60 -29q31 6 63 -19q-7 25 -42 34q-39 8 -68 30Z`,skin);
    figure=stream(0,0)+stream(4,39)+path('M47 119Q79 103 120 101Q106 124 77 134L68 155 60 136 34 141Z',metal)
      +path('M63 67Q81 49 112 52L102 70 71 85 53 83Z',bg)+eyes(66);
    if(u.name.startsWith('Greater'))figure+=path('M11 112Q2 47 50 18M118 116Q151 88 148 40','none',glow,8);
    if(u.name.startsWith('Lesser'))figure=path('M22 94Q30 43 72 47Q117 54 140 20Q136 71 89 80Q52 87 45 129Q32 113 34 101L15 112Z',skin)+path('M53 90Q88 53 119 62Q113 88 73 99L52 133Z',metal)+ellipse(84,75,6,4,glow);
  }
  if(u.name==='Forest Spider'){
    figure=ellipse(68,89,32,43,'#545135')+ellipse(93,65,19,18,'#8f9956');
    for(let i=0;i<4;i++)figure+=path(`M61 ${69+i*12}L${32-i*6} ${45+i*18}l-12 17M94 ${67+i*10}L${121+i*6} ${33+i*21}l11 20`,'none',metal,5);
    figure+=path('M48 77L71 67 89 82 69 96Z','#b7aa63')+ellipse(99,58,4,4,glow);
  }
  if(u.name==='Treant')figure=path('M38 143L54 100 44 67 16 48 15 26 34 44 43 42 33 18 60 39 69 66 91 50 94 21 110 7 104 37 132 23 118 53 103 66 97 99 122 142 90 128 79 151 68 124Z','#846744')+path('M50 60Q11 53 13 22Q47 20 50 60ZM96 44Q106 9 146 12Q140 43 96 44Z',skin)+eyes(82);
  if(u.name==='Tuskataur')figure=path('M18 128Q9 69 41 42Q71 14 112 41L133 57 148 107 134 113 120 87 115 139 95 139 91 101 72 106 63 143 42 142 44 109Z',metal)+path('M95 47Q130 37 132 77L123 95 105 83 89 68Z',skin)+path('M121 82Q148 121 152 64Q160 137 125 114L111 90ZM105 86Q126 117 135 102Q127 137 96 102Z','#f6e5c1')+ellipse(123,63,4,3,bg);
  if(u.name==='Whirlwing')figure=path('M18 99L54 73 78 55 107 69 148 96 118 101 82 88 48 108Z',metal)+ellipse(78,81,19,35,skin)+ellipse(80,65,12,13,glow)+path('M68 112L47 138 64 140 80 126 99 138 110 131 90 110Z',metal)+path('M28 82V48M126 82V48','none',metal,7)+ellipse(28,45,26,8,bg)+ellipse(126,45,26,8,bg)+path('M5 49L50 41M103 42L149 49','none',glow,4);
  if(u.name==='Defensive Thunderhoof Rider')figure+=path('M10 68Q37 54 62 69L59 108Q45 135 30 143Q9 122 8 103Z',metal)+path('M32 70V124M15 87H53','none',glow,6);
  if(u.name==='Spellsplitter Thunderhoof Rider')figure+=path('M17 144L45 52M25 63L16 26 39 40 50 8 58 48 72 35 56 70Z',glow,bg,4);
  if(u.name==='Blighted Sapling')figure=path('M48 149L64 98 58 68 29 53 19 28 43 43 61 45 73 23 79 62 97 48 112 20 111 50 135 41 119 65 94 77 90 112 106 148 77 132Z',metal)+ellipse(67,80,4,5,glow)+ellipse(86,77,4,5,glow)+ellipse(45,43,12,9,skin);
  if(u.name==='Pathfinder')figure+=path('M10 151L5 88 20 41 38 73 36 145Z',metal)+path('M10 81L20 27M18 79L34 21M27 81L44 33','none',skin,5)+path('M113 129Q154 77 114 28L106 15Q174 70 124 143Z',skin);
  if(u.name==='Wisepaw Soulwarden')figure+=path('M9 149L25 58M16 63L9 42 25 23 43 45 34 65Z',metal)+ellipse(25,47,8,11,glow)+path('M114 114Q148 99 139 59Q124 66 125 82L108 80Z',skin);
  if(u.name==='Jungle Troll Snarer')figure+=path('M8 141L30 45M30 47Q70 8 70 58Q57 94 30 77ZM32 49L57 72M43 37L67 59M63 36L35 69M68 49L45 77','none',skin,5);
  if(u.name==='Royal Nightblade')figure+=path('M12 100L9 63 42 84 68 126 85 152 54 142ZM99 125L142 65 145 99 122 137 93 151Z',metal)+path('M50 48L43 23 66 32 81 8 96 32 116 21 108 50Z',glow);
  if(u.name==='Fishkin Cutthroat')figure+=path('M20 151L25 118Q8 93 15 61Q24 82 43 91L49 107 34 121 31 152ZM107 144L113 111Q138 95 150 64Q157 95 134 119L123 151Z',skin,bg,4);
  if(catalog)figure=drawFieldKit(u,form,figure,path,ellipse,bg,skin,metal,glow);
  if(builder)figure+=path('M35 147L104 67 119 78 51 153Z','#95643f')+path('M93 53L108 39 145 66 145 83 129 94 99 68Z',metal)+path('M103 52L132 75','none',skin,5);
  // Individual stitching/armour inlays, using the race palette rather than random hues.
  const identity=Number.isFinite(u.id)?u.id:0;
  for(let i=0;i<8;i++){const y=145-((identity>>>i)&1)*5;figure+=path(`M${49+i*8} ${y}v${3+(identity+i)%4}`,'none',i%2?glow:metal,2);}
  // Individual heraldry and background constellation distinguish related units.
  const stars=Array.from({length:6+tier*3},(_,i)=>ellipse(12+((Number(u.id)||0)*17+i*37)%138,14+((Number(u.id)||0)*13+i*29)%132,1+(i%2),1+(i%2),glow)).join('');
  const insignia=path(`M80 131L${87+v} 139 80 151 ${73-v} 139Z`,glow)+path(`M80 134v14M${75-v/2} 139h${10+v}`,'none',metal,1);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><title>${artXML(u.name)} · ${artXML(u.race)}</title><defs><radialGradient id="sky"><stop stop-color="${metal}"/><stop offset="1" stop-color="${bg}"/></radialGradient><linearGradient id="shade" x2="0" y2="1"><stop offset=".5" stop-color="#070e18" stop-opacity="0"/><stop offset="1" stop-color="#070e18" stop-opacity=".55"/></linearGradient></defs><rect width="160" height="160" fill="url(#sky)"/><circle cx="80" cy="75" r="${48+tier*5}" fill="none" stroke="${glow}" opacity=".22" stroke-width="${tier+1}"/><g opacity=".3">${stars}</g>${figure}${insignia}<rect width="160" height="160" fill="url(#shade)"/><path d="M8 35V8H35M125 8H152V35M8 125V152H35M125 152H152V125" fill="none" stroke="${tier>2?'#eac57c':skin}" stroke-width="2"/>${u.legendary?path('M70 7L80 1 90 7 80 14Z','#f0d398'):''}</svg>`;
  const sprite=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><title>${artXML(u.name)}</title><g transform="translate(${(v-3)*1.5} 0) scale(${1-(v%3)*.025} 1)">${figure}${insignia}</g></svg>`;
  const url=artURL(battlefield?sprite:svg);artCache.set(key,url);return url;
}
const typeDrawings={
 Normal:'<path d="M18 52L45 15 52 12 51 22 26 57ZM13 41L30 54M13 56L21 46"/>',
 Pierce:'<path d="M16 10Q57 32 16 55M17 11V54M11 43L53 20M43 19L54 18 50 29"/>',
 Siege:'<circle cx="22" cy="48" r="9"/><path d="M20 35L47 14 57 27 31 47ZM13 57H54M28 51L44 56"/>',
 Magic:'<path d="M17 55L43 19M39 7L46 16 56 18 47 25 45 36 37 26 27 24 36 17ZM14 13V23M9 18H19"/>',
 Chaos:'<path d="M34 6L20 29 29 30 17 52 37 41 42 57 54 27 40 31 47 11 32 24Z"/>',
 Hero:'<path d="M14 28L10 13 24 21 32 7 40 21 55 13 50 29ZM19 36H45L42 50 32 57 22 50Z"/>',
 Spells:'<path d="M13 12Q24 7 32 16Q43 7 55 12V49Q43 44 32 54Q22 44 13 49ZM32 16V54M39 21L46 21 41 31 49 31 39 41"/>',
 Unarmored:'<path d="M20 13L28 9Q32 19 37 9L45 13 53 28 43 33 43 55H21V33L11 28Z"/>',
 Light:'<path d="M21 9L28 12V27H37V12L44 9 49 26 44 54H20L15 26ZM25 35H40M25 42H40"/>',
 Medium:'<path d="M20 12L28 8 32 18 37 8 45 12 52 29 44 35V54H21V35L12 29ZM24 26L40 26M24 34H40M24 42H40M25 50H39"/>',
 Heavy:'<path d="M21 9L32 15 43 9 55 25 45 33 43 53 32 58 21 53 19 33 9 25ZM21 20L32 28 43 20M32 28V51"/>',
 Fortified:'<path d="M12 55V24H8V12H18V19H27V12H37V19H46V12H56V24H52V55ZM27 55V40Q32 31 38 40V55M15 33H21M44 33H50"/>',
 Divine:'<path d="M32 16L46 25 43 44 32 55 21 44 18 25ZM27 31L32 24 38 31 32 42ZM17 30L5 20 10 43 21 48M47 30L59 20 54 43 43 48"/><ellipse cx="32" cy="9" rx="14" ry="4"/>'
};
const meleeDrawings={
 Normal:typeDrawings.Normal,
 Pierce:'<path d="M12 55L44 20M37 23L43 8 56 5 53 19 40 27ZM17 44L23 50"/>',
 Siege:'<path d="M17 55L39 25M23 17L34 5 58 26 47 39ZM29 12L52 33M12 50L22 58"/>',
 Magic:'<path d="M13 55L42 24 53 8 54 25 23 56ZM13 39L30 54M29 10L31 16 37 18 31 20 29 26 27 20 21 18 27 16Z"/>',
 Chaos:'<path d="M15 55L41 25M30 9L37 18 51 11 56 27 44 32 39 43 29 31 19 30 26 22Z"/>',
 Hero:'<path d="M25 56V30H39V56M20 40H44M25 30L32 20 39 30M14 18L9 6 24 12 32 4 40 12 55 6 50 18Z"/>',
 Spells:'<path d="M15 52L27 35 22 27 28 22 37 30 42 25 49 32 42 46 28 57ZM14 12L20 7 23 16 18 22ZM38 9L46 5 49 15 42 20Z"/>'
};
const rangedDrawings={...typeDrawings,
 Normal:'<path d="M9 43L39 18 53 20 42 31 13 49ZM39 18L45 9 56 11 53 20M8 33L20 24M6 25L13 19"/>',
 Magic:'<circle cx="43" cy="23" r="12"/><path d="M9 54L33 30M9 41L26 26M23 55L40 38M43 15V31M35 23H51"/>',
 Chaos:'<path d="M10 55L30 34M8 40L23 25M25 56L40 41M28 30L29 14 38 19 49 6 46 23 58 25 43 35 38 46 34 34Z"/>',
 Hero:'<path d="M11 54L48 29M40 28L54 25 50 39M16 25L10 9 25 16 33 5 41 16 55 9 50 25Z"/>'
};
const typeImages=new Map();
export function typeIcon(type,kind,mode=''){
  const key=kind+type+mode;if(typeImages.has(key))return typeImages.get(key);
  const color=kind==='attack'?'#edbc77':'#9ccac9';
  // Hero armour has a shield silhouette; Hero damage has a crown and blade crest.
  const drawing=kind==='armor'&&type==='Hero'?'<path d="M11 17L32 8 53 17 48 42 32 57 16 42ZM32 20L36 29 46 30 38 37 40 47 32 42 24 47 26 37 18 30 28 29Z"/>':kind==='attack'?(mode==='melee'?meleeDrawings[type]:rangedDrawings[type]):typeDrawings[type];

  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="12" fill="#14221f" stroke="${color}" stroke-opacity=".4"/><g fill="${color}" fill-opacity=".17" stroke="${color}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${drawing||typeDrawings.Unarmored}</g></svg>`;
  const url=artURL(svg);typeImages.set(key,url);return url;
}
