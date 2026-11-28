import {tideArtwork} from './tide-art.js';
import {blightedArtwork} from './blighted-art.js';
import {bambooArtwork} from './bamboo-art.js';
import {DATA} from './data.js';
import {frostmarkArt} from './frostmark-art.js';
import {sunbornArt} from './sunborn-art.js';
import {clockworkArtwork} from './clockwork-art.js';
import {havocArt} from './havoc-art.js';
import {hasUnitSprites} from './unit-sprites.js';

export const factionArtwork=def=>blightedArtwork(def)||tideArtwork(def)||bambooArtwork(def)||clockworkArtwork(def)||havocArt(def)||sunbornArt(def)||frostmarkArt(def);

// Include upgrades and require both a portrait and an atlas for each unit.
const completeArtRaces=Object.freeze(DATA.races.filter(race=>{
 const units=DATA.units.filter(def=>def.race===race);
 const buildings=DATA.buildings.filter(def=>def.race===race);
 return units.length&&buildings.length&&units.every(def=>factionArtwork(def)&&hasUnitSprites(def))
   &&buildings.every(factionArtwork);
}));
export function availableRaces(finishedArtOnly){
 return finishedArtOnly?completeArtRaces:DATA.races;
}
