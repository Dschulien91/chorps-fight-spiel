// Large, purpose-specific silhouettes for the Clockwork construction catalogue.
export function clockworkArchitecture(name,wall,roof,light){
 const p=(d,f=wall,w=2)=>`<path d="${d}" fill="${f}" stroke="#20312d" stroke-width="${w}" stroke-linejoin="round"/>`;
 const r=(x,y,w,h,f=wall)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${f}" stroke="#20312d" stroke-width="2"/>`;
 const e=(x,y,rx,ry,f=light)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="#20312d" stroke-width="2"/>`;
 const tank=(x,y,large=false)=>`<g transform="translate(${x} ${y}) scale(${large?1:.75})">${r(0,13,55,18,roof)+[8,22,37,49].map(x=>e(x,23,6,6,'#293a35')).join('')+r(10,0,28,17)+p('M31 7H70V13H31Z',roof)}</g>`;
 const shed=r(14,64,100,41)+p('M8 64L32 48H99L121 64Z',roof);
 const coil=(x,y,color=light)=>p(`M${x-6} ${y+58}V${y+12}H${x+6}V${y+58}Z`,roof)+[15,26,37,48].map(h=>e(x,y+h,14,4,wall)).join('')+e(x,y,13,10,color);
 const gear=(x,y,rad)=>p(Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,k=i%2?rad*.76:rad;return `${i?'L':'M'}${x+Math.cos(a)*k} ${y+Math.sin(a)*k}`;}).join('')+'Z',roof)+e(x,y,rad*.35,rad*.35,light);
 const robot=(x,y,large=false)=>`<g transform="translate(${x} ${y}) scale(${large?1:.75})">${r(14,25,32,42,roof)+r(16,4,28,24)+e(24,15,3,3)+e(36,15,3,3)+p('M14 33L2 38V64H10V44L14 43M46 33L58 38V64H50V44L46 43Z')+r(17,67,10,20)+r(34,67,10,20)}</g>`;
 const designs={
 'Airship Works':p('M11 107V67Q64 14 117 67V107H92V75Q64 47 36 75V107Z')+e(64,36,53,20,roof)+p('M18 34L4 23V45ZM109 34L124 23V45Z',wall)+r(49,51,31,13)+p('M41 24Q31 37 41 48M64 17V54M87 24Q97 37 87 48','none'),
 'Tank Works':shed+tank(27,74)+p('M19 68V102M108 68V102','none',3),
 'Storm Tank Works':r(16,70,96,35)+coil(27,20)+coil(97,20)+tank(34,76)+p('M34 20L60 31 53 43 91 21','none',4),
 'Ironclad Tank Works':p('M8 104V66L26 42H102L120 66V104Z',roof)+r(20,66,88,37,'#263b36')+tank(18,72,true)+p('M28 48H100M20 59H110','none',5),
 'Missile Tank Works':r(22,72,87,31)+tank(24,78)+[30,52,74].map(x=>p(`M${x} 66V28L${x+7} 12 ${x+14} 28V66Z`,roof)).join(''),
 'Bombship Works':r(23,72,82,33)+p('M18 71Q64 31 110 71Z',roof)+e(64,39,38,16)+p('M61 19V8H9V13H118V8H66V19','none',4)+[42,64,86].map(x=>p(`M${x-5} 47V60L${x} 68 ${x+5} 60V47Z`,roof)).join(''),
 'Munitions Depot':p('M13 105V54H78V105Z')+p('M6 54L27 32H67L86 54Z',roof)+[25,45,65,88,104].map((x,i)=>r(x,70+(i%2)*14,15,27,roof)).join('')+p('M30 61V43L36 35 42 43V61Z',light),
 'Blasting Lab':r(20,68,88,36)+p('M13 69L31 51H95L115 69Z',roof)+e(65,42,26,26,roof)+p('M67 18Q65 6 82 9','none',5)+p('M82 4L88 13 78 18 80 9Z',light)+e(64,42,10,12,light),
 'Power Coil Tower':r(36,87,57,19)+coil(64,22)+p('M15 89L32 62 21 53 42 28M110 89L95 62 106 53 86 28','none',4),
 'Automaton Works':r(13,90,101,17)+p('M18 94V32H107V94H98V42H28V94Z',roof)+robot(41,31),
 'Gilded Automaton Works':r(10,94,108,16)+robot(33,14,true)+p('M16 92V19H112V92M22 19L38 4H91L107 19','none',7)+p('M47 13L43 1 61 8 76 1 79 13Z','#ead188'),
 'Defense Hub':p('M20 108L26 70 44 61 48 27H81L85 61 103 70 110 108 87 99 77 74H53L43 99Z',roof)+r(44,40,40,28)+p('M48 27L64 9 80 27Z')+p('M18 64L40 58M88 58L115 64','none',9)+e(64,51,9,7),
 'Gunwright':r(18,75,94,30)+p('M13 75L38 56H92L118 75Z',roof)+p('M34 61L96 13 106 25 43 72Z',roof)+p('M29 26L42 19 66 53 55 62Z')+r(37,89,54,14,roof),
 'Sawmill':shed+gear(78,43,35)+p('M13 96L72 104 83 91 26 79Z',roof)+e(20,88,10,11,wall),
 'Minelayer Works':r(23,51,81,54)+p('M15 52L37 30H91L112 52Z',roof)+[24,49,74,99].map(x=>e(x,100,13,8,roof)+p(`M${x} 92V86M${x-8} 97L${x-13} 92M${x+8} 97L${x+13} 92`,'none',3)).join(''),
 'Dynamo Station':r(17,81,95,26)+gear(64,55,38)+p('M64 24V85M34 55H94','none',5)+e(64,55,14,14)+r(6,44,16,37,roof)+r(107,44,16,37,roof),
 'Azure Barrier Generator':r(23,91,82,15)+p('M22 92V33H33V84H95V33H106V92Z',roof)+e(64,51,29,37,'#79c9f1')+p('M64 23L83 39 79 65 64 80 49 65 45 39Z','#d0f1ff'),
 'Crimson Barrier Generator':r(16,93,96,15)+p('M22 94L15 36 29 14 39 85M89 85L99 14 113 36 106 94Z',roof)+p('M64 17L92 34 88 70 64 91 40 70 36 34Z','#bb425d')+p('M60 37H69V53H84V62H69V77H60V62H45V53H60Z','#ffd1d7'),
 'Missile Lab':r(14,76,99,31)+p('M18 76L29 60H104L117 76Z',roof)+p('M49 76V22L64 4 79 22V76Z')+p('M49 53L34 76H49M79 53L94 76H79Z',roof)+e(64,32,8,9,light),
 'Scrap Pile':p('M10 105L23 77 41 86 54 61 71 78 91 68 118 105Z',roof)+gear(39,85,19)+r(65,77,22,24)+p('M91 87L105 63 118 72 110 97Z')+p('M18 78L25 52 33 55 29 81Z')
 };
 return designs[name]||null;
}
