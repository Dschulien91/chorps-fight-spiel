// Each row follows the named catalogue entry. Motifs are drawn at sprite scale.
const fieldKits = [
  'scar shard|greatblade banner|greatblade|furnace basalt|quills|emberjaw|ram|charm|bond',
  'bough basalt|bough curse|buds|bile|charm fang|furnace bolt|draught crest|draught crescent|brand hood|brand stride|furnace fuse',
  'arbalest emberjaw|arbalest|plume charm|plume|drain|sand quills|cudgel|cudgel crown|quills|blades|venom|sand',
  'basalt|embers|fork|wave|wind|basalt fault|embers twinfire|fork storm|wave mirror|wind|drop|wind|elements',
  'quiver|bolt|sabre|disc|sunray|sabre plume|quiver plume|fork pearl|fork embers',
  'sabre halo|bulwark|pike|maul|rockets|sabre banner|scope|bomb|sabre halo banner|scope hood|hexgun',
  'fists basalt|coil|nozzle|nozzle bomb|wrench|rockets fuse|saw|rockets feet|bomb|plating|fists|aerial|fuse bomb|mines|rockets plating|rotors',
  'brood venom|spikeshell|knives|jawguard plume|jawguard|trident|trident crown|conch|venom|wave crest|wave',
  'claws scar|bough pearl|claws|venom|brood silk|bough|venom crest|totem drain|totem|silk|bough buds|uproot|lens',
  'quiver halo|knives hood|ghostblade crown|ghostblade|bramble|pearl|disc|knives crescent|quiver|knives|bramble buds',
  'claws howl|icespear banner|icejaw|fang scar|icespear|snowcrown|frostrod crescent|frostrod bones|stampede|claws|claws frost',
  'axe|totem blood|pitch|bulwark|net bones|knuckles|mask|horn|axe banner|totem|ward|axe scar|net|knuckles scar|pike venom',
  'keg pitch|salvo|keg maul|chimes|bulwark keg|knuckles keg|disc jade|gourd|gourd spirit',
  'wail|stitches fists|icejaw bones|bones crown|skullrod brood|skullrod|plague|anchor plague|fang blood|fang crown|plague scar'
].flatMap(row=>row.split('|'));
export function drawFieldKit(u, form, figure, path, ellipse, bg, skin, metal, glow){
  const kits=fieldKits[u.id].split(' ');
  const iron='#aabac1', ivory='#ede0bd', wood='#885b40', fire='#ff9a45', ice='#99e3ff', poison='#acdc68';
  const p=(d,c=metal)=>path(d,c,'#192329',3);
  const l=(d,c=glow,w=5)=>path(d,'none',c,w);
  const e=ellipse;
  // Low-slung bodies: shoulders, feet and tail define the species before equipment.
  if(['boar','hyena','hound','wolf','toad','lizard'].includes(form)){
    if(form==='toad'){
      figure=p('M12 134Q5 108 41 93Q35 54 60 49Q70 26 90 43Q117 37 126 63Q147 72 144 95L125 107 144 136 111 140 94 124 68 137 40 128 17 144Z',metal)
        +p('M50 88Q88 63 132 74L140 88Q116 111 68 109Z',skin)+e(95,57,10,8,'#e5c04c')+e(98,57,3,7,bg)+l('M62 97Q100 105 133 88',bg,4);
    }else if(form==='lizard'){
      figure=p('M7 66Q6 119 61 99Q89 74 113 87L129 74 151 81 155 95 131 105 107 104 92 115 100 136 87 137 77 117 59 118 44 133 27 133 39 113Q4 116 7 66Z','#aa4d37')
        +p('M53 96L64 77 70 90 82 66 89 83 100 63 111 84 126 78 113 96Z',fire)+e(140,85,4,3,ivory);
    }else{
      const boar=form==='boar', wolf=form==='wolf';
      figure=p('M36 91L22 136 37 138 57 110 94 108 105 140 120 139 115 94Z',bg)
        +p(boar?'M7 92Q15 39 72 40Q111 34 126 76L149 86 147 107 125 109 108 102 97 125 91 144 77 142 79 114 53 114 41 140 26 140 28 108 16 108Z':'M7 79Q21 92 34 77L56 57 86 49 101 32 108 51 125 35 124 62 143 75 154 79 145 93 125 100 107 91 94 106 111 136 103 142 78 114 68 107 49 118 32 141 21 137 36 110 34 95Q15 114 7 79Z',skin)
        +p(boar?'M16 70L28 43 34 50 44 25 53 41 65 21 74 43 85 23 100 55 114 62 90 60 72 76 53 65 35 80Z':'M39 78L55 50 69 55 82 32 89 48 103 26 100 53 117 63 103 68 99 89 90 83 78 101 78 82 61 91 62 78Z',metal)
        +e(boar?123:126,boar?77:69,4,3,bg)
        +p(boar?'M127 98Q138 101 143 76Q151 106 127 113Z':'M135 89L142 87 136 100Z',ivory);
      if(!wolf&&!boar)figure+=l('M49 72l6 11m6-18 7 12m5-19 7 11',bg,6);
    }
  }
  if(['dragon','bonedragon','dragonrider','eel'].includes(form)){
    const membrane=form==='bonedragon'?'#56677a':metal;
    figure=p('M69 98Q48 50 12 24L19 58 8 78Q30 70 34 91Q47 78 52 106ZM83 93Q94 48 140 14L132 53 149 69Q126 65 123 86Q107 75 102 107Z',membrane)
      +l('M62 91L23 41 34 84M96 88L130 32 122 75',skin,3)
      +p('M7 127Q29 146 54 113Q62 96 74 85Q99 68 96 48L91 38 102 42 108 24 115 38 131 29 126 48 151 62 147 76 125 80 113 74Q113 96 98 111Q84 124 67 124Q37 155 11 141Z',skin)
      +p('M66 113Q89 103 102 79L110 91Q101 111 80 122Z',metal)+e(122,55,5,3,bg)+l('M127 69L146 68',bg,3);
    if(form==='bonedragon')figure+=l('M67 101l12 10m-4-19 12 10m-3-19 12 9m-2-19 12 8',ivory,6);
    if(form==='eel')figure+=p('M69 113Q49 96 32 98L48 117 31 127 62 128Z',glow);
    if(form==='dragonrider')figure+=p('M57 89L55 67 75 61 88 69 84 92 74 90 68 105 58 103Z',wood)+e(68,53,11,13,skin);
    if(u.name==='Verdant Wyrm')figure+=p('M64 86Q32 78 27 44Q52 45 64 86ZM96 67Q100 33 127 22Q127 46 96 67Z','#769c56');
  }
  if(form==='birdrider'||form==='harpy'){
    const elder=u.name==='Shrieker Mother';
    const wing=p(elder?'M76 103Q31 92 5 43L28 53 9 22 36 38 25 8Q56 26 73 59L86 88Z':'M76 103Q37 99 9 62L27 64 10 42 34 49 20 19Q53 32 73 59L86 88Z',metal)+l('M30 44L62 79M31 63L60 86',skin,4);
    figure=wing+'<g transform="translate(160 0) scale(-1 1)">'+wing+'</g>'
      +p('M39 139L56 107Q49 83 67 69Q79 60 91 62L100 46 117 48 125 58 141 62 131 75 119 71Q116 97 92 112L84 129 72 140 74 120 59 140Z',skin)
      +p('M119 56L141 62 137 74 129 80 129 69 118 67Z','#dab46b')+e(116,55,3,3,bg)+l('M95 106L104 119 113 115M77 117L83 131 94 128',ivory,4);
    if(form==='birdrider')figure+=p('M50 83L53 63 71 59 82 69 83 85 71 82 62 99 52 96Z',metal)+p('M53 53L57 40 68 35 79 45 76 58 65 65Z',skin)+l('M74 73Q99 82 117 66',wood,3);
    if(elder)figure+=p('M84 60L84 31 95 39 106 15 110 36 132 20 123 48 108 52Z','#a65946');
  }
  if(form==='bear'&&!u.name.includes('Seer')){
    figure=p('M10 111Q14 83 30 79Q34 49 64 42Q91 39 99 59Q110 40 123 47Q135 51 130 62L145 75 154 80 148 97 129 101 116 97 109 114 119 135 113 145 91 145 81 116 58 116 45 141 29 144 20 137 30 112Z',metal)
      +p('M35 83Q41 49 68 46L87 52 103 69 117 60 128 68 149 79 141 88 122 86 102 95 95 107 82 96 70 105 67 90 49 96Z',skin)+e(128,73,4,3,bg)+e(150,81,5,4,bg);
    if(u.name==='Elder Grizzly')figure+=p('M27 86L28 56 43 61 50 36 65 45 76 23 90 46 105 38 104 65 91 82 83 70 72 92 62 78 45 93Z','#c7b69b');
  }
  if(u.name==='Pestilence Carrier'){
    figure=p('M9 145L19 114Q8 76 35 56Q61 36 87 63L108 57 128 67 128 87 147 103 138 113 119 109 107 128 124 144 100 149 79 128 56 128 39 149Z',metal)
      +p('M72 70L91 53 112 53 124 67 119 84 138 97 119 100 100 88 88 105 73 99Z',skin)+e(113,69,5,3,bg);
    for(const [x,y,r] of [[36,65,16],[53,55,13],[61,75,10],[25,87,11]])figure+=e(x,y,r,r,'#6c7746')+e(x-3,y-3,r*.59,r*.59,poison);
  }
  if(form==='hyena'){
    figure=p('M25 150L31 109 51 87 68 77 93 83 113 96 130 147 100 139 84 150 62 134 49 151Z',metal)
      +p('M48 94L51 66 43 51 57 55 48 37 66 44 69 23 83 38 90 16 100 38 119 24 118 52 132 62 149 67 145 82 120 89 99 77 86 97 74 90 64 109Z',skin)
      +p('M49 84L43 59 55 63 49 47 64 53 59 33 77 42 75 23 87 40 82 55 70 69 65 90Z',bg)
      +e(119,57,4,3,bg)+l('M118 77L137 76',bg,3)+l('M49 113L79 129 112 99',wood,8);
  }
  if(form==='hydra'){
    figure=p('M17 140Q37 123 79 114Q117 103 143 130L154 145 126 141 97 152 64 144 31 152Z',metal);
    for(const [x,y,turn] of [[43,73,-17],[77,45,5],[107,76,22]]){
      figure+='<g transform="translate('+x+' '+y+') rotate('+turn+')">'+p('M-14 64Q8 34 -9 11L-17 5 -24 -14 -10 -12 -7 -27 3 -17 14 -21 12 -9 28 -2 32 8 21 15 9 13Q30 47 10 68Z',skin)+e(8,-3,4,3,bg)+p('M17 11L23 11 20 21Z',ivory)+'</g>';
    }
  }
  if(form==='rider'||form==='rhino'){
    figure=p('M8 98Q15 58 50 58L81 52Q103 45 121 66L134 79 154 72 146 101 126 112 115 107 113 140 99 141 96 115 61 113 51 142 35 141 37 108 19 116Z',metal)
      +p('M91 66L109 50 126 62 134 81 146 81 137 100 111 101 99 86Z',skin)+p('M127 89Q141 77 149 58Q152 91 135 101Z',ivory)+e(121,73,4,3,bg);
    if(form==='rider')figure+=p('M45 86L52 53 69 46 88 52 98 79 82 81 76 103 66 101 65 78Z',wood)+p('M52 41L41 32 56 34 62 23 77 22 87 34 98 27 89 45 77 54 62 53Z',skin)+l('M78 70Q106 89 132 86',wood,4);
  }
  const rod=(top,shaft=wood)=>l('M22 151L40 46',bg,10)+l('M22 151L40 46',shaft,6)+top;
  const tooth=p('M111 83Q129 97 138 75Q141 104 120 111Z',ivory);
  const spark=p('M41 12L20 46H32L24 66 53 32H40Z',glow);
  const ring=(x,y,r,c)=>e(x,y,r,r,bg)+e(x,y,r-4,r-4,c)+e(x,y,r*.48,r*.48,bg);
  const motifs={
    arbalest:()=>p('M22 132L110 74 119 78 47 141 29 149Z',wood)+l('M67 63Q118 66 141 115L74 71 132 111',iron,5)+l('M68 118L133 68',ivory,5),
    greatblade:()=>p('M18 150L37 112 22 104 27 97 42 101 72 22 93 7 91 38 56 108 71 115 65 124 50 119 32 156Z',iron)+l('M48 100L83 29',ivory,4),
    sabre:()=>p('M18 151L27 123 13 117 17 110 30 112Q38 58 69 26Q53 72 44 118L56 124 52 132 39 128 30 156Z',iron),
    axe:()=>rod(p('M19 17Q38 31 45 29L59 12Q82 50 53 69L45 52 28 55 10 68Q3 42 19 17Z',iron)),
    pike:()=>rod(p('M40 4L53 35 41 65 29 45Z',iron)),
    icespear:()=>rod(p('M49 3L56 39 38 67 30 43Z',ice),'#779bb5')+l('M99 152L134 28M114 151L146 49',ice,5),
    frostrod:()=>rod(p('M18 23L34 31 40 8 51 34 64 22 53 50 35 60Z',ice)),
    trident:()=>rod(p('M20 18L30 38 35 43 43 7 48 44 55 39 68 18 63 51 44 65 25 54Z',iron)),
    cudgel:()=>rod(p('M17 16Q39 1 59 19L54 59 31 76 18 62Z','#986c47')+l('M20 46L53 39',iron,8)),
    maul:()=>rod(p('M10 25L25 12 70 24 72 49 58 59 12 46Z',iron)+l('M27 18L24 47',ivory,5)),
    bulwark:()=>p('M7 70L39 53 67 69 62 113 39 145 12 123Z',metal)+p('M16 77L39 66 58 76 54 109 37 130 20 117Z',bg)+l('M39 71L36 122M20 89L55 84',skin,5),
    disc:()=>ring(40,104,30,iron)+p('M16 96L9 73 35 80 59 72 56 93 67 115 47 116 29 137 24 119 9 115Z',metal)+ring(39,103,13,glow),
    quiver:()=>p('M10 76L38 66 52 122 27 140Z',wood)+l('M19 83L10 44M27 79L22 33M35 75L36 43',ivory,4)+l('M9 53L14 61M20 42L26 51M34 49L39 58',glow,5),
    net:()=>rod(l('M40 49Q76 21 79 55Q75 93 37 84ZM47 45L72 69M38 58L61 80M67 40L42 75M77 49L53 83',ivory,4)),
    knives:()=>p('M13 65Q19 87 46 99L56 125 46 130 24 111Q11 98 13 65ZM118 127L110 117Q138 87 146 61Q157 95 118 127Z',iron),
    ghostblade:()=>rod(p('M32 55L34 33 56 5 56 33 43 63Z','#b0f7da'),iron),
    banner:()=>l('M124 139L121 17',wood,6)+p('M122 18L152 24 142 37 151 51 121 45Z',metal),
    quills:()=>p('M17 83L8 45 35 66 32 27 56 57 60 13 76 51 95 12 94 53 123 24 111 65Z',metal)+l('M37 59L35 41M65 46L62 31M97 45L111 32',ivory,3),
    blades:()=>p('M16 73L4 33 36 55 32 12 62 48 69 4 85 47 110 10 103 54 136 30 114 72Z',iron),
    bough:()=>rod(p('M38 64L15 43 10 21 26 36 33 34 31 13 42 33 58 19 72 12 60 39Z',wood)),
    bramble:()=>rod(l('M39 57Q8 34 24 15Q45 -1 58 24Q65 42 42 46',metal,8)+p('M19 29L8 21 24 21M40 14L48 3 51 17M58 37L73 31 58 45Z',skin)),
    uproot:()=>p('M15 147L37 68 13 42 31 46 16 15 43 39 54 9 58 45 80 28 65 61 48 73 36 145Z',wood)+p('M13 37Q1 17 18 9Q35 8 39 35ZM54 36Q61 5 87 12Q86 38 54 36Z','#74984c'),
    fists:()=>p('M5 115L14 87 46 83 60 104 50 136 23 143ZM104 123L101 91 126 75 146 85 153 110 135 134Z',metal)+l('M17 98L44 93M111 95L138 85',skin,6),
    claws:()=>p('M7 107Q27 100 48 119L53 135 35 129 33 150 25 131 18 147 15 127 6 136Z',skin)+p('M105 124L117 97 149 88 138 107 152 104 133 120 148 119 119 138Z',ivory),
    nozzle:()=>p('M21 126L80 91 103 66 124 69 133 88 101 103 43 142Z',iron)+p('M123 69L153 57 146 71 155 78 131 88Z',fire)+l('M38 134Q6 144 15 79',wood,9),
    rockets:()=>[0,1,2].map((v)=>p('M'+(7+v*13)+' 91v-46l6 -17 7 16v48Z',v===1?iron:metal)).join('')+l('M9 77H47',skin,7),
    scope:()=>p('M13 131L39 100 130 57 139 65 63 113 31 144Z',wood)+l('M49 104L147 56',iron,6)+l('M72 78L111 59',bg,9),
    hexgun:()=>p('M10 133L31 102 52 94 52 80 76 72 82 79 137 54 145 69 71 104 46 110 26 145Z',iron)+ring(65,89,11,'#c69be3'),
    bomb:()=>e(28,107,22,23,bg)+p('M20 83L23 73 36 75 37 87Z',iron)+l('M31 76Q38 58 47 70',fire,4),
    mines:()=>[0,1,2].map(i=>p('M'+(10+i*35)+' 131l5 -15 11 -5 12 8 3 12Z',iron)+e(23+i*35,115,4,3,fire)).join(''),
    wrench:()=>rod(p('M21 15L33 32 44 33 52 15Q70 43 43 57L30 54Q11 40 21 15Z',iron)),
    coil:()=>rod([26,37,48,59].map((y,i)=>e(40,y,8+i*3,5,glow)).join(''),iron),
    plating:()=>p('M18 95L52 76 109 82 141 103 129 122 44 120Z',iron)+l('M50 84L54 112M108 89L102 116',metal,5),
    aerial:()=>l('M39 94L27 26',iron,4)+e(26,24,5,5,glow),
    furnace:()=>p('M38 106L78 89 111 108 103 141 49 144Z',bg)+p('M49 130L54 113 65 119 74 98 83 118 95 109 99 130Z',fire)+l('M57 109L60 138M76 102V139M92 112L89 138',metal,5),
    keg:()=>p('M9 91Q26 75 46 88Q61 110 49 138Q30 148 12 135Q5 115 9 91Z',wood)+l('M9 99L50 94M9 126L52 122',iron,5)+e(31,110,6,6,ivory),
    gourd:()=>p('M23 80Q16 68 27 60Q39 56 43 66Q49 77 39 86Q57 92 56 111Q51 136 29 131Q6 126 12 103Q14 92 23 87Z','#dcaa62')+l('M22 84L43 80',metal,5),
    conch:()=>p('M8 120L21 93Q24 62 53 68Q82 76 71 99Q64 113 45 109L25 128Z','#efc6a2')+l('M31 100Q30 78 49 78Q66 79 60 94Q51 103 45 91',wood,4),
    skullrod:()=>rod(p('M17 29Q21 9 44 12Q66 16 61 38L51 48 47 59 29 57 26 45 17 41Z',ivory)+e(32,34,6,6,bg)+e(49,32,6,6,bg)),
    totem:()=>rod(p('M21 14L56 16 59 48 41 69 20 52Z',wood)+l('M25 27L37 32M52 26L43 33M29 44L47 44',glow,5)),
    chimes:()=>l('M9 43L60 31',wood,6)+[0,1,2].map(i=>l('M'+(17+i*17)+' 40v'+(35+i*7),ivory,5)).join(''),
    basalt:()=>p('M5 118L17 74 45 65 58 92 40 124ZM111 90L131 65 150 78 154 110 128 125Z','#686c70')+l('M19 88L39 77M127 85L141 79',skin,4),
    wave:()=>p('M14 122Q20 78 49 85Q37 93 41 106Q66 131 99 105Q121 90 135 96Q125 144 74 144Q39 144 14 122Z','#5bafc2')+l('M20 111Q31 82 45 88M58 130Q96 139 122 108','#c1ffff',5),
    venom:()=>p('M112 93Q116 97 114 106Q108 119 118 119Q128 118 122 105L121 93Z',poison)+e(129,125,4,6,poison),
    brood:()=>[0,1,2].map((i)=>e(23+i*13,121-i%2*10,10,13,'#c7c49e')+e(22+i*13,120-i%2*10,4,4,metal)).join(''),
    silk:()=>l('M11 55L45 70 25 104ZM13 58L26 82 40 72M25 63L34 78 23 92','#d1dedb',3),
    scar:()=>l('M91 61L75 82M97 64L83 83','#995947',4),
    halo:()=>ring(79,21,17,'#eed385'), crown:()=>p('M50 46L43 18 66 30 81 7 96 30 117 17 110 47Z',skin),
    crescent:()=>p('M30 19Q9 51 52 49Q29 68 14 46Q6 30 30 19Z',glow),
    plume:()=>p('M77 50Q68 18 109 5Q104 25 93 32L100 33Z',glow),
    fang:()=>tooth, emberjaw:()=>l('M114 88L128 92 143 83',fire,5),
    fork:()=>rod(spark), bolt:()=>p('M29 131L107 59 102 55 135 39 123 69 116 65 39 139Z',iron),
    pearl:()=>e(32,100,15,15,'#85d4bd')+e(28,95,5,5,ivory),
    bones:()=>l('M12 123L43 103M17 102L41 126',ivory,6),
    hood:()=>p('M48 70Q47 26 81 19Q108 27 112 60L83 43 63 49Z',bg),
    charm:()=>l('M28 55Q19 84 44 106',glow,4)+ring(27,56,12,glow),
    drain:()=>rod(p('M21 42Q17 21 37 10Q34 29 45 32L54 17Q69 43 42 56Z','#bd637d')),
    frost:()=>l('M42 102L51 94M110 100L123 90',ice,5),
    icejaw:()=>p('M117 86L125 82 123 102ZM130 82L140 77 135 98Z',ice),
    anchor:()=>rod(p('M24 40L39 44 44 28 51 32 46 48 62 52 63 39 70 48 67 65 43 63 17 52 15 34Z',iron)),
    wail:()=>p('M51 49L80 30 110 51 102 84 87 119 68 113 55 83Z','#e3e3d7')+e(81,89,11,20,bg)+l('M61 59L72 64M88 64L101 56',bg,6),
    plague:()=>[[38,100,10],[47,88,6],[33,84,5],[116,116,8]].map(([x,y,r])=>e(x,y,r,r,'#657746')+e(x-2,y-2,r*.5,r*.5,poison)).join(''),
    stitches:()=>l('M35 114Q69 125 117 93',bg,6)+l('M44 106l-4 16m20-15-3 17m19-19 2 15m12-20 4 15m10-24 6 16',ivory,4),
    bond:()=>l('M62 120Q96 155 132 111','#db9866',7)+ring(94,132,9,iron),
    sticks:()=>l('M14 138L45 58M20 145L55 74',wood,6),
    ram:()=>l('M64 47Q31 5 23 33Q17 65 42 62Q53 57 43 45M97 45Q127 4 137 29Q149 62 121 64Q111 56 120 45',ivory,8),
    embers:()=>p('M37 137Q15 112 35 82Q32 101 44 101Q64 75 55 43Q98 78 80 107Q101 103 109 77Q128 131 82 149Z',fire)+p('M58 139Q50 122 65 103Q61 119 74 119L85 101Q94 130 77 141Z',ivory),
    mirror:()=>p('M104 111Q112 86 134 89Q151 99 148 117L134 138 123 122 101 135Z','#8be4de')+l('M117 104l10 4 10-7',bg,3),
    sand:()=>l('M9 111Q28 87 57 101M5 121Q25 100 45 111M111 65Q135 59 149 73','#dcb879',6),
    buds:()=>[[28,41],[55,31],[62,45]].map(([x,y])=>p('M'+x+' '+y+'q-14 -3 -13 -18q14 1 13 18Z',skin)).join(''),
    lens:()=>rod(ring(40,37,22,skin)+e(40,37,11,11,'#9cd6d0')),
    foul:()=>tooth,
    horn:()=>p('M71 101Q88 73 86 42Q106 75 96 103Z',ivory),
    feet:()=>p('M8 152L14 123 38 96 51 104 32 132 31 143 45 147 46 154ZM111 102L123 95 145 123 150 149 119 152 118 143 130 139 128 129Z',iron),
    fuse:()=>l('M26 84Q9 63 24 54L27 47',wood,6)+p('M26 34L31 45 41 41 34 52 19 55 16 40 25 45Z',fire),
    snowcrown:()=>p('M46 50L41 19 60 34 64 10 77 29 85 2 93 33 109 12 107 37 123 25 112 52Z',ice),
    howl:()=>p('M61 88Q80 98 99 87L95 110Q78 131 63 110Z',bg)+p('M63 93L69 106 73 96M87 96L92 106 96 92Z',ivory),
    jawguard:()=>p('M49 82L65 96 79 100 99 96 112 80 103 110 82 124 60 114Z',metal)+l('M65 100L81 111 99 101',ivory,4),
    spikeshell:()=>p('M19 85L18 53 38 68 48 35 61 60 81 28 92 60 114 38 120 71 143 55 138 87Z',metal),
    twinfire:()=>p('M6 130Q2 106 21 79Q18 96 30 95L38 75Q46 112 25 131ZM113 119Q108 88 138 61Q130 88 143 83L151 71Q155 105 133 126Z',fire),
    sunray:()=>p('M112 12L118 26 134 20 126 37 143 44 122 48 122 65 109 52 97 65 101 46 85 41 104 35Z','#ffcf64'),
    mask:()=>p('M48 67L80 60 111 66 101 89 79 83 60 91Z',bg)+l('M58 74L71 76M90 75L102 70',glow,4),
    blood:()=>p('M17 107Q33 86 32 76Q60 106 46 122Q26 140 17 117Z','#aa4059'),
    ward:()=>rod(ring(39,39,20,glow)+p('M36 51L31 42 39 21 47 34Z',skin)),
    stride:()=>l('M17 120L35 93M9 113L24 86',glow,4),
    pitch:()=>p('M18 111L10 92 23 74 48 68 64 84 55 111 41 123Z','#493e35')+p('M21 88L17 70 26 75 38 49 42 71 52 66 50 82Z',fire),
    spirit:()=>p('M101 113Q112 106 113 88Q126 94 127 70Q148 87 138 104Q131 119 115 121L105 132Z','#9de4c5')
  };
  const aliases={
    shard:'blades',bond:'charm',curse:'drain',buds:'pearl',bile:'venom',draught:'gourd',crest:'plume',brand:'fork',stride:'hood',fuse:'bomb',ram:'fang',sand:'basalt',embers:'furnace',fault:'quills',twinfire:'emberjaw',storm:'coil',mirror:'pearl',drop:'pearl',elements:'fork',sunray:'bolt',jawguard:'plating',spikeshell:'quills',stampede:null,wind:null,saw:null,rotors:null,feet:'plating',howl:'fang',snowcrown:'crown',blood:'drain',pitch:'bomb',knuckles:'fists',mask:'hood',horn:'fang',ward:'frostrod',salvo:'rockets',jade:'pearl',spirit:'pearl',wail:'hood',stitches:'scar',anchor:'trident',plague:'venom'
  };
  if(u.name==='Ember Hyenakin'){
    // Birdstalker carries heavy broadheads and the flight feathers of its quarry.
    figure=p('M9 72L30 87 49 122 31 135 13 108Z',wood)
      +p('M13 94L5 41 16 20 23 41 20 94ZM26 90L26 33 37 9 45 34 33 91Z',iron)
      +l('M12 52L20 48M27 43L39 39',fire,5)+figure
      +p('M82 48Q58 37 54 14Q77 19 87 43ZM76 54Q44 52 38 29Q66 30 79 49Z','#c65a32');
  }
  return figure+kits.map(k=>motifs[k]?.()??motifs[aliases[k]]?.()??'').join('');
}
