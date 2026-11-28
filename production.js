import {classicWidth} from './map-size.js';
import {isFlying} from './flight.js';
const CELL=40,NX=46,NY=55;
const idx=(x,y)=>y*NX+x;
export function productionPeriod(g,b){const parent=g.buildings.find(v=>v.id===b.syncWith&&v.hp>0&&v.def.unitName);return parent?Math.max(b.def.period,parent.def.period):b.def.period;}
export function productionCommand(g,b,command,point){
 if(!b.def.unitName)return {error:'Nur Produktionsgebäude.'};
 if(command==='unsync'){b.syncWith=null;b.progress=0;return {ok:true};}
 if(command==='flag'){
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||Math.hypot(point.x-b.x,point.y-b.y)>180)return {error:'Flagge höchstens 180 Karteneinheiten vom Gebäude setzen (Testwert).'};
  const angle=-Math.PI/6,dx=point.x-b.x,dy=point.y-b.y;
  const spawn={x:b.x+dx*Math.cos(angle)-dy*Math.sin(angle),y:b.y+dx*Math.sin(angle)+dy*Math.cos(angle)};
  if(spawn.x<0||spawn.x>(g.worldWidth??classicWidth)||spawn.y<0||spawn.y>2200)return {error:'Spawn muss innerhalb der Karte liegen.'};
  b.flag={...point};b.spawnPoint=spawn;return {ok:true};
 }
 if(command==='sync'){
  const target=point&&g.buildings.find(v=>v!==b&&v.owner===b.owner&&v.hp>0&&v.buildLeft<=0&&v.def.unitName&&Math.hypot(v.x-point.x,v.y-point.y)<50);
  if(!target||target.def.period<b.def.period||target.syncWith||g.buildings.some(v=>v.syncWith===b.id&&v.hp>0))return {error:'Unverbundenes eigenes Produktionsgebäude mit gleichem oder längerem Takt wählen. Keine Ketten.'};
  b.syncWith=target.id;b.progress=0;b.spawnPoint=target.spawnPoint?{...target.spawnPoint}:{x:target.x+(target.team?-54:54),y:target.y};return {ok:true};
 }
 return {error:'Unbekannter Produktionsbefehl.'};
}
export function spawnPosition(g,b,def){
 const base=b.spawnPoint||{x:b.x+(b.team?-54:54),y:b.y};
 if(!g.options.solidBuildings||isFlying(def)||b.type!=='building')return base;
 const free=p=>p.x>=8&&p.x<=(g.worldWidth??classicWidth)-8&&p.y>=8&&p.y<=2192&&!g.buildings.some(v=>v.hp>0&&Math.abs(v.x-p.x)<48&&Math.abs(v.y-p.y)<48);
 if(free(base))return base;
 for(const radius of [20,40,60,80,100])for(let i=0;i<16;i++){const a=i*Math.PI/8,p={x:base.x+Math.cos(a)*radius,y:base.y+Math.sin(a)*radius};if(free(p))return p;}
 return null;
}
export function updateNavigation(g){
 if(!g.options.solidBuildings){g.navigation=null;return;}
 const signature=g.buildings.filter(b=>b.hp>0).map(b=>b.id+':'+b.x+':'+b.y).join('|');if(g.navigation?.signature===signature)return;
 g.navigation={signature,teams:[],obstacles:new Map()};
 for(const b of g.buildings.filter(b=>b.hp>0)){const key=Math.floor(b.x/100)+','+Math.floor(b.y/100);if(!g.navigation.obstacles.has(key))g.navigation.obstacles.set(key,[]);g.navigation.obstacles.get(key).push(b);}
 for(const team of [0,1]){
  const blocked=new Uint8Array(NX*NY),structures=g.buildings.filter(b=>b.hp>0&&(team?b.x>(g.worldWidth??classicWidth)-1800:b.x<1800));
  for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const wx=team?(g.worldWidth??classicWidth)-(x*CELL+20):x*CELL+20,wy=y*CELL+20;blocked[idx(x,y)]=structures.some(b=>Math.abs(b.x-wx)<60&&Math.abs(b.y-wy)<60)?1:0;}
  const lanes={};for(const [lane,points] of Object.entries(g.routes)){
   const worldY=points.find(p=>p.x===1760).y;
   const field=new Int16Array(NX*NY);field.fill(-1);const start=idx(NX-1,Math.floor(worldY/CELL)),queue=[start];field[start]=0;
   for(let head=0;head<queue.length;head++){const cur=queue[head],x=cur%NX,y=Math.floor(cur/NX);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy;if(a<0||a>=NX||b<0||b>=NY)continue;const next=idx(a,b);if(!blocked[next]&&field[next]<0){field[next]=field[cur]+1;queue.push(next);}}}
   lanes[lane]=field;
  }g.navigation.teams.push({blocked,lanes});
 }
}
export function groundPositionFree(g,x,y){
 const cells=g.navigation?.obstacles;if(!cells?.size)return true;const cx=Math.floor(x/100),cy=Math.floor(y/100);
 for(let a=cx-1;a<=cx+1;a++)for(let b=cy-1;b<=cy+1;b++)for(const v of cells.get(a+','+b)||[])if(v.hp>0&&Math.abs(v.x-x)<48&&Math.abs(v.y-y)<48)return false;
 return true;
}
export function navigateUnit(g,u,point){
 if(!g.options.solidBuildings){u.caged=false;return point;}
 if(isFlying(u.def)&&!u.grounded){u.caged=false;return point;}
 const rx=u.team?(g.worldWidth??classicWidth)-u.x:u.x;if(rx>=1800){u.caged=false;return point;}
 const nav=g.navigation?.teams[u.team];if(!nav)return point;
 const x=Math.max(0,Math.min(NX-1,Math.floor(rx/CELL))),y=Math.max(0,Math.min(NY-1,Math.floor(u.y/CELL))),field=nav.lanes[u.lane],current=field[idx(x,y)];
 // A unit in a blocked boundary cell may step into its nearest accessible neighbor.
 const options=[];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy;if(a>=0&&a<NX&&b>=0&&b<NY&&field[idx(a,b)]>=0)options.push({a,b,n:field[idx(a,b)]});}
 u.caged=current<0&&!options.length;if(u.caged)return null;
 // Preserve combat movement when there is no building on the next segment.
 const d=Math.hypot(point.x-u.x,point.y-u.y),step=Math.min(70,d),px=u.x+(point.x-u.x)/(d||1)*step,py=u.y+(point.y-u.y)/(d||1)*step;
 const blocked=g.buildings.some(b=>b.hp>0&&Math.abs(b.x-px)<48&&Math.abs(b.y-py)<48);
 if(!blocked&&point.x<1800&&u.team===0&&point.y>=0&&point.y<=2200&&Math.hypot(point.x-u.x,point.y-u.y)<150)return point;
 if(!blocked&&point.x>(g.worldWidth??classicWidth)-1800&&u.team===1&&Math.hypot(point.x-u.x,point.y-u.y)<150)return point;
 const next=options.sort((a,b)=>a.n-b.n)[0];if(!next)return point;
 return {x:u.team?(g.worldWidth??classicWidth)-(next.a*CELL+20):next.a*CELL+20,y:next.b*CELL+20};
}
