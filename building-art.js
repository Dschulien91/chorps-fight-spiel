import { factionArtwork } from './faction-art.js';
import { DATA } from './data.js';
import { clockworkArchitecture } from './building-landmarks.js';
// Original vector architecture, shared by battlefield, construction preview and menu.
const buildingArtCache=new Map();
const buildingRaceColors={Havoc:['#653441','#a65a46','#ffad60'],Blighted:['#374337','#637c48','#b4df71'],Dunefolk:['#95754e','#cfa56d','#ffdc8e'],Primordial:['#4c6174','#819cad','#9defff'],Sunborn:['#b99c6c','#e2c390','#fff0a0'],Realmguard:['#637887','#9eafaf','#b6d9f5'],Clockwork:['#665947','#b89f71','#89edd7'],Tidecallers:['#386e76','#77b9ac','#a9f6df'],Wildwood:['#405a36','#7e9d59','#c5e69c'],Gloamkin:['#554467','#9985ba','#e1b8ff'],Frostmark:['#90b0c4','#e5eef0','#d9faff'],Warclan:['#625339','#a59465','#eece88'],'Bamboo Dominion':['#436853','#a0ba7c','#e8d18d'],Gravebound:['#4b525a','#9daca0','#92f5ce']};
export function buildingArtwork(b){
  const painted=factionArtwork(b);if(painted)return painted;
 const key=b.race+'|'+b.name+'|'+b.id;if(buildingArtCache.has(key))return buildingArtCache.get(key);
 let seed=2166136261;for(const ch of key)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 const [wall,roof,light]=buildingRaceColors[b.race]||buildingRaceColors.Realmguard;
 const tier=b.legendary?3:b.fromName?2:1,w=44+(seed%9),h=37+tier*5+(seed>>>4)%8;
 const n=b.name||'',unit=b.unitName||'';
 const shape=/Elder|Cactus|Warden|Sentinel|Bulwark/.test(n)?'tree':/Well|Spring|Pool|Fountain|Source|Downpour/.test(n)?'pool':/Gateway|Portal|Gate|Rift/.test(n)?'portal':/Works|Workshop|Lab|Depot|Sawmill|Gunwright|Hangar|Station|Generator/.test(n)?'factory':/Nest|Roost|Crag|Hatchery|Egg|Brood/.test(n)?'nest':/Burrow|Den|Hole|Lair|Pit/.test(n)?'cave':/Totem|Obelisk|Pillar|Monument|Memorial|Stone|Heap|Boulders|Effigy/.test(n)?'monument':/Tower|Turret|Bombard|Hurler|Talons|Barrage/.test(n)||b.attackType?'tower':/Tent|Camp|Yard|Ranch|Pen|Ground/.test(n)?'camp':/Shrine|Temple|Altar|Cathedral|Sanctum|Prayer|Chalice/.test(n)?'temple':/Lantern|Eye|Coil|Tomes|Binder|Annuller|Chiller|Wreckage/.test(n)?'arcane':'hall';
 const rect=(x,y,a,z,fill,rx=2)=>`<rect x="${x}" y="${y}" width="${a}" height="${z}" rx="${rx}" fill="${fill}" stroke="#20312d" stroke-width="2"/>`;
 const path=(d,fill,stroke='#20312d',sw=2)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
 const ellipse=(x,y,rx,ry,fill)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="#20312d" stroke-width="2"/>`;
 const custom=b.race==='Clockwork'?clockworkArchitecture(n,wall,roof,light):null;
 let art=ellipse(64,103,48,14,'#102a2044')+path('M13 95L65 75 115 95 64 118Z',wall);
 const foundation=art.length;
 const related=DATA.buildings.filter(d=>d.race===b.race);
 const ordinal=Math.max(0,related.findIndex(d=>d.id===b.id));
 if(n==='Reed Dojo'){
  art+=rect(24,66,80,36,wall)+path('M10 66Q25 62 32 49H96Q103 62 118 66L98 72H30Z',roof)+path('M24 48Q39 44 44 33H84Q89 44 104 48Z',wall)+rect(49,72,30,30,'#24352e');
  for(const x of [28,39,86,97])art+=path(`M${x} 71V101`,'none',light,3);
  art+=path('M53 81L75 97M75 81L53 97','none',roof,4)+path('M15 105V77M12 84H18M12 94H18','none',roof,4);
 }else if(n==='Ale Hut'){
  art+=rect(23,71,61,31,wall)+path('M12 73L38 43 75 45 94 73Z',roof)+path('M21 66L82 66M29 58L74 58','none',wall,3)+rect(33,81,17,21,'#24352e');
  for(const x of [88,105])art+=ellipse(x,94,10,14,roof)+path(`M${x-8} 88h16M${x-8} 99h16`,'none',wall,3);
  art+=path('M73 77V56H97','none',wall,3)+rect(83,58,17,17,light)+path('M87 62V70H94V62M94 64H98V68H94','none',wall,2);
 }else if(shape==='pool')art+=ellipse(64,87,43,22,roof)+ellipse(64,83,33,15,light)+path('M34 84Q63 96 92 83M43 76Q62 85 82 76','none',wall,2)+path('M60 79L64 39 70 79Z',light)+ellipse(64,40,7,7,light);
 else if(shape==='portal')art+=path('M27 99V49Q64 5 101 49V99L87 93V52Q64 27 41 52V94Z',wall)+ellipse(64,65,22,34,light)+ellipse(64,65,13,25,wall)+path('M33 45L21 28 44 35M85 35L108 28 96 45Z',roof);
 else if(shape==='tree')art+=path('M27 105L45 78 47 38 60 22 76 38 82 81 104 106 72 98 64 87 52 103Z',wall)+ellipse(39,40,25,22,roof)+ellipse(83,38,31,26,roof)+ellipse(62,21,23,18,roof)+path('M50 68L58 71M70 71L78 67','none',light,4)+path('M57 85Q64 79 73 86','none','#20312d',4);
 else if(shape==='nest')art+=path('M20 104L30 69 20 54 48 61 66 34 84 59 110 50 99 78 108 104Z',wall)+ellipse(64,78,35,17,roof)+ellipse(64,75,27,10,wall)+ellipse(54,68,9,13,light)+ellipse(73,67,8,12,light)+path('M27 83L99 90M32 93L101 77','none',roof,5);
 else if(shape==='cave')art+=path('M18 105L26 67 47 43 82 37 102 62 113 104Z',wall)+path('M40 103V79Q64 44 88 79V103Z','#172c28')+path('M25 67L49 56 54 44M90 63L99 87','none',roof,5)+ellipse(58,82,3,2,light)+ellipse(72,82,3,2,light);
 else if(shape==='monument')art+=rect(35,89,58,14,wall)+path(`M45 87L${48+seed%8} 30 65 11 84 31 85 88 65 100Z`,roof)+path('M65 12V98','none',wall,4)+path(`M64 41l${9+seed%6} 12-12 14-8-13Z`,light);
 else if(shape==='arcane')art+=rect(34,88,60,14,wall)+path('M37 88L31 47 41 30 46 80M82 80L87 30 98 47 92 88Z',roof)+ellipse(64,47,21,25,light)+ellipse(64,47,10,15,wall)+path('M45 47H83M64 23V72','none',roof,2);
 else if(shape==='factory')art+=rect(23,55,77,47,wall)+path('M18 56L39 35 61 48 80 31 105 54Z',roof)+rect(26,12,13,42,roof)+rect(88,22,12,30,roof)+rect(36,76,25,26,'#263932')+ellipse(83,75,13,13,roof)+ellipse(83,75,5,5,light)+path('M83 59V91M67 75H99','none',wall,4);
 else if(shape==='camp')art+=path('M17 102L59 31 106 101Z',roof)+path('M59 31L65 100H106Z',wall)+path('M46 101L59 66 74 101Z','#21352e')+path('M23 98V68M99 98V68M19 78H41M87 78H111','none',wall,5);
 else if(shape==='tower')art+=rect(42,40,45,61,wall)+rect(34,33,61,15,roof)+[36,57,78].map(x=>rect(x,22,13,15,roof)).join('')+rect(57,68,14,33,'#20332d')+path('M63 47L100 28','none',light,b.attackType==='Siege'?9:4)+ellipse(64,54,7,7,light);
 else {
 art+=rect(64-w/2,100-h,w,h,wall)+path(`M${57-w/2} ${102-h}L64 ${64-h} ${71+w/2} ${102-h}Z`,roof)+rect(55,78,18,23,'#24352e');
 if(shape==='temple')art+=rect(20,55,12,47,roof)+rect(96,55,12,47,roof)+path('M14 56L26 24 38 56M90 56L102 24 114 56Z',roof)+ellipse(64,59,8,10,light);
 if(b.race==='Bamboo Dominion')art+=path(`M17 ${101-h}Q64 ${116-h} 111 ${101-h}L98 ${93-h}Q64 ${104-h} 30 ${93-h}Z`,wall);
 }
 // Full architectural silhouettes, not a small randomized crest.
 if(custom)art=art.slice(0,foundation)+custom;
 else {
  const variant=ordinal%6,roofline=Math.floor(ordinal/6)%5;
  const annex=[
   rect(8,66,25,41,roof)+path('M5 66L20 43 36 66Z',wall),
   rect(89,51,29,55,roof)+path('M85 51L103 27 122 51Z',wall),
   path('M5 105V76Q20 49 35 76V105ZM93 105V76Q108 49 123 76V105Z',roof),
   path('M8 103L13 53 28 35 41 54 45 103Z',roof)+ellipse(27,61,8,12,light),
   rect(87,70,34,35,wall)+path('M83 70L104 50 125 70Z',roof)+rect(92,37,9,31,roof),
   rect(7,82,114,24,roof)+path('M7 82L29 64H100L121 82Z',wall)
  ][variant];
  // Raise or lower the central mass and add a distinct roof silhouette.
  const heights=[1,.82,1.08,.93,1.16],sy=heights[roofline];
  const core=art.slice(foundation),place=(x,y,sx,sy)=>`<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${core}</g>`;
  const layouts=[place(0,21,.78,.8*sy),place(32,15,.73,.86*sy),place(-1,32,.54,.7*sy)+place(63,32,.54,.7*sy),place(22,-3,.65,1.04*sy),place(-5,44,1.08,.6*sy),place(13,22,.8,.8*sy)+rect(9,99,110,9,roof)+rect(19,88,90,10,wall)];
  art=art.slice(0,foundation)+layouts[variant]+annex;
  const peaks=[path('M50 37L64 4 78 37Z',roof),ellipse(64,26,21,16,roof),path('M40 37V16H49V8H58V16H70V8H79V16H88V37Z',roof),path('M43 37L48 4 59 23 71 4 85 37Z',roof),path('M37 31Q64 1 91 31L83 39H45Z',roof)];
  art+=rect(56,32,16,42,wall)+peaks[roofline];
 }
 // Functional silhouettes for structures that share a faction roof or foundation.
 let landmark='';
 if(n==='Tiny Lookout Tower')landmark=path('M31 104L42 49H50L43 103ZM78 104L71 49H79L91 103Z',wall)+path('M42 59L81 93M77 57L41 94','none',wall,4)+rect(34,37,55,20,roof)+path('M27 38L60 15 96 38Z',roof)+rect(55,47,13,8,'#273c3a');
 if(n==='Bombard')landmark=ellipse(64,92,44,14,wall)+path('M34 86L44 52 84 46 100 83Z',roof)+path('M51 60L78 16 107 27 79 74Z',wall)+ellipse(92,22,16,9,roof)+ellipse(92,22,10,5,'#222e31')+ellipse(63,70,11,11,light);
 if(n==='Thunderhoof Ranch')landmark=rect(14,53,54,42,wall)+path('M6 55L39 27 78 55Z',roof)+rect(30,65,23,31,'#302c22')+path('M64 73L113 65V98L64 109ZM64 86L113 79','none',wall,5);
 if(n==='Spellsplitter Thunderhoof Ranch')landmark=path('M19 93L24 54 50 42 66 62 62 98Z',wall)+path('M17 57L49 24 73 60Z',roof)+path('M71 104L77 55 87 41 96 54 100 99Z',wall)+path('M86 57L65 32 68 15 82 32 93 4 101 26 114 15 109 39Z',light)+path('M57 90L115 79M58 103L114 92','none',roof,4);
 if(n==="Superior Brawlers' Hall")landmark=ellipse(64,81,52,25,wall)+ellipse(64,74,51,24,roof)+ellipse(64,73,35,13,'#3d3026')+path('M18 68L12 35 33 56M93 55L116 28 108 68Z','#ddc699')+path('M51 102V81H78V103Z',wall);
 if(n==='Magma Vent')landmark=path('M7 100L25 74 39 65 45 35 84 26 92 57 109 72 122 102Z','#634039')+ellipse(65,35,20,9,'#ffb74a')+path('M55 36Q35 20 50 6Q53 22 62 22Q72 12 68 2Q91 21 75 36Z','#f9873b')+path('M69 41L61 61 76 69 59 88 55 100','none','#ffb74a',6);
 if(n==='Rift of the Depths')landmark=path('M6 102L15 71 27 76 24 27 40 55 48 46 52 91ZM64 92L71 32 79 42 95 8 94 56 111 36 104 79 121 99Z',wall)+path('M40 98L62 59 59 71 81 51 69 82 86 79 68 103Z',light);
 if(n==='Eye of Blight')landmark=path('M34 104L43 73 55 63 55 40 71 40 74 66 91 81 99 104Z',wall)+path('M17 48Q60 2 111 45Q67 91 17 48Z',roof)+ellipse(64,46,17,18,light)+ellipse(64,45,5,14,'#202825');
 if(n==='Nameless One')landmark=ellipse(65,91,46,16,'#252a29')+path('M27 99Q46 67 24 50Q5 33 27 19Q17 38 38 44Q65 57 50 97ZM54 98Q83 67 67 44Q54 25 78 6Q66 29 87 43Q106 64 77 98ZM84 99Q108 89 99 71Q87 53 114 39Q103 54 115 68Q129 93 105 101Z',roof);
 if(n==='Arcane Wreckage')landmark=path('M10 97L28 64 45 93 54 50 72 76 89 59 119 94 92 106Z',wall)+path('M28 72L8 50 23 43 50 67ZM65 45L61 17 77 5 84 33ZM92 55L106 25 120 22 116 44Z',light)+ellipse(69,72,10,8,roof);
 if(n==="Snarer's Hut")landmark=path('M9 98L16 65 43 32 73 63 71 98Z',wall)+path('M6 67L42 20 80 69Z',roof)+rect(31,70,17,30,'#292c25')+path('M75 102V34L118 51V100M79 45L115 80M80 61L115 94M112 56L80 87M116 70L90 94','none',roof,4);
 if(n==='Stamina Totem')landmark=path('M38 105L52 88 54 35 76 33 80 86 92 104Z',wall)+path('M49 55L13 34 13 49 30 69 55 75H78L102 63 116 40 78 55Z',roof)+path('M50 39L39 18 57 26 66 8 73 26 91 16 79 42Z',light);
 if(n==='Dominion Siege Workshop')landmark=rect(12,67,99,33,wall)+path('M9 67L25 40 40 52 57 32 74 49 91 32 116 65Z',roof)+rect(25,73,46,25,'#302e27')+path('M72 83L94 56 117 60 101 91Z',roof)+ellipse(87,94,11,11,wall);
 if(n==='Seer Tent')landmark=path('M11 99L57 19 71 19 116 99Q64 110 11 99Z',roof)+path('M47 99L64 60 83 101Z','#312f27')+path('M53 29L72 6M74 29L56 8','none',wall,4)+ellipse(93,74,9,5,light);
 if(n==='Elder of Dozing')landmark=path('M13 98Q25 84 30 61Q42 38 73 42Q102 42 110 65L106 84 118 98 91 96 77 107 58 99 32 106Z',wall)+ellipse(50,45,35,18,roof)+ellipse(83,43,31,20,roof)+path('M30 68Q42 76 53 68M64 68Q78 76 88 67M56 88Q64 82 73 88','none','#303930',4);
 if(n==='Tranquility')landmark=ellipse(64,92,48,16,roof)+ellipse(64,88,38,12,light)+path('M25 88Q34 56 59 56Q52 39 65 18Q85 40 75 55Q103 50 108 79Q84 80 70 70Q62 91 40 91Z',roof)+ellipse(65,63,8,8,light);
 if(landmark)art=art.slice(0,foundation)+landmark;
 // Family-specific ornaments and unique masonry/crest distinguish every upgrade.
 if(/Wyrm|Drake|Wyvern|Fiend|Bone/.test(n+' '+unit))art+=path('M28 53L15 26 38 43M91 43L113 26 101 55Z',roof);
 if(/Grave|Tomb|Skull|Corpse|Death|Burial/.test(n+b.race))art+=ellipse(64,87,10,11,'#d2d5bd')+ellipse(60,85,2,3,wall)+ellipse(68,85,2,3,wall);
 // Regional construction details are shared across all building functions.
 switch(b.race){
  case 'Frostmark':
   // Thin snow deposits preserve each building's own outline and entrance.
   art+=path('M10 108Q24 99 39 106L44 111H9ZM88 110Q103 100 120 108L119 113H87Z','#f4f7f5','#a9cbd9');
   for(const x of [17,109])art+=path(`M${x} 79l3 10 3-10Z`,'#c7e9f4','#94bdcf',1);
   break;
  case 'Havoc':art+=path('M18 101L15 78 27 91M101 91L114 78 111 103Z',roof)+path('M47 109L57 99 64 110 73 100 80 109','none',light,3);break;
  case 'Blighted':art+=path('M18 103Q37 89 25 70M110 103Q93 84 104 69','none',wall,5)+ellipse(23,77,8,5,light)+ellipse(106,83,7,5,roof);break;
  case 'Dunefolk':art+=path('M31 70Q64 88 97 70L94 81Q64 95 34 81Z',roof)+path('M34 82L94 82','none',light,2);break;
  case 'Primordial':art+=path('M14 105L20 81 28 103ZM99 103L109 78 118 104Z',light);break;
  case 'Sunborn':art+=ellipse(64,81,8,8,light)+path('M64 67V64M64 95V98M50 81H47M78 81H81','none',light,2);break;
  case 'Realmguard':art+=path('M25 72L38 76 36 93 31 99 23 91Z',roof)+path('M31 77V93M25 84H37','none',light,2);break;
  case 'Clockwork':art+=ellipse(100,94,10,10,roof)+ellipse(100,94,4,4,light)+path('M100 81V107M87 94H113','none',wall,3);break;
  case 'Tidecallers':art+=path('M19 104Q31 88 43 103Q55 118 67 103Q79 88 92 103Q104 114 115 100','none',light,3);break;
  case 'Wildwood':art+=path('M19 105Q29 85 24 64M108 103Q97 86 106 63','none',roof,4)+ellipse(21,78,9,4,roof)+ellipse(109,83,9,4,roof);break;
  case 'Gloamkin':art+=path('M26 73Q5 89 27 102Q13 88 26 73Z',light);break;
  case 'Warclan':art+=path('M19 102L24 79 31 104M100 104L107 79 113 102Z','#ddd5b7')+path('M45 99L78 110M78 99L45 110','none',roof,3);break;
  case 'Bamboo Dominion':art+=path('M19 106V70M109 106V70M15 79H23M15 93H23M105 79H113M105 93H113','none',roof,3)+ellipse(98,68,6,9,light);break;
  case 'Gravebound':art+=path('M19 104L32 92M19 92L32 104M97 104L110 92M97 92L110 104','none','#d7dbcd',3);break;
 }
 for(let i=0;i<tier;i++)art+=rect(19+i*10,102,7,7,light);

 art+=`<g fill="${light}" stroke="#20312d" stroke-width="1">`;
 for(let i=0;i<8;i++){const height=3+((seed>>>(i*3))&7);art+=`<rect x="${39+i*6}" y="${108-height}" width="4" height="${height}"/>`;}
 art+='</g>'+path('M108 90V45','none',roof,2)+path(`M109 46L${120-seed%7} 52 109 62Z`,light);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${art}</svg>`;
 const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);buildingArtCache.set(key,url);return url;
}
