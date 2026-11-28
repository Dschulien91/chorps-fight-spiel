// Provisional movement classification approved by the user, independent of targets.
export const flyingNames=new Set(['Cinder Wyrm','Abyssal Drake','Gloom Drake','Shrieker Mother','Shrieker','Shrieker Hag','Primal Of Gale','Greater Primal Of Gale','Lesser Primal Of Gale','Sunhawk Rider','Griffin Rider','Rotorcraft','Whirlwing','Winged Undertow Eel','Winged Eel','Verdant Wyrm','Valkyrie','Pixie Wyrmling','Cobalt Drake','Wyvern Lancer','Mist Ship','Rimebone Wyrm']);
export const isFlying=u=>u.flying??flyingNames.has(u.name);
export const isAirborne=(g,u)=>{
 if(!isFlying(u.def))return false;
 let hadGrounding=false;
 for(const key in u.statuses){
   const effect=u.statuses[key];
   if(effect.grounded){hadGrounding=true;if(effect.until>g.time)return false;}
 }
 return hadGrounding||!u.grounded;
};
export function attackProfile(def,target,time){
  if(target.invulnerable)return null;
  // The main objective is always attackable, including by air-only weapons.
  if(target.type==='castle')return def;
  const air=target.type==='unit'&&(time===undefined?isFlying(target.def)&&!target.grounded:isAirborne({time},target));
  const kind=target.type==='unit'?(air?'air':'ground'):'building';
  const valid=text=>text==='all'||text==='melee all'||text.includes(kind)||(kind==='building'&&text.includes('ground'));
  if(air&&/can't attack air/i.test(def.notes||''))return null;
  if(valid(def.targets||'all'))return def;
  if(!def.second)return null;
  const m=def.second.match(/([\d.]+)\/s (\w+), Reichweite (\d+|melee) (.+)/);
  if(m&&valid(m[4]))return {...def,min:Number(m[1])*def.cooldown,max:Number(m[1])*def.cooldown,attackType:m[2],range:m[3]==='melee'?30:Number(m[3])};
  return null;
}

export function unitAttackReach(range,scale=.28){
 return range>150?range*scale*1.7:Math.max(24,(range||0)*scale)+4;
}

export function acquisitionRange(def,scale=.28){
 const secondary=Number(def.second?.match(/Reichweite (\d+)/)?.[1]||0);
 return Math.max(220,unitAttackReach(Math.max(def.range||0,secondary),scale)+50);
}
