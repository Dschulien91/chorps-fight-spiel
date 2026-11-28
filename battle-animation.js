import {tideWeapon} from './tide-art.js';
import {drawTideTrail} from './tide-effects.js';
import {drawBlightedTrail} from './blighted-effects.js';
import {blightedWeapon} from './blighted-art.js';
import {bambooWeapon} from './bamboo-art.js';
import {drawBambooTrail} from './bamboo-effects.js';
import { projectilePlacement, projectileReleaseDelay } from './projectile-art.js';
import {clockworkWeapon,drawClockworkTrail,drawClockworkPulse} from './clockwork-effects.js';
import {havocWeapon,drawHavocTrail} from './havoc-effects.js';
import { sunbornWeapon, drawSunbornTrail } from './sunborn-effects.js';
import { abilityMotifs, abilityTheme } from './ability-art.js';

const weaponStyles = {
  Pierce: {color:'#c5cbd0',speed:1150,width:1.7,length:19},
  Magic: {color:'#589fff',speed:360,width:5,length:24},
  Spells: {color:'#87ceff',speed:410,width:4,length:20},
  Siege: {color:'#ffaf62',speed:510,width:6,length:11},
  Chaos: {color:'#f16d97',speed:570,width:4,length:22},
  Hero: {color:'#ffdc70',speed:780,width:3,length:19},
  Normal: {color:'#dfc79b',speed:820,width:2.6,length:14}
};
export function weaponEffect(source,target,attackType,ranged=true,game){
  const clockwork=clockworkWeapon(source.def);
 ranged||=clockwork==='Fire Jet';
 const style=weaponStyles[attackType]||weaponStyles.Normal;
  const distance=Math.hypot(target.x-source.x,target.y-source.y);
  const life=ranged?Math.min(.95,Math.max(50,distance)/style.speed+.055):.22;
  const delay=ranged?projectileReleaseDelay(source):0;
  const placement=ranged?projectilePlacement(source,target,game,delay):{};
  return {...placement,type:ranged?'shot':'slash',attackType,spell:tideWeapon(source.def)||blightedWeapon(source.def)||bambooWeapon(source.def)||clockwork||sunbornWeapon(source.def)||havocWeapon(source.def),sourceId:source.id,targetId:target.id,end:target.type==='castle'?{type:'castle'}:undefined,x:source.x,y:source.y,tx:target.x,ty:target.y,team:source.team,life:life+delay,maxLife:life};
}
function fxStroke(c,points,color,width){
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function fxDot(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}
export function drawWeapon(c,e){
  const style=weaponStyles[e.attackType]||weaponStyles.Normal;
  const p=Math.max(0,Math.min(1,1-e.life/e.maxLife)),dx=e.tx-e.x,dy=e.ty-e.y;
  if(e.spell&&(drawTideTrail(c,e,p)||drawBlightedTrail(c,e,p)||drawBambooTrail(c,e,p)||drawClockworkTrail(c,e,p)||drawSunbornTrail(c,e,p)||drawHavocTrail(c,e,p)))return;
 if(e.type==='slash'&&drawClockworkPulse(c,e.spell,e.tx,e.ty,p))return;
  c.save();c.lineCap='round';
  if(e.type==='slash'){
    c.translate(e.tx,e.ty);c.rotate(Math.atan2(dy,dx));
    c.globalAlpha=Math.sin(Math.PI*p)*.85+.1;
    if(e.attackType==='Pierce'){
      const tip=-19+19*Math.sin(Math.PI*p);
      fxStroke(c,[[tip-16,0],[tip,0]],style.color,2);
    }else{
      c.rotate(-1.2+2.2*p);c.beginPath();c.arc(-12,0,16,-.65,.65);c.strokeStyle=style.color;c.lineWidth=style.width+1;c.stroke();
    }
  }else{
    const arc=e.attackType==='Siege'?Math.min(35,Math.hypot(dx,dy)*.15):0;
    c.translate(e.x+dx*p,e.y+dy*p-4*arc*p*(1-p));c.rotate(Math.atan2(dy-4*arc*(1-2*p),dx));
    const tail=Math.min(style.length,Math.hypot(dx,dy)*p);
    fxStroke(c,[[-tail,0],[0,0]],style.color,style.width);
    if(e.attackType==='Pierce'){
      fxStroke(c,[[-4,-1.6],[0,0],[-4,1.6]],'#dfe3e6',1.3);
    }else if(e.attackType==='Magic'||e.attackType==='Spells'){
      fxDot(c,0,0,8,'#509fff44');fxDot(c,0,0,4.6,style.color);fxDot(c,1,-1,2,'#e2f5ff');
    }else if(e.attackType==='Siege'){
      fxDot(c,0,0,5,'#454956');fxDot(c,-2,-2,1.5,'#e2bb8d');
    }else if(e.attackType==='Chaos'){
      fxStroke(c,[[-tail,-2],[-tail*.6,3],[-tail*.3,-3],[0,0]],'#ffcedf',1.5);
    }else if(e.attackType==='Hero'){
      fxStroke(c,[[-8,-3],[0,0],[-8,3]],'#fff3bd',2);
    }
  }
  c.restore();
}
const fxColors={heal:'#87ffc0',frost:'#b0edff',lightning:'#c6b0ff',poison:'#a7d656',fire:'#ff994e',shield:'#8ecbff',skull:'#a4d3bf',summon:'#cb9aff',wings:'#bfebef',eye:'#ed92e1',root:'#a6c47e',wave:'#79dce8',blast:'#ffb574',gear:'#e5c088',speed:'#e9e290',arrows:'#d7dce4',sword:'#ffe8bc',aura:'#c2b3ff'};
export function zoneTint(zone){
 const theme=zone.owner!==undefined?'frost':abilityTheme(zone.visualName||zone.source?.def?.name||'');
 return fxColors[theme]||fxColors.aura;
}
const glyphPaths=new Map();
export function drawAbilityPulse(c,theme,x,y,p){
  const color=fxColors[theme]||fxColors.aura;
  c.save();c.translate(x,y);c.globalAlpha=Math.max(0,1-p);
  if(theme==='lightning'){
    fxStroke(c,[[-4,-32+p*9],[4,-23],[-2,-18],[5,-13],[0,0]],color,2.4);
  }else if(theme==='heal'||theme==='fire'||theme==='poison'){
    for(let i=0;i<4;i++){
      const px=Math.cos(i*2+p*3)*(6+7*p),py=-p*22-i*2;
      if(theme==='fire')fxStroke(c,[[px,py+8],[px+2,py+4],[px,py]],color,3);
      else if(theme==='heal'){fxStroke(c,[[px-3,py],[px+3,py]],color,1.8);fxStroke(c,[[px,py-3],[px,py+3]],color,1.8);}
      else fxDot(c,px,py,1.5+2*p,color);
    }
  }else if(theme==='frost'||theme==='blast'){
    for(let i=0;i<6;i++){c.rotate(Math.PI/3);const r=4+16*p;fxStroke(c,[[r,0],[r+6,0]],color,2);if(theme==='frost')fxStroke(c,[[r+2,-3],[r+5,0],[r+2,3]],color,1.4);}
  }else{
    c.translate(0,-6-8*p);const size=.37+.16*p;c.scale(size,size);c.translate(-32,-32);
    if(!glyphPaths.has(theme))glyphPaths.set(theme,new Path2D(abilityMotifs[theme]||abilityMotifs.aura));
    c.strokeStyle=color;c.lineWidth=3.4;c.lineJoin='round';c.stroke(glyphPaths.get(theme));
  }
  c.restore();
}


export function drawSpellTrail(c,e,p){
  const dx=e.tx-e.x,dy=e.ty-e.y;
  const x=e.x+p*dx,y=e.y+p*dy,color=fxColors[e.theme]||e.color;
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
  const tail=Math.min(22,Math.hypot(dx,dy)*p);
  if(e.theme==='lightning'){
    fxStroke(c,[[-tail,0],[-tail*.7,-4],[-tail*.4,3],[0,0]],color,2);
  }else if(e.theme==='frost'){
    fxStroke(c,[[-tail,0],[-4,-3],[0,0],[-4,3],[-tail,0]],color,1.8);
  }else{
    fxStroke(c,[[-tail,0],[0,0]],color,e.theme==='arrows'?1.5:3);
    if(e.theme!=='arrows')fxDot(c,0,0,3.5,color);
  }
  c.restore();
}
