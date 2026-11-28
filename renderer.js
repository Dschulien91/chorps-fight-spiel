import {hasTideSprites,tideScale} from './tide-art.js';
import {drawTideWall} from './tide-effects.js';
import {blightedScale,blightedSprites} from './blighted-art.js';
import {bambooSprites,bambooScale} from './bamboo-art.js';
import {drawBambooTrail} from './bamboo-effects.js';
import {mapWidth,courtyardX,courtWalls,courtRampLength,unitGroundScale} from './map-size.js';
import {paintKeepOutcrops,paintCourtRim,paintRoadImpact,paintBrokenCart,paintSiegeWreck,paintLaneRamp,paintTerraceFace,paintRampart,paintRiverCrossing,loadScenery,terrainMaterial,paintMeadow,paintWoodland,paintKeep} from './battlefield-art.js';
import {hasUnitSprites,hasSunbornSprites,unitPose,unitDeathPose,paintUnitSprite,unitSheetsReady,sunbornSpriteScale} from './unit-sprites.js';
import {factionArtwork} from './faction-art.js';
import {hasClockworkSprites,clockworkScale} from './clockwork-art.js';
import {hasHavocSprites,havocSpriteScale} from './havoc-art.js';
import {drawClockworkMine} from './clockwork-effects.js';
import {drawHavocPulse} from './havoc-effects.js';
import {drawNamedPulse} from './spell-art.js';
import { paintedProjectile } from './projectile-art.js';
import { drawWeapon, zoneTint } from './battle-animation.js';
import {productionPeriod} from './production.js';
import {drawCommanderMarkers,unitSelectionColor} from './commander-ui.js';
import { buildingArtwork } from './building-art.js';
import { unitPortrait, unitVisualRadius } from './unit-art.js';
import { DATA } from './data.js';
import { drawCombatEffect, drawIceShell, drawUnitStates } from './combat-visuals.js';
import { isFlying } from './flight.js';
import { WORLD, ROAD_ROUTES, MAP_ROUTES, allCells, cellAt, COLORS } from './engine.js';

