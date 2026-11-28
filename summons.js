// Explicit provisional values, approved by the user. No spreadsheet rows overwritten.
export const summonDefinitions={
 ghost:{name:'Ghost of Sorrow',hp:300,min:18,max:26,range:450,attackType:'Magic',armor:0,flying:true,speed:300},
 tentacle:{name:'Cage Tentacle',hp:200,min:12,max:18,range:150,attackType:'Normal',armor:2,speed:0,targets:'melee ground',lifetime:15},
 skeleton1:{name:'Raised Skeleton I',hp:180,min:10,max:14,range:100,attackType:'Normal',armor:1,speed:270},
 skeleton2:{name:'Raised Skeleton II',hp:360,min:22,max:30,range:100,attackType:'Normal',armor:3,speed:270},
 skeleton3:{name:'Raised Skeleton III',hp:600,min:38,max:50,range:100,attackType:'Normal',armor:5,speed:270}
};
export function summonDef(key,race){return {id:'summon-'+key,race,legendary:false,category:'Beschwörung',cooldown:1.5,regen:0,armorType:'Unarmored',mana:0,manaRegen:0,abilities:'Vorläufige Testwerte: siehe Gebäudedetails.',notes:'Vorläufige Testwerte',targets:'all',flying:false,...summonDefinitions[key]};}
export const provisionalDetails={
 'Altar of Ruination':'Testannahmen: Spätspiel ab Minute 10. Legendäre Gebäude: 5 % Aufnahmechance in die Zielauswahl; Burg: 2 %. Zuletzt getroffenes Gebäude wird mit 50 % bevorzugt. Zusätzlicher Schaden: 5/s für 20 s.',
 'Elder of Marvels':'Testwerte für nicht angegebene Wisp-Grundangriffe: 8–12 Magieschaden alle 1,5 s, Reichweite 400, Tempo 300. 50 HP, Flugstatus, Immunität gegen Zauberschaden und Todesexplosion stammen aus der Anleitung.',
 'Realm Chiller':'Testwerte für nicht angegebene Orb-Bewegung: 130 Karteneinheiten/s horizontal, seitliche Orbs ±80 vertikal, maximal 40 s Lebensdauer, Wirkungsradius 130.',
 'Tomes of Summoning':'Wählbarer Zauber über die Gebäudeauswahl. Testannahmen: Wellen im Abstand von 1 s, Radius 100 Karteneinheiten. Bei Downpour wird zwischen den zwei Varianten zufällig gewählt.',
 'Aether Generator':'Zielverknüpfung über die Gebäudeauswahl. Nur Gebäude mit Mana sind zulässig; höchstens ein Generator je Ziel. Die KI wählt automatisch.',
 'Dynamo Station':'Produktionsboni, Gebäuderüstung, Stilllegungsschutz, +25 % Turmschaden und 20 % kürzere Utility-Abklingzeit sind aktiv. Testdaten: Mana-Vorräte und Verbrauch der Zaubergebäude stehen im Testdaten-Verzeichnis.',
 'Mythic Totem':'Zauberwahl in der Gebäudeauswahl. Beim Bau wird eine freie Kategorie gewählt; eine bereits vorhandene Kategorie kann nicht erneut gewählt werden.',
 'Flurryveil Spring':'Winter’s Fury wird manuell ausgelöst: Gebäude auswählen, Ziel wählen und ein eigenes Schneefeld anklicken. Testannahme: Schneefelder bleiben bis zur Explosion erhalten.',
 
 'Arcane Wreckage':'Testwerte: alle 10 s einer von acht gleich wahrscheinlichen Effekten: 120 Zauberschaden; 3 s Betäubung; −4 Rüstung für 10 s; −40 % Lauftempo für 8 s; −30 % Angriffsschaden für 8 s; +50 % Angriffsabstand für 8 s; 20 Zauberschaden/s für 6 s; 80 Flächen-Zauberschaden im Radius 100 Karteneinheiten. Gleiche Effekte erneuern ihre Dauer und stapeln nicht.',
 'Nameless One':'Testwerte der Tentakel: 200 HP, 2 Rüstung, 12–18 Normal-Schaden alle 1,5 s, Reichweite 150, stationär, 15 s Lebensdauer. Sechs Tentakel bilden einen Ring von 45 Karteneinheiten. Bodeneinheiten innerhalb des Rings bleiben gefangen, solange mindestens drei Tentakel leben.',
 'Well of Anguish':'Ghost of Sorrow – Testwerte: fliegend, 300 HP, 0 Rüstung, 18–26 Magieschaden alle 1,5 s, Reichweite 450, Tempo 300. Erscheint am Ort eines durch Touch of Anguish getöteten Gegners. Ladungen können über die Gebäudebefehle gespeichert und freigesetzt werden.',
 'Skull Heap':'Testwerte: Leichen bleiben 30 s und werden beim Beschwören verbraucht. Stufe I: 180 HP, 1 Rüstung, 10–14 Schaden; Stufe II: 360 HP, 3 Rüstung, 22–30 Schaden. Jeweils Normal, Nahkampf 100, Angriff alle 1,5 s, Tempo 270. 90 % Stufe I, 10 % Stufe II.',
 'Skull Altar':'Testwerte: Leichen bleiben 30 s und werden verbraucht. Gleiche Chance auf Stufe II (360 HP, 3 Rüstung, 22–30 Schaden) oder III (600 HP, 5 Rüstung, 38–50 Schaden). Normal, Nahkampf 100, Angriff alle 1,5 s, Tempo 270.'
};
