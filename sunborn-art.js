const sunbornImages = {
  "Bowman": "art/sunborn/bowman.webp",
  "Master Bowman": "art/sunborn/master-bowman.webp",
  "Sanguine Reaver": "art/sunborn/sanguine-reaver.webp",
  "Elder Swordsage": "art/sunborn/elder-swordsage.webp",
  "Spellweaver": "art/sunborn/spellweaver.webp",
  "Magus": "art/sunborn/magus.webp",
  "Bolt Thrower": "art/sunborn/bolt-thrower.webp",
  "Swordsage": "art/sunborn/swordsage.webp",
  "Sunhawk Rider": "art/sunborn/sunhawk-rider.webp",
  "Mystic Tower": "art/sunborn/mystic-tower.webp",
  "Bow Yard": "art/sunborn/bow-yard.webp",
  "Bowman Tower": "art/sunborn/bowman-tower.webp",
  "Sunborn War College": "art/sunborn/sunborn-war-college.webp",
  "City of Sorcery": "art/sunborn/city-of-sorcery.webp",
  "Sunhawk Portal": "art/sunborn/sunhawk-portal.webp",
  "Gilded Shrine of Law": "art/sunborn/gilded-shrine-of-law.webp",
  "Hall of Glory": "art/sunborn/hall-of-glory.webp",
  "Hall of the Elders": "art/sunborn/hall-of-the-elders.webp",
  "Sunborn Siege Works": "art/sunborn/sunborn-siege-works.webp",
  "Obelisk of Radiance": "art/sunborn/obelisk-of-radiance.webp",
  "Academy of Spellcraft": "art/sunborn/academy-of-spellcraft.webp",
  "Tower of Highest Sorcery": "art/sunborn/tower-of-highest-sorcery.webp"
};
export function sunbornArt(def){return def?.race==='Sunborn'&&Object.hasOwn(sunbornImages,def.name)?sunbornImages[def.name]:undefined;}