export const glyphFor = b => b.legendary?'✦':b.unitName?(b.attackType==='Siege'?'♜':'⌂'):b.attackType?'♜':'◇';
const buildingSpriteCache=new Map();
function buildingSprite(def){const key=def.race+'|'+def.name+'|'+def.id;if(!buildingSpriteCache.has(key)){const img=new Image();img.src=buildingArtwork(def);buildingSpriteCache.set(key,img);}return buildingSpriteCache.get(key);}
const unitSpriteCache=new Map();
function unitSprite(def){
 const key=def.race+'|'+def.id+'|'+def.name;
 if(!unitSpriteCache.has(key)){const img=new Image();img.src=unitPortrait(def,DATA.buildings,true);unitSpriteCache.set(key,{img,radius:unitVisualRadius(def)});}
 return unitSpriteCache.get(key);
}
const TAU=Math.PI*2;
function path(ctx,points){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));}
function roundRect(c,x,y,w,h,r,fill,stroke){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
function circle(c,x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
function line(c,x,y,tx,ty,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.stroke();}
function text(c,str,x,y,size=20,color='#b6bea0',align='center',font='Segoe UI'){c.font=`${size}px ${font}`;c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y);}

// Static terrain is baked once, so trees, water and masonry have no per-frame cost.
function paintBorderWoods(c,map,w,h,left,top,right,bottom){
  // The same world-space cells straddle the playable boundary in both renders.
  for(let row=Math.floor((top-130)/91);row<=Math.ceil((bottom+130)/91);row++){
    for(let col=Math.floor((left-130)/105);col<=Math.ceil((right+130)/105);col++){
      const hash=(salt)=>{let n=Math.imul(col+salt,374761393)^Math.imul(row,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
      const x=(col+hash(1))*105,y=(row+hash(2))*91;
      if(x>0&&x<w&&y>0&&y<h){
        if(map!=='courts')continue;
        const outfield=x>1820&&x<w-1820;
        if(!(outfield&&(y<420||y>h-420||(y>930&&y<h-930)))&&!(y<40||y>h-40))continue;
      }
      const density=.45+.24*Math.sin(x/290+Math.cos(y/420))+.12*Math.cos(y/180);
      if(hash(3)>density)continue;
      const k=hash(4);paintWoodland(c,k<.10?2:k<.40?1:0,x,y,42+hash(5)*82);
    }
  }
}
function drawCourtyards(c,rand){
  const w=mapWidth('courts'),{height:h,roadWidth}=WORLD, routes=MAP_ROUTES.courts;
  const laneY=routes.north.find(p=>p.x===WORLD.exit).y;
  const greens=['#43633e','#537547','#365b39','#597443'];
  const pond=(x,y,rx,ry)=>{
    if(paintWoodland(c,5,x,y+ry*.50,rx*2,ry*2))return;
    const shore=Array.from({length:52},(_,i)=>{const a=i*Math.PI/26,r=1+.095*Math.sin(3*a+.8)+.065*Math.cos(5*a);return [x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r];});
    path(c,shore);c.closePath();c.lineWidth=24;c.strokeStyle='#69764d';c.stroke();c.fillStyle='#608f7c';c.fill();
    c.save();c.clip();const deep=c.createRadialGradient(x-40,y+12,12,x,y,rx);deep.addColorStop(0,'#31536c');deep.addColorStop(.65,'#427686');deep.addColorStop(1,'#79a290');c.fillStyle=deep;c.fillRect(x-rx*1.3,y-ry*1.3,rx*2.6,ry*2.6);
    for(let i=0;i<55;i++){const px=x+(rand()*2-1)*rx,py=y+(rand()*2-1)*ry;line(c,px,py,px+8+rand()*21,py,'#c4ded029',2);}c.restore();
  };
  function wall(x1,y1,x2,y2){
    if(paintRampart(c,x1,y1,x2,y2,x1>w/2))return;
    const len=Math.hypot(x2-x1,y2-y1),n=Math.ceil(len/68);
    line(c,x1+8,y1+14,x2+8,y2+14,'#253c2a88',31);line(c,x1,y1,x2,y2,'#4b4e40',29);line(c,x1,y1-4,x2,y2-4,'#ada88c',21);
    for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,y=y1+(y2-y1)*i/n;roundRect(c,x-10,y-14,20,19,2,'#d4c8a4','#797861');}
  }
  c.fillStyle='#60784a';c.fillRect(0,0,w,h);paintMeadow(c,w,h);
  for(let i=0;i<12000;i++){const x=rand()*w,y=rand()*h;c.fillStyle=i%2?'#a7b16a26':'#334e382e';c.fillRect(x,y,2+rand()*12,2+rand()*7);}
  const valleyTint='#182d3a40';
  c.fillStyle=valleyTint;c.fillRect(0,0,w,h);
  // Restore the warmer meadow strictly inside the outer walls.
  for(const side of [0,1]){
    const outer=courtyardX(courtWalls[1]),inner=courtyardX(courtWalls[0]);
    c.save();c.beginPath();c.rect(side?w-outer:45,66,outer-45,h-132);c.clip();
    c.fillStyle='#60784a';c.fillRect(0,0,w,h);paintMeadow(c,w,h);
    c.fillStyle='#9dbb5b22';c.fillRect(side?w-inner:45,66,inner-45,h-132);c.restore();
  }
  for(const wall of courtWalls)for(const direction of [1,-1]){
    const x=direction===1?courtyardX(wall):w-courtyardX(wall);
    const gap=roadWidth/2-4;
    for(const [a,b] of [[66,laneY-gap],[laneY+gap,h-laneY-gap],[h-laneY+gap,h-66]])paintTerraceFace(c,x,a,b,direction,a!==66,b!==h-66);
  }
  // Wild margins and the three enclosed groves leave each team's building ground clear.
  paintBorderWoods(c,'courts',w,h,0,0,w,h);
  pond(courtyardX(3250),218,300,126);pond(courtyardX(3890),1102,156,74);pond(courtyardX(4150),2016,320,105);
  for(const [x,y] of [[3180,252],[3830,298],[3530,1150],[4420,2090]])paintWoodland(c,4,courtyardX(x),y,110);
  for(const [x,y] of [[2430,350],[4960,1880]])paintWoodland(c,3,courtyardX(x),y,125);
  for(const team of [0,1]){
    const fx=x=>team?w-courtyardX(x):courtyardX(x);
    for(const [a,b,height] of [[45,1900,56],[1900,2770,33]]){
      const left=Math.min(fx(a),fx(b)),right=Math.max(fx(a),fx(b));
      paintCourtRim(c,left,right,h-66,height);paintCourtRim(c,left,right,66,-height*.44);
    }
    paintTerraceFace(c,fx(45),66,h-66,team?1:-1,false,false);
  }
  paintKeepOutcrops(c,w,h);
  for(const team of [0,1]){
    const fx=x=>team?w-courtyardX(x):courtyardX(x);
    for(const side of [0,1]){
      const fy=y=>side?h-y:y;
      // The outer parapet and the perpendicular garden partitions frame each lane.
      wall(fx(45),fy(66),fx(2840),fy(66));wall(fx(45),fy(66),fx(45),fy(545));
      for(const x of courtWalls)wall(fx(x),fy(66),fx(x),fy(laneY-170));
      if(!side)for(const x of courtWalls)wall(fx(x),laneY+170,fx(x),h-laneY-170);
    }
  }
  c.lineJoin='round';c.lineCap='round';
  for(const [thickness,color] of [[roadWidth,'#48573b'],[roadWidth-9,'#8b8668'],[roadWidth-27,terrainMaterial(c,'paving',.56)||'#a39a76']]){
    for(const points of Object.values(routes)){path(c,points.map(p=>[p.x,p.y]));c.lineWidth=thickness;c.strokeStyle=color;c.stroke();}
  }
  for(const points of Object.values(routes))for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    for(let j=0;j<len/5;j++){const t=rand(),off=(rand()-.5)*(roadWidth-35),x=a.x+dx*t-dy/len*off,y=a.y+dy*t+dx/len*off;line(c,x,y,x+4+rand()*6,y+2,'#665f433b',3);}
  }
  for(const wall of courtWalls)for(const direction of [1,-1]){
    const foot=direction===1?courtyardX(wall):w-courtyardX(wall);
    for(const y of [laneY,h-laneY])paintLaneRamp(c,foot,y,direction,courtRampLength,roadWidth);
  }
  for(let j=0;j<180;j++){
    const x=courtyardX(2770)+rand()*(w-2*courtyardX(2770));
    const edge=(j%2?laneY:h-laneY)+(j%4<2?1:-1)*(roadWidth/2+rand()*7-4);
    c.fillStyle=j%3?'#79765a':'#96916c';
    c.beginPath();c.ellipse(x,edge,2+rand()*4,1+rand()*2,rand(),0,Math.PI*2);c.fill();
  }
  // Scattered potholes and loose setts grow more frequent near the battlefront.
  for(let i=0;i<22;i++){
    const x=w/2+(rand()-.5)*(i<17?1950:3080),y=(i%2?laneY:h-laneY)+(rand()-.5)*(roadWidth-42);
    if(Math.abs(x-w/2)<275)continue;
    const radius=6+rand()*12;
    c.save();c.translate(x,y);c.rotate(rand()*2);c.beginPath();
    for(let k=0;k<8;k++){const a=k*Math.PI/4,r=radius*(.6+rand()*.45),px=Math.cos(a)*r,py=Math.sin(a)*r*.5;k?c.lineTo(px,py):c.moveTo(px,py);}
    c.closePath();c.fillStyle='#584d39a8';c.fill();c.strokeStyle='#a69676';c.lineWidth=1.3;c.stroke();
    for(let j=0;j<3;j++){const px=rand()*radius,py=rand()*5;c.fillStyle=j%2?'#81765d':'#b0a083';c.fillRect(px,py,3+rand()*4,3);}
    c.restore();
  }
  paintSiegeWreck(c,w/2-440,h-laneY+roadWidth/2+62,120);
  paintRoadImpact(c,w/2+560,laneY+77,78,352);
  paintBrokenCart(c,w/2+670,laneY+roadWidth/2+19);
  paintRoadImpact(c,w/2-810,h-laneY-68,37,191);
  for(const team of [0,1]){
    const fx=x=>team?w-x:x;
    paintRoadImpact(c,fx(team?2550:2390),laneY+(team?-71:84),31,271+team);
    paintRoadImpact(c,fx(team?2210:2870),h-laneY-93,19,394+team);
  }
  paintRiverCrossing(c,w,h,laneY,routes.south.find(p=>p.x===WORLD.exit).y,rand);
}

const bakedMapTiles=true;
export class Renderer {
  get worldWidth(){return mapWidth(this.map);}
  constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.camera={x:this.worldWidth/2,y:WORLD.height/2,zoom:1};this.drag=null;this.pointer=null;this.map="classic";this.terrain=this.createTerrain();this.fog=document.createElement('canvas');this.fog.width=this.worldWidth/4;this.fog.height=WORLD.height/4;this.resize();this.sceneryReady=loadScenery().then(()=>{this.fringe=null;this.detail=null;this.terrain=this.createTerrain();});}
  setMap(map){if(this.map===map)return;this.map=map;this.fringe=null;this.detail?.canvas.close?.();this.detail=null;this.fog.width=Math.ceil(this.worldWidth/4);this.terrain=this.createTerrain();this.resize();this.reset();}
  resize(){const rect=this.canvas.getBoundingClientRect();this.width=rect.width;this.height=rect.height;this.dpr=Math.min(2,window.devicePixelRatio||1);this.canvas.width=Math.round(rect.width*this.dpr);this.canvas.height=Math.round(rect.height*this.dpr);this.fit=Math.min(this.width/this.worldWidth,this.height/WORLD.height)*.96;}
  screenToWorld(x,y){const s=this.fit*this.camera.zoom;return {x:(x-this.width/2)/s+this.camera.x,y:(y-this.height/2)/s+this.camera.y};}
  zoom(factor,point){const before=point?this.screenToWorld(point.x,point.y):null;this.camera.zoom=Math.min(Math.max(7,1.5/this.fit),Math.max(1,this.camera.zoom*factor));if(point){const after=this.screenToWorld(point.x,point.y);this.camera.x+=before.x-after.x;this.camera.y+=before.y-after.y;}this.clamp();}
  clamp(){const s=this.fit*this.camera.zoom;const halfW=this.width/(2*s),halfH=this.height/(2*s);this.camera.x=halfW>=this.worldWidth/2?this.worldWidth/2:Math.max(halfW-70,Math.min(this.worldWidth+70-halfW,this.camera.x));this.camera.y=halfH>=WORLD.height/2?WORLD.height/2:Math.max(halfH-70,Math.min(WORLD.height+70-halfH,this.camera.y));}
  reset(){this.camera={x:this.worldWidth/2,y:WORLD.height/2,zoom:1};}
  base(){this.camera={x:WORLD.castleX,y:WORLD.height/2,zoom:Math.max(3,.28/this.fit)};this.clamp();}
  drawMapFringe(c,s){
    const w=this.worldWidth,h=WORLD.height,halfW=this.width/(2*s),halfH=this.height/(2*s);
    if(this.camera.x-halfW>=0&&this.camera.y-halfH>=0&&this.camera.x+halfW<=w&&this.camera.y+halfH<=h)return;
    // The visual margin is sized for this screen at overview zoom. It never enters game coordinates.
    const mx=Math.ceil(Math.max(80,(this.width/this.fit-w)/2+2)),my=Math.ceil(Math.max(80,(this.height/this.fit-h)/2+2));
    if(!this.fringe||this.fringe.mx!==mx||this.fringe.my!==my){
      const canvas=document.createElement('canvas'),scale=Math.min(.6,2400/(w+2*mx),2200/(h+2*my));
      canvas.width=Math.ceil((w+2*mx)*scale);canvas.height=Math.ceil((h+2*my)*scale);
      const ctx=canvas.getContext('2d');ctx.setTransform(scale,0,0,scale,mx*scale,my*scale);
      ctx.beginPath();ctx.rect(-mx,-my,w+mx*2,h+my*2);ctx.rect(0,0,w,h);ctx.clip('evenodd');
      ctx.fillStyle=this.map==='courts'?'#60784a':'#334b35';ctx.fillRect(-mx,-my,w+2*mx,h+2*my);
      const grass=terrainMaterial(ctx,'meadow',.68);
      if(grass){ctx.save();ctx.globalAlpha=.72;ctx.fillStyle=grass;ctx.fillRect(-mx,-my,w+2*mx,h+2*my);ctx.restore();}
      let seed=12345;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const rx=y=>{
        if(this.map==='courts')return w/2+57*Math.sin((y-715)*Math.PI/770)*Math.cos(y/420);
        const edge=y<=0?0:h,t=(edge+100)/(h/10),j=Math.floor(t),f=t-j;
        return w/2+35*((1-f)*Math.sin(j*1.4)+f*Math.sin((j+1)*1.4))+60*Math.sin((y-edge)/320);
      };
      if(this.map==='courts'){ctx.fillStyle='#182d3a40';ctx.fillRect(-mx,-my,w+2*mx,h+2*my);}
      paintBorderWoods(ctx,this.map,w,h,-mx,-my,w+mx,h+my);
      for(let band=0;band<Math.ceil(my/1700);band++)for(const side of [-1,1]){
        const py=side<0?-240-band*1700:h+340+band*1700;
        for(const fraction of [.24,.74]){
          const px=w*(fraction+.044*Math.sin(band*8+side*fraction*5));
          paintWoodland(ctx,5,px,py+(fraction-.5)*560,310+120*rand(),128+55*rand());
        }
      }
      for(const [start,end] of [[-my-10,10],[h-10,h+my+10]]){
        const steps=Math.max(1,Math.ceil((end-start)/22));
        ctx.beginPath();
        for(const side of [-1,1])for(let i=0;i<=steps;i++){
          const y=start+(end-start)*(side===1?steps-i:i)/steps;
          const breadth=this.map==='courts'?150+13*Math.sin(y/86)+9*Math.cos(y/59):60;
          const x=rx(y)+side*breadth;
          if(i===0&&side===-1)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.closePath();ctx.lineWidth=9;ctx.strokeStyle='#777759';ctx.stroke();
        ctx.fillStyle=terrainMaterial(ctx,'river',.83)||'#42635a';ctx.fill();
      }
      if(this.map==='courts')paintKeepOutcrops(ctx,w,h);
      this.fringe={canvas,mx,my,scale};
    }
    const f=this.fringe,x=this.camera.x-halfW,y=this.camera.y-halfH,right=x+2*halfW,bottom=y+2*halfH;
    const strip=(x1,y1,x2,y2)=>{
      if(x2<=x1||y2<=y1)return;
      const width=x2-x1,height=y2-y1;
      c.drawImage(f.canvas,(x1+mx)*f.scale,(y1+my)*f.scale,width*f.scale,height*f.scale,x1,y1,width,height);
    };
    strip(x,y,right,Math.min(0,bottom));strip(x,Math.max(h,y),right,bottom);
    strip(x,Math.max(0,y),Math.min(0,right),Math.min(h,bottom));
    strip(Math.max(w,x),Math.max(0,y),right,Math.min(h,bottom));
  }
  drawTerrainTiles(c,screenScale){
    const w=this.worldWidth,h=WORLD.height,tileSize=800;
    const halfW=this.width/(2*screenScale),halfH=this.height/(2*screenScale);
    const x0=Math.max(0,Math.floor((this.camera.x-halfW)/tileSize)),x1=Math.min(Math.ceil(w/tileSize)-1,Math.floor((this.camera.x+halfW)/tileSize));
    const y0=Math.max(0,Math.floor((this.camera.y-halfH)/tileSize)),y1=Math.min(Math.ceil(h/tileSize)-1,Math.floor((this.camera.y+halfH)/tileSize));
    const tiles=this.tiles??=new Map();
    const stamp=this.tileFrame=(this.tileFrame||0)+1;
    const request=(x,y)=>{
      const key=this.map+'-'+x+'-'+y;
      let tile=tiles.get(key);
      if(!tile&&(this.tileLoads||0)<2){
        const img=new Image();img.decoding='async';tile={img,ready:false,stamp};tiles.set(key,tile);
        this.tileLoads=(this.tileLoads||0)+1;
        img.src='art/maps-v1/'+key+'.webp'+(this.map==='courts'?'?v=4':'');
        img.decode().then(()=>{tile.ready=true;},()=>{this.noBakedTiles=true;}).finally(()=>this.tileLoads--);
      }
      if(tile)tile.stamp=stamp;
      return tile;
    };
    for(let row=y0;row<=y1;row++)for(let col=x0;col<=x1;col++){
      const x=col*tileSize,y=row*tileSize,tile=request(x,y);
      const sw=Math.min(tileSize,w-x),sh=Math.min(tileSize,h-y),dw=Math.min(sw+.4/screenScale,w-x),dh=Math.min(sh+.4/screenScale,h-y);
      if(tile?.ready)c.drawImage(tile.img,x,y,dw,dh);
      else c.drawImage(this.terrain,x*.5,y*.5,sw*.5,sh*.5,x,y,dw,dh);
    }
    const dx=Math.sign(this.camera.x-(this.lastTileX??this.camera.x));
    const dy=Math.sign(this.camera.y-(this.lastTileY??this.camera.y));
    this.lastTileX=this.camera.x;this.lastTileY=this.camera.y;
    if(dx){const x=dx>0?x1+1:x0-1;if(x>=0&&x*tileSize<w)for(let y=y0;y<=y1;y++)request(x*tileSize,y*tileSize);}
    if(dy){const y=dy>0?y1+1:y0-1;if(y>=0&&y*tileSize<h)for(let x=x0;x<=x1;x++)request(x*tileSize,y*tileSize);}
    const limit=Math.max(12,(x1-x0+1)*(y1-y0+1)+8);
    if(tiles.size>limit){
      const previous=[...tiles].filter(([,tile])=>tile.stamp!==stamp).sort((a,b)=>a[1].stamp-b[1].stamp);
      for(const [key] of previous){if(tiles.size<=limit)break;tiles.delete(key);}
    }
  }
  drawTerrain(c,screenScale){
    const w=this.worldWidth,h=WORLD.height,pixelScale=screenScale*this.dpr;
    if(pixelScale<=.58){c.drawImage(this.terrain,0,0,w,h);return;}
    if(bakedMapTiles&&!this.noBakedTiles){
      this.drawTerrainTiles(c,screenScale);
      if(pixelScale<=1.75)return;
      const now=performance.now();
      if(this.refineX!==this.camera.x||this.refineY!==this.camera.y||this.refineScale!==pixelScale){
        this.refineX=this.camera.x;this.refineY=this.camera.y;this.refineScale=pixelScale;this.refineAt=now;
      }
      if(now-this.refineAt<180)return;
    }
    const scale=Math.ceil(pixelScale*2)/2;
    const halfW=this.width/(2*screenScale),halfH=this.height/(2*screenScale);
    const x=Math.max(0,this.camera.x-halfW),y=Math.max(0,this.camera.y-halfH);
    const right=Math.min(w,this.camera.x+halfW),bottom=Math.min(h,this.camera.y+halfH);
    const tile=this.detail;
    const covered=tile&&tile.scale===scale&&x>=tile.x&&y>=tile.y&&right<=tile.right&&bottom<=tile.bottom;
    if(!covered&&(!bakedMapTiles||this.noBakedTiles))c.drawImage(this.terrain,0,0,w,h);
    if(tile)c.drawImage(tile.canvas,tile.x,tile.y,tile.canvas.width/tile.scale,tile.canvas.height/tile.scale);
    const lead=190/scale;
    const buffered=covered&&Math.max(0,x-lead)>=tile.x&&Math.max(0,y-lead)>=tile.y&&Math.min(w,right+lead)<=tile.right&&Math.min(h,bottom+lead)<=tile.bottom;
    if(buffered||this.detailPending||covered&&this.noDetailWorker)return;
    const margin=440/scale;
    const region={x:Math.max(0,Math.floor(x-margin)),y:Math.max(0,Math.floor(y-margin)),right:Math.min(w,Math.ceil(right+margin)),bottom:Math.min(h,Math.ceil(bottom+margin)),scale};
    if(!this.detailWorker&&!this.noDetailWorker){
      try{
        if(typeof OffscreenCanvas==='undefined'||location.protocol==='file:')throw Error();
        this.detailWorker=new Worker(new URL('./terrain-worker.js',document.baseURI),{type:'module'});
        this.detailWorker.onmessage=({data})=>{
          this.detailPending=false;
          if(data.map!==this.map){data.bitmap.close();return;}
          this.detail?.canvas.close?.();this.detail={...data.region,canvas:data.bitmap};
        };
        this.detailWorker.onerror=()=>{this.detailWorker.terminate();this.detailWorker=null;this.noDetailWorker=true;this.detailPending=false;};
      }catch{this.noDetailWorker=true;}
    }
    if(this.detailWorker){
      this.detailPending=true;this.detailWorker.postMessage({map:this.map,region});return;
    }
    // On platforms without worker canvases, refine only once the camera rests.
    if(this.restX!==x||this.restY!==y||this.restScale!==scale){
      this.restX=x;this.restY=y;this.restScale=scale;this.restAt=performance.now();return;
    }
    if(performance.now()-this.restAt>=160)this.detail={...region,canvas:this.createTerrain(region)};
  }
  createTerrain(region,canvas=document.createElement('canvas')){
    const {x,y,right,bottom,scale}=region??{x:0,y:0,right:this.worldWidth,bottom:WORLD.height,scale:.5};
    canvas.width=Math.ceil((right-x)*scale);canvas.height=Math.ceil((bottom-y)*scale);
    const c=canvas.getContext('2d');c.setTransform(scale,0,0,scale,-x*scale,-y*scale);
    const w=this.worldWidth,h=WORLD.height,mx=w/2,my=h/2;
    let seed=7919;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    c.fillStyle='#334b35';c.fillRect(0,0,w,h);paintMeadow(c,w,h);
    const grad=c.createRadialGradient(mx,my,100,mx,my,w/2);grad.addColorStop(0,'#6a76532b');grad.addColorStop(1,'#162d2722');c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let i=0;i<8000;i++){const x=rand()*w,y=rand()*h;c.fillStyle=rand()>.5?'#6c80541f':'#1b322a26';c.fillRect(x,y,rand()*5+1,rand()*3+1);}
    if(this.map==='courts'){drawCourtyards(c,rand);return canvas;}
    c.lineCap='round';c.lineJoin='round';
    const river=Array.from({length:12},(_,i)=>[mx+Math.sin(i*1.4)*35,i*h/10-100]);
    for(const [width,color] of [[165,'#233e36'],[120,'#42635a'],[64,'#53766855']]){path(c,river);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    for(let i=0;i<185;i++){
      const y=rand()*h,step=(y+100)/(h/10),j=Math.floor(step),t=step-j;
      const bank=river[j][0]*(1-t)+river[j+1][0]*t;
      const x=bank+(rand()-.5)*84;
      line(c,x,y,x+4+rand()*14,y-1,'#accac05c',2);
      if(i%8===0&&Math.abs(y-WORLD.north)>200&&Math.abs(y-WORLD.south)>200)paintWoodland(c,2,bank+(i%16?72:-72),y,26+rand()*44);
    }
    for(const team of [0,1]){
      roundRect(c,team?w-WORLD.base+20:20,90,WORLD.base-40,h-180,55,team?'#66574642':'#5472513d','#7f936045');
      const castleX=team?w-WORLD.castleX:WORLD.castleX;
      text(c,team?'O S T L A G E R':'W E S T L A G E R',(team?w-WORLD.base/2:WORLD.base/2),90,28,team?'#d6b18d':'#bacd9b');
      text(c,'BAUZONE NORD · FREIES BAUEN',(team?w-WORLD.base/2:WORLD.base/2),140,20,'#b9c69a99');
      text(c,'BAUZONE SÜD · FREIES BAUEN',(team?w-WORLD.base/2:WORLD.base/2),h-90,20,'#b9c69a99');
    }
    for(const y of [WORLD.north,WORLD.south]){
      const route=ROAD_ROUTES[y===WORLD.north?'north':'south'].map(p=>[p.x,p.y]);
      for(const [width,color] of [[WORLD.roadWidth,'#263c2a'],[WORLD.roadWidth-22,'#8c8a61'],[WORLD.roadWidth-42,terrainMaterial(c,'paving',.65)||'#a49c70']]){path(c,route);c.lineWidth=width;c.strokeStyle=color;c.stroke();}
      path(c,route);c.lineWidth=2;c.strokeStyle='#b9b18a66';c.setLineDash([12,20]);c.stroke();c.setLineDash([]);
      for(let i=0;i<240;i++)circle(c,WORLD.base+rand()*(w-2*WORLD.base),y+(rand()-.5)*(WORLD.roadWidth-48),rand()*2+1,'#685d3d55');
      roundRect(c,mx-85,y-139.5,170,279,4,terrainMaterial(c,'paving',.4)||'#8e927e','#b0b197');
      for(let i=0;i<8;i++)line(c,mx-76+i*21,y-130.5,mx-76+i*21,y+130.5,'#555f4a',2);
      for(const py of [y-151.5,y+135.5])roundRect(c,mx-97,py,194,16,2,'#c0ba91','#575c43');
      for(const x of [mx-103,mx+84])for(const py of [y-157.5,y+132.5])roundRect(c,x,py,24,27,3,'#b6b18b','#4b5b40');
      text(c,y===WORLD.north?'N O R D - L A N E':'S Ü D - L A N E',mx,y===WORLD.north?y-206.5:y+236.5,26,'#b9c49f');
      for(const x of [2300,2900,4300,4900]){line(c,x-45,y,x+45,y,'#5b715055',3);path(c,[[x+30,y-12],[x+45,y],[x+30,y+12]]);c.stroke();}
    }
    const undergrowth=[];
    for(let i=0;i<480;i++){
      const x=WORLD.base+80+rand()*(w-2*WORLD.base-160),y=rand()*h;
      if(Math.abs(y-WORLD.north)<212||Math.abs(y-WORLD.south)<212||Math.abs(x-mx)<110)continue;
      if(Math.abs(x-mx)<365&&Math.abs(y-my)<95)continue;
      undergrowth.push({x,y,width:54+rand()*87,index:rand()<.17?2:rand()<.68?0:1});
    }
    for(const prop of undergrowth.sort((a,b)=>a.y-b.y)){
      if(!paintWoodland(c,prop.index,prop.x,prop.y,prop.width))circle(c,prop.x,prop.y,20,'#31543a');
    }
    for(const [x,y,index,width] of [[2390,438,3,145],[5190,170,5,240],[5320,185,4,140],[2790,2020,5,210],[2675,2030,4,130],[4080,1860,3,120]])paintWoodland(c,index,x,y,width);
    roundRect(c,mx-320,my-53,640,106,35,'#253d2ce0','#64744c77');text(c,'D O P P E L F R O N T',mx,my+9,28,'#b2bc8f');
    for(const x of [WORLD.base-20,w-WORLD.base+20])for(const [a,b] of [[120,740],[1460,h-120]]){line(c,x,a,x,b,'#9bbd8066',12);for(let y=a;y<=b;y+=100)circle(c,x,y,12,'#89906b');}
    return canvas;
  }
  updateFog(view){
    const pad=this.is3D?0:320;
    this.fogPadding=pad;
    const fw=Math.ceil((this.worldWidth+2*pad)/4),fh=Math.ceil((WORLD.height+2*pad)/4);
    if(this.fog.width!==fw||this.fog.height!==fh){this.fog.width=fw;this.fog.height=fh;}
    const f=this.fog.getContext('2d');f.setTransform(1,0,0,1,0,0);f.globalCompositeOperation='source-over';f.clearRect(0,0,this.fog.width,this.fog.height);f.fillStyle='rgba(100,108,114,.64)';f.fillRect(0,0,this.fog.width,this.fog.height);
    f.setTransform(.25,0,0,.25,pad/4,pad/4);f.globalCompositeOperation='destination-out';
    if(pad){
      // Soften the camp's sight into the decorative margin only.
      f.save();f.beginPath();f.rect(-pad,-pad,this.worldWidth+2*pad,WORLD.height+2*pad);f.rect(0,0,this.worldWidth,WORLD.height);f.clip('evenodd');
      f.shadowColor='#000';f.shadowBlur=22;f.fillRect(view.base.x-42,-42,view.base.width+84,WORLD.height+84);f.restore();
    }f.fillStyle='#000';f.fillRect(view.base.x,0,view.base.width,view.base.height);
    const radius=WORLD.vision;
    if(!this.visionStamp){
      const stamp=document.createElement('canvas');stamp.width=stamp.height=Math.ceil(radius/2);
      const sc=stamp.getContext('2d'),r=stamp.width/2,gradient=sc.createRadialGradient(r,r,r*.88,r,r,r);
      gradient.addColorStop(0,'#000');gradient.addColorStop(1,'#0000');sc.fillStyle=gradient;sc.fillRect(0,0,stamp.width,stamp.height);
      this.visionStamp=stamp;
    }
    const occupied=new Set();
    for(const u of view.sources){
      const key=Math.floor(u.x/32)*128+Math.floor(u.y/32);
      if(occupied.has(key))continue;
      occupied.add(key);f.drawImage(this.visionStamp,u.x-radius,u.y-radius,radius*2,radius*2);
    }
    f.globalCompositeOperation='source-over';
  }
  minimapClick(x,y){
    const r=this.miniRect;if(!r||x<r.x||y<r.y||x>r.x+r.w||y>r.y+r.h)return false;
    this.camera.x=(x-r.x)/r.w*this.worldWidth;this.camera.y=(y-r.y)/r.h*WORLD.height;this.camera.zoom=Math.max(2.5,this.camera.zoom);this.clamp();return true;
  }
  drawMinimap(c,game,view){
    const w=Math.min(230,this.width*.33),h=w*WORLD.height/this.worldWidth,x=15,y=this.height-h-20;this.miniRect={x,y,w,h};
    roundRect(c,x-5,y-19,w+10,h+24,4,'#12211eee','#7a886055');text(c,'KARTE · KLICKEN ZUM NAVIGIEREN',x+5,y-7,7,'#afbe9b','left');
    if(this.miniTerrainSource!==this.terrain){
      this.miniTerrainSource=this.terrain;
      const ground=document.createElement('canvas');ground.width=460;ground.height=Math.ceil(460*WORLD.height/this.worldWidth);
      ground.getContext('2d').drawImage(this.terrain,0,0,ground.width,ground.height);
      this.miniTerrain=ground;
    }
    c.drawImage(this.miniTerrain,x,y,w,h);const fp=(this.fogPadding||0)/4;c.drawImage(this.fog,fp,fp,this.worldWidth/4,WORLD.height/4,x,y,w,h);
    const dots=new Set();
    for(const u of game.units)if(view.visible(u)){
      const px=Math.round(u.x/this.worldWidth*w),py=Math.round(u.y/WORLD.height*h),key=(u.owner*256+px)*128+py;
      if(dots.has(key))continue;dots.add(key);c.fillStyle=u.team===game.players[0].team?'#62df86':'#f06462';c.fillRect(x+px-1,y+py-1,2,2);
    }
    for(const b of game.buildingMemory[0].values())if(!view.visible(b))roundRect(c,x+b.x/this.worldWidth*w-2,y+b.y/WORLD.height*h-2,4,4,1,'#b3a99d');
    for(const b of game.castles)if(view.visible(b))roundRect(c,x+b.x/this.worldWidth*w-3,y+b.y/WORLD.height*h-3,6,6,1,b.team?'#e48a78':'#aee0b8');
    const s=this.fit*this.camera.zoom,sy=s*(this.is3D?.72:1);const left=Math.max(0,this.camera.x-this.width/(2*s)),top=Math.max(0,this.camera.y-this.height/(2*sy));const right=Math.min(this.worldWidth,this.camera.x+this.width/(2*s)),bottom=Math.min(WORLD.height,this.camera.y+this.height/(2*sy));
    c.lineWidth=1;c.strokeStyle='#f2d699';c.strokeRect(x+left/this.worldWidth*w,y+top/WORLD.height*h,(right-left)/this.worldWidth*w,(bottom-top)/WORLD.height*h);
  }
  playerView(game){
    if(!game)return null;
    if(this.sightGame!==game||this.sightTime!==game.time||this.sightRevision!==game.presentationRevision||this.sightSerial!==game.nextId){
      this.sightGame=game;this.sightTime=game.time;this.sightRevision=game.presentationRevision;this.sightSerial=game.nextId;
      this.sight=game.view(0);
    }
    return this.sight;
  }
  draw(game,ui={}){
    const c=this.ctx,s=this.fit*this.camera.zoom;
    if(!(s>0)||!this.width||!this.height)return;
    c.setTransform(this.dpr,0,0,this.dpr,0,0);c.fillStyle='#263c2e';c.fillRect(0,0,this.width,this.height);
    c.save();c.translate(this.width/2,this.height/2);c.scale(s,s);c.translate(-this.camera.x,-this.camera.y);this.drawMapFringe(c,s);this.drawTerrain(c,s);
    const preview=!game;const view=this.playerView(game);
    if(game){
      if(ui.placement&&this.pointer){
        const cell=cellAt(this.pointer.x,this.pointer.y,0,game.routes);
        const valid=cell&&game.isFree(cell)&&!game.reason(game.players[0],ui.placement);
        const pos=cell||{...this.pointer,lane:this.pointer.y<WORLD.height/2?'north':'south'};
        roundRect(c,pos.x-40,pos.y-40,80,80,6,valid?'#97d59e66':'#e8877866',valid?'#ceefab':'#f7a292');
        this.drawBuilding(c,{...pos,def:ui.placement,team:0,owner:0,hp:1,maxHP:1,buildLeft:0,progress:0,ghost:true},game);
      }
      for(const b of game.buildingMemory[0].values())if(!view.visible(b)){c.save();c.globalAlpha=.65;if(b.type==='castle')this.drawCastle(c,b);else this.drawBuilding(c,b,game);c.restore();}
      for(const b of game.buildings)if(view.visible(b))this.drawBuilding(c,b,game,b.id===ui.selection?.id);
      for(const z of [...(game.zones||[]),...(game.snow||[])])if(view.visible(z)){c.save();c.globalAlpha=.3;c.fillStyle=zoneTint(z);c.strokeStyle=c.fillStyle;c.lineWidth=3;c.beginPath();c.arc(z.x,z.y,z.radius||100,0,Math.PI*2);c.fill();c.stroke();c.restore();
        if(z.owner!==undefined)for(let i=0;i<7;i++){const a=i*2.4,t=(game.time*.48+i*.31)%1;drawNamedPulse(c,'Flurry',z.x+Math.cos(a)*Math.sqrt(i/7)*80,z.y+Math.sin(a)*Math.sqrt(i/7)*80,t);}
      }
      for(const orb of game.winterOrbs||[])if(view.visible(orb)){drawNamedPulse(c,'Coming of Winter',orb.x,orb.y,(game.time*.8)%1);}
      for(const trap of game.trappedClones||[])if(trap.team===game.players[0].team&&view.visible(trap)){if(trap.source?.def.name==='Minelayer'){drawClockworkMine(c,trap.x,trap.y,game.time);continue;}if(bambooSprites(trap.source?.def)){paintUnitSprite(c,trap.source.def,trap.x,trap.y,unitVisualRadius(trap.source.def),unitPose(trap.source,game.time),.38);continue;}circle(c,trap.x,trap.y,12,null,'#e7cf90');text(c,'◆',trap.x,trap.y+4,12,'#e7cf90');}
      for(const r of game.repairers||[])if(view.visible(r)&&!r.def){roundRect(c,r.x-8,r.y-10,16,20,3,'#b8c3b2','#273c30');line(c,r.x+6,r.y-2,r.x+15,r.y-12,'#e4c888',3);}
      for(const p of game.projectiles||[])if(view.visible(p)){
        if(p.kind==='wave'){drawTideWall(c,p,game.time);continue;}
        if(p.kind==='qi'){
          const progress=Math.min(1,p.elapsed/p.duration);
          drawBambooTrail(c,{spell:'Celestial Bombard',x:p.fromX,y:p.visualY,tx:p.tx,ty:p.ty},progress);
          continue;
        }
        circle(c,p.x,p.y,p.kind==='wave'?22:8,p.kind==='wave'?'#93e3eb':'#f6ce82','#eaffdf');}
      for(const b of game.buildings.filter(b=>b.tether&&b.team===0&&view.visible(b))){const t=game.buildings.find(t=>t.id===b.tether&&t.hp>0);if(t)line(c,b.x,b.y,t.x,t.y,'#92e5e799',3);}
      const halfW=this.width/(2*s)+100,halfH=this.height/(2*s)+100;
      this.drawArmy(c,game,view,ui.selection,halfW,halfH,s);
      const effectCells=game.effects.length>250?new Set():null;
      for(const e of game.effects){
        if(e.life>e.maxLife)continue;
        if(Math.max(e.x,e.tx??e.x)<this.camera.x-halfW||Math.min(e.x,e.tx??e.x)>this.camera.x+halfW||
           Math.max(e.y,e.ty??e.y)<this.camera.y-halfH||Math.min(e.y,e.ty??e.y)>this.camera.y+halfH)continue;
        if(!view.visible(e)||(e.tx!==undefined&&!view.visible({x:e.tx,y:e.ty,...e.end})))continue;
        if(effectCells&&e.type!=='unit-fall'&&(!ui.selection||e.targetId!==ui.selection.id)){
          const cellSize=Math.min(128,14/s);
          const key=[Math.floor((e.tx??e.x)/cellSize),Math.floor((e.ty??e.y)/cellSize),e.team,e.type,e.theme||e.attackType||e.kind].join('|');
          if(effectCells.has(key))continue;
          effectCells.add(key);
        }
        this.drawEffect(c,e);
      }
      if(this.fogGame!==game||game.time>=this.nextFogTime){this.updateFog(view);this.fogGame=game;this.nextFogTime=game.time+.12;}
      const pad=this.fogPadding||0,fw=this.worldWidth+pad*2,fh=WORLD.height+pad*2;
      c.drawImage(this.fog,-pad,-pad,fw,fh);
      const left=this.camera.x-this.width/(2*s),top=this.camera.y-this.height/(2*s),vw=this.width/s,vh=this.height/s;
      c.save();c.beginPath();c.rect(left,top,vw,vh);c.clip();c.beginPath();c.rect(left,top,vw,vh);c.rect(-pad,-pad,fw,fh);c.fillStyle='rgba(100,108,114,.64)';c.fill('evenodd');c.restore();
      drawCommanderMarkers(c,game,p=>p,1,ui.selection,view,true);
      if(ui.selection?.flag){const f=ui.selection.flag;line(c,ui.selection.x,ui.selection.y,f.x,f.y,'#efcf7c',2);text(c,'⚑',f.x,f.y,24,'#ffe09a');}
      // Main objectives remain visible above fog without revealing their surroundings.
      for(const castle of game.castles)this.drawCastle(c,castle);
    }else{
      for(const team of [0,1]){
        this.drawCastle(c,{x:team?this.worldWidth-WORLD.castleX:WORLD.castleX,y:WORLD.height/2,team,hp:12000,maxHP:12000});
        for(let i=0;i<4;i++){const cells=allCells(team,MAP_ROUTES[this.map]),cell=cells[Math.floor(cells.length*(i+1)/5)];this.drawBuilding(c,{...cell,team,owner:team,def:{name:'Camp',unitName:'Warrior',period:20},hp:1,maxHP:1,buildLeft:0,progress:0},null);}
      }
    }
    c.restore();
    // Keep ownership labels legible independently of world zoom.
    if(!preview){for(const castle of game.castles){if(!view.visible(castle))continue;const x=(castle.x-this.camera.x)*s+this.width/2,y=(castle.y-this.camera.y)*s+this.height/2+240*s;if(x<20||x>this.width-20)continue;text(c,(castle.team?'BURG DES OSTENS':'DEINE BURG')+' · '+Math.ceil(Math.max(0,castle.hp)).toLocaleString('de-DE')+' / '+castle.maxHP.toLocaleString('de-DE')+' HP',x,y+14,8,castle.team?'#f0b8a4':'#c3e1b4');}if(ui.placement)this.miniRect=null;else this.drawMinimap(c,game,view);}
  }
  drawCastle(c,castle){
    if(paintKeep(c,castle))return;
    const {x,y,team}=castle;const accent=team?'#c66d55':'#58ad92';
    c.save();c.translate(x,y);c.scale(3,3);circle(c,4,15,100,'#14292044');circle(c,0,0,95,'#6c76504a','#a7aa7b77');
    roundRect(c,-70,-37,140,95,7,'#6b7561','#354737');roundRect(c,-58,-52,116,80,2,'#a2ab8d','#59634b');
    for(const tx of [-68,43]){roundRect(c,tx,-70,28,105,3,'#b2b79c','#45533f');roundRect(c,tx-5,-77,38,18,2,'#d2cfaa','#657052');for(let i=0;i<3;i++)c.fillRect(tx-5+i*13,-85,8,13);roundRect(c,tx+8,-42,9,17,2,'#384c3c');}
    roundRect(c,-24,-84,48,110,3,'#c1c6a5','#5f7055');path(c,[[-32,-83],[0,-123],[32,-83]]);c.fillStyle=accent;c.fill();c.strokeStyle='#354b3c';c.lineWidth=3;c.stroke();roundRect(c,-11,-56,22,28,9,'#465841');roundRect(c,-16,6,32,49,16,'#344d3c','#798164');
    for(const tx of [-48,38]){line(c,tx,-31,tx,8,'#4c5743',2);path(c,[[tx,-30],[tx+20,-25],[tx,-12]]);c.fillStyle=accent;c.fill();}
    line(c,0,-121,0,-166,'#b7c3a1',3);path(c,[[2,-165],[38,-156],[2,-145]]);c.fillStyle=accent;c.fill();
    {roundRect(c,-70,75,140,8,2,'#213b2b');roundRect(c,-70,75,140*Math.max(0,castle.hp/castle.maxHP),8,2,accent);}
    c.restore();
  }
  drawBuilding(c,b,game,selected=false){
    const color=game?game.players[b.owner].color:(b.team?'#e48b78':'#6acaae');
    c.save();c.translate(b.x,b.y);if(b.ghost)c.globalAlpha=.65;
    if(selected){circle(c,0,0,43,null,'#f2d38e');c.lineWidth=2;circle(c,0,0,47,null,'#f2d38e77');}
    const art=buildingSprite(b.def);
    if(art.complete&&art.naturalWidth){if(factionArtwork(b.def))c.drawImage(art,-50,-61,100,100);else c.drawImage(art,-40,-66,80,100);}
    else roundRect(c,-28,-19,56,45,3,'#b0ad86','#47533e');
    line(c,-14,28,14,28,color,3);
    if(b.buildLeft>0){c.globalAlpha=.6;path(c,[[-33,27],[33,-40],[-33,-40],[33,27]]);c.strokeStyle='#dec58c';c.lineWidth=3;c.stroke();c.globalAlpha=1;}
    const progress=b.buildLeft>0?1-b.buildLeft/b.def.buildTime:b.def.unitName?b.progress/(game?productionPeriod(game,b):b.def.period):1;
    roundRect(c,-29,35,58,5,2,'#1a3226');roundRect(c,-29,35,Math.max(0,58*progress),5,2,b.buildLeft>0?'#dfbc78':color);
    if(b.hp<b.maxHP){roundRect(c,-29,44,58,4,1,'#1a3226');roundRect(c,-29,44,Math.max(0,58*b.hp/b.maxHP),4,1,'#c9986a');}
    if(b.disabledUntil>game?.time&&b.frozenVisualUntil>game.time){drawIceShell(c,44,game.time);}
    else if(b.disabledUntil>game?.time&&b.infernoVisualUntil>game.time){drawHavocPulse(c,'Scorch Aura',0,22,(game.time*.93)%1);}
    else if(b.disabledUntil>game?.time){circle(c,0,0,40,null,'#a6dcff');text(c,'❄',0,-45,18,'#c5eeff');}
    if(!b.enabled&&b.enabled!==undefined)text(c,'Ⅱ',0,5,22,'#f3d28c');
    if(b.def.legendary)text(c,'✦',-20,-37,14,'#f3db90');c.restore();
  }
  drawArmy(c,game,view,selection,halfW,halfH,scale){
    const paint=(ctx,margin=0)=>{
      for(const u of game.units){
        if(Math.abs(u.x-this.camera.x)>halfW+margin||Math.abs(u.y-this.camera.y)>halfH+margin)continue;
        if(!view.visible(u))continue;
        const groundScale=unitGroundScale(this.map,u.x,u.y);
        if(groundScale!==1){
          ctx.save();ctx.translate(u.x,u.y);ctx.scale(groundScale,groundScale);ctx.translate(-u.x,-u.y);
        }
        this.drawUnit(ctx,u,game,u.id===selection?.id);
        if(groundScale!==1)ctx.restore();
      }
    };
    if(game.units.length<650){paint(c);return;}
    // Between fixed simulation steps every unit has the same pose and position.
    const key=[game.time,game.units.length,game.nextId,scale,selection?.id,
      this.canvas.width,this.canvas.height,game.presentationRevision||0].join('|');
    if(!this.armyLayer)this.armyLayer=document.createElement('canvas');
    const layer=this.armyLayer;
    const ratio=scale*(this.dpr||1),pad=Math.ceil(100*(this.dpr||1));
    let dx=(this.armyX-this.camera.x)*ratio,dy=(this.armyY-this.camera.y)*ratio;
    if(this.armyGame!==game||this.armyKey!==key||Math.abs(dx)>pad||Math.abs(dy)>pad){
      this.armyX=this.camera.x;this.armyY=this.camera.y;dx=dy=0;
      if(layer.width!==this.canvas.width+pad*2)layer.width=this.canvas.width+pad*2;
      if(layer.height!==this.canvas.height+pad*2)layer.height=this.canvas.height+pad*2;
      const ctx=layer.getContext('2d');
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,layer.width,layer.height);
      const t=c.getTransform();ctx.setTransform(t.a,t.b,t.c,t.d,t.e+pad,t.f+pad);paint(ctx,pad/ratio);
      this.armyGame=game;
      this.armyKey=unitSheetsReady()&&[...unitSpriteCache.values()].every(sprite=>sprite.img.complete)?key:null;
    }
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(layer,Math.round(dx)-pad,Math.round(dy)-pad);c.restore();
  }
  drawUnit(c,u,game,selected){
    const color=game.players[u.owner].color;const hex=u.statuses?.hex?.until>game.time;const sprite=unitSprite(u.def),r=hex?10:sprite.radius;
    const friendly=u.team===game.players[0].team;
    const faded=friendly&&(u.cloaked||u.sleepUntil>game.time)&&!(u.revealedUntil>game.time);
    if(!hex&&hasUnitSprites(u.def)){
      const opacity=faded?.25:1;
      if(selected){c.save();c.lineWidth=3;circle(c,u.x,u.y,r+8,null,unitSelectionColor(u,game.players[0]));c.restore();}
      const pose=unitPose(u,game.time);
      if(paintUnitSprite(c,u.def,u.x,u.y,r,pose,opacity)){
        c.save();c.globalAlpha*=opacity;c.fillStyle=color;c.fillRect(u.x-r*.55,u.y+r*.82,r*1.1,2);c.restore();
        if(u.barrier||u.burnUntil>game.time||u.stunnedUntil>game.time||Object.keys(u.statuses||{}).length){
          c.save();c.translate(u.x,u.y);drawUnitStates(c,u,game.time,r,!friendly);c.restore();
        }
        if(u.hp<u.maxHP){
          const spriteHeight=hasTideSprites(u.def)?tideScale*.64:blightedSprites(u.def)?blightedScale*.64:bambooSprites(u.def)?bambooScale(u.def)*.64:hasSunbornSprites(u.def)?sunbornSpriteScale*.70:
            hasHavocSprites(u.def)?havocSpriteScale(u.def)*.68:hasClockworkSprites(u.def)?clockworkScale(u.def)*.64:0;
          const barY=spriteHeight?u.y-r*(spriteHeight+(pose.lift||0))-5:u.y-r-9;roundRect(c,u.x-r,barY,2*r,3,1,'#233f2e');roundRect(c,u.x-r,barY,2*r*u.hp/u.maxHP,3,1,color);}
        return;
      }
    }
    if(game.units.length>=250&&!selected&&!hex&&sprite.img.naturalWidth){
      sprite.tiles??=new Map();
      const key=color+'|'+u.team;
      let tile=sprite.tiles.get(key);
      if(!tile){
        const size=Math.ceil(r*6+16);tile=document.createElement('canvas');tile.width=tile.height=size;
        const tc=tile.getContext('2d');tc.translate(size/2,size/2);tc.scale(u.team?-1:1,1);
        circle(tc,3,5,r+2,'#14291f55');
        if(isFlying(u.def)&&u.def.name!=='Cobalt Drake')for(const wing of [-1,1]){
          path(tc,[[wing*r*.4,0],[wing*r*2.8,-r*1.4],[wing*r*2.1,r*.4],[wing*r*.7,r*.7]]);
          tc.fillStyle=color;tc.fill();tc.strokeStyle='#e4f1d3';tc.stroke();
        }
        tc.drawImage(sprite.img,-r*1.6,-r*2.35,r*3.2,r*3.2);
        tc.fillStyle=color;tc.fillRect(-r*.65,r*.8,r*1.3,2);
        if(u.def.legendary)circle(tc,0,0,r+4,null,'#edd289');
        sprite.tiles.set(key,tile);
      }
      if(faded){c.save();c.globalAlpha*=.25;}
      c.drawImage(tile,u.x-tile.width/2,u.y-tile.height/2);
      if(faded)c.restore();
      if((!friendly&&u.cloaked)||u.barrier||u.burnUntil>game.time||u.stunnedUntil>game.time||u.statuses&&Object.keys(u.statuses).length){
        c.save();c.translate(u.x,u.y);drawUnitStates(c,u,game.time,r,!friendly);c.restore();
      }
      if(u.hp<u.maxHP){c.fillStyle='#233f2e';c.fillRect(u.x-r,u.y-r-9,2*r,3);c.fillStyle=color;c.fillRect(u.x-r,u.y-r-9,2*r*u.hp/u.maxHP,3);}
      return;
    }
    c.save();c.translate(u.x,u.y);const side=u.team?-1:1;
    if(selected){c.save();c.lineWidth=3;circle(c,0,0,r+8,null,unitSelectionColor(u,game.players[0]));c.restore();}
    if(faded){c.save();c.globalAlpha*=.25;}
    circle(c,3,5,r+2,'#14291f55');
    if(isFlying(u.def)&&u.def.name!=='Cobalt Drake'){for(const wing of [-1,1]){path(c,[[wing*r*.4,0],[wing*r*2.8,-r*1.4],[wing*r*2.1,r*.4],[wing*r*1.4,r*.1],[wing*r*.7,r*.7]]);c.fillStyle=color;c.fill();c.strokeStyle='#e4f1d3';c.lineWidth=1.5;c.stroke();}}
    const bob=isFlying(u.def)?Math.sin(game.time*4+u.id)*3:Math.sin(game.time*7+u.id)*.7;
    if(hex){circle(c,0,0,11,'#eeeee1','#7c897c');circle(c,9,-4,5,'#757b6b');}
    else if(sprite.img.complete&&sprite.img.naturalWidth){
      c.save();c.translate(0,-r*.35+bob);c.scale(side,1);c.drawImage(sprite.img,-r*1.6,-r*2,r*3.2,r*3.2);c.restore();
      c.fillStyle=color;c.beginPath();c.ellipse(0,r*.8,r*.65,2,0,0,TAU);c.fill();
    }else{
    const ranged=u.def.range>150;
    if(u.def.attackType==='Siege'){
      roundRect(c,-r,-r,r*2,r*2,3,'#a3976a','#35462e');line(c,-r*1.2,-r,r*1.2,r,'#544e35',4);line(c,0,0,side*r*2,-r*.3,color,5);
    }else{
      circle(c,0,0,r,color,'#203b2c');circle(c,-side*2,-3,r*.53,'#d6c9a0');
      if(ranged){line(c,side*r,-r,side*(r+5),r,'#e0c086',3);line(c,side*(r+5),r,side*r,-r,'#586744',1);}
      else{line(c,side*7,-2,side*(r+9),-9,'#e0deba',3);circle(c,-side*r,3,r*.5,color,'#2b4432');}
    }
    }
    if(u.def.legendary){circle(c,0,0,r+4,null,'#edd289');}
    if(faded)c.restore();
    drawUnitStates(c,u,game.time,r,!friendly);
    if(u.hp<u.maxHP){roundRect(c,-r-2,-r-9,r*2+4,3,1,'#233f2e');roundRect(c,-r-2,-r-9,(r*2+4)*u.hp/u.maxHP,3,1,color);}
    c.restore();
  }
  drawEffect(c,e,heightFactor=0){
    if(e.life>e.maxLife)return;
    if(e.type==='unit-fall'){
      paintUnitSprite(c,e.def,e.x,e.y,unitSprite(e.def).radius,unitDeathPose(e),Math.min(1,e.life/.28));return;
    }
    const art=paintedProjectile(e,heightFactor);
    if(e.type==='shot'||e.type==='slash'){drawWeapon(c,art);return;}
    if(drawCombatEffect(c,art))return;
    c.save();const alpha=Math.min(1,e.life/e.maxLife);c.globalAlpha=alpha;const color=e.team?'#ffc293':'#b9f7dc';
    if(e.type==='spawn'||e.type==='heal'){circle(c,e.x,e.y,12+(1-alpha)*30,null,e.type==='heal'?'#c9ffb5':color);}
    if(e.type==='death'){circle(c,e.x,e.y,5+(1-alpha)*20,null,'#ded6ad');}
    if(e.type==='strike'){circle(c,e.x,e.y,(1-alpha)*850,'#dfe8a529','#ffe7a2');}
    if(e.type==='fire'){circle(c,e.x,e.y,75*(1-alpha)+25,'#e7985633','#e2bb7777');}
    c.restore();
  }
}
