// Share one image per species and viewing angle across the entire army.
const frostAtlasPaths = {
  "Frostmark Builder": [
    "art/frostmark/frostmark-builder-east.webp",
    "art/frostmark/frostmark-builder-southeast.webp",
    "art/frostmark/frostmark-builder-south.webp",
    "art/frostmark/frostmark-builder-northeast.webp",
    "art/frostmark/frostmark-builder-north.webp"
  ],
  "Elder Yeti": [
    "art/frostmark/elder-yeti-east.webp",
    "art/frostmark/elder-yeti-southeast.webp",
    "art/frostmark/elder-yeti-south.webp",
    "art/frostmark/elder-yeti-northeast.webp",
    "art/frostmark/elder-yeti-north.webp"
  ],
  "Furious Rimegiant": [
    "art/frostmark/furious-rimegiant-east.webp",
    "art/frostmark/furious-rimegiant-southeast.webp",
    "art/frostmark/furious-rimegiant-south.webp",
    "art/frostmark/furious-rimegiant-northeast.webp",
    "art/frostmark/furious-rimegiant-north.webp"
  ],
  "Cobalt Drake": [
    "art/frostmark/cobalt-drake-east.webp",
    "art/frostmark/cobalt-drake-southeast.webp",
    "art/frostmark/cobalt-drake-south.webp",
    "art/frostmark/cobalt-drake-northeast.webp",
    "art/frostmark/cobalt-drake-north.webp"
  ],
  "Rime Wolf": [
    "art/frostmark/wolf-east.webp",
    "art/frostmark/wolf-southeast.webp",
    "art/frostmark/wolf-south.webp",
    "art/frostmark/wolf-northeast.webp",
    "art/frostmark/wolf-north.webp"
  ],
  "Rimegiant": [
    "art/frostmark/rimegiant-east.webp",
    "art/frostmark/rimegiant-southeast.webp",
    "art/frostmark/rimegiant-south.webp",
    "art/frostmark/rimegiant-northeast.webp",
    "art/frostmark/rimegiant-north.webp"
  ],
  "Snow Empress": [
    "art/frostmark/snow-empress-east.webp",
    "art/frostmark/snow-empress-southeast.webp",
    "art/frostmark/snow-empress-south.webp",
    "art/frostmark/snow-empress-northeast.webp",
    "art/frostmark/snow-empress-north.webp"
  ],
  "Snow Troll Dusk Priest": [
    "art/frostmark/snow-troll-dusk-priest-east.webp",
    "art/frostmark/snow-troll-dusk-priest-southeast.webp",
    "art/frostmark/snow-troll-dusk-priest-south.webp",
    "art/frostmark/snow-troll-dusk-priest-northeast.webp",
    "art/frostmark/snow-troll-dusk-priest-north.webp"
  ],
  "Snow Troll Hexdoctor": [
    "art/frostmark/snow-troll-hexdoctor-east.webp",
    "art/frostmark/snow-troll-hexdoctor-southeast.webp",
    "art/frostmark/snow-troll-hexdoctor-south.webp",
    "art/frostmark/snow-troll-hexdoctor-northeast.webp",
    "art/frostmark/snow-troll-hexdoctor-north.webp"
  ],
  "Tuskataur": [
    "art/frostmark/tuskataur-east.webp",
    "art/frostmark/tuskataur-southeast.webp",
    "art/frostmark/tuskataur-south.webp",
    "art/frostmark/tuskataur-northeast.webp",
    "art/frostmark/tuskataur-north.webp"
  ],
  "Snow Grizzly": [
    "art/frostmark/snow-grizzly-east.webp",
    "art/frostmark/snow-grizzly-southeast.webp",
    "art/frostmark/snow-grizzly-south.webp",
    "art/frostmark/snow-grizzly-northeast.webp",
    "art/frostmark/snow-grizzly-north.webp"
  ],
  "Yeti": [
    "art/frostmark/yeti-east.webp",
    "art/frostmark/yeti-southeast.webp",
    "art/frostmark/yeti-south.webp",
    "art/frostmark/yeti-northeast.webp",
    "art/frostmark/yeti-north.webp"
  ]
};
const frostViews=[0,1,2,1,0,3,4,3];
const loadedFrostSheets=new Map();
export function hasFrostSprites(def){return def?.race==='Frostmark'&&Object.hasOwn(frostAtlasPaths,def.name);}
function frostSheet(def,index){
 const path=frostAtlasPaths[def.name][index];
 if(!loadedFrostSheets.has(path)){const image=new Image();image.src=path;loadedFrostSheets.set(path,image);}
 return loadedFrostSheets.get(path);
}
export function frostSheetsReady(){for(const image of loadedFrostSheets.values())if(!image.complete)return false;return true;}
export function frostHeading(yaw){return (Math.round(yaw/(Math.PI/4))+8)%8;}
export function frostAttackDuration(u){
 return Math.min(u.visualHeavy?.52:.38,Math.max(.12,(u.def.cooldown||1)*.8));
}
export function frostPose(u,time){
 const attacking=time-(u.visualAttackAt??-Infinity),moving=time-(u.visualMoveAt??-Infinity)<.12;
 const direction=(u.visualAttackAt??-Infinity)>=(u.visualMoveAt??-Infinity)?u.visualAttackYaw:u.visualMoveYaw;
 const heading=frostHeading(direction??(u.team?Math.PI:0));
 const castAge=time-(u.visualCastAt??-Infinity);
 if(castAge>=0&&castAge<.52){
   return {heading:frostHeading(u.visualCastYaw??direction??(u.team?Math.PI:0)),frame:8+Math.min(3,Math.floor(castAge/.13))};
 }
 const duration=frostAttackDuration(u);
 if(attacking>=0&&attacking<duration){
   const phase=attacking/duration,frame=[8,9,10,11][Math.min(3,Math.floor(phase*4))];
   return {heading: frostHeading(u.visualAttackYaw??direction??0),frame,lunge:u.def.range>150?0:Math.sin(Math.PI*phase)*(u.visualHeavy ? .60 : .32)};
 }
 if(time-(u.visualHurtAt??-Infinity)<.15)return {heading,frame:3};
 if(time-(u.visualBornAt??-Infinity)<.20)return {heading,frame:2};
 if(u.def.name==='Cobalt Drake'&&!u.grounded&&!(u.stunnedUntil>time))return {heading,frame:4+Math.floor(time*7+u.id)%4};
 if(moving)return {heading,frame:4+Math.floor((u.visualTravel||0)/12+u.id)%4};
 const phase=(time*.8+u.id*.273)%1;
 return {heading,frame:u.visualInReach?2:(phase<.52?0:1)};
}
export function paintFrostUnit(c,def,x,y,r,pose,opacity=1){
 const img=frostSheet(def,frostViews[pose.heading]);if(!img.naturalWidth)return false;
 const size=img.naturalWidth/4,side=r*3.55,yaw=pose.heading*Math.PI/4,shift=(pose.lunge||0)*r;
 c.save();c.translate(x+Math.cos(yaw)*shift,y+Math.sin(yaw)*shift);c.globalAlpha*=opacity;
 if(pose.heading>=3&&pose.heading<=5)c.scale(-1,1);
 c.drawImage(img,(pose.frame%4)*size,Math.floor(pose.frame/4)*size,size,size,-side/2,-side*.74,side,side);
 c.restore();return true;
}
