import {classicWidth} from './map-size.js';
// Explicit test values; player orders use the same simulation clock as combat.
export const WORKER_RULES={speed:280,reach:90,repairHP:24,repairFraction:.25};
const workerDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const workerInCamp=(w,width=classicWidth)=>Number.isFinite(w.x)&&Number.isFinite(w.y)&&w.y>=0&&w.y<=2200&&(w.team?w.x>=width-1800&&w.x<=width:w.x>=0&&w.x<=1800);
export function returnWorkerToCamp(g,p){
 const w=p.worker;if(workerInCamp(w,g.worldWidth))return false;
 const home={x:p.team?(g.worldWidth??classicWidth)-750:750,y:600+p.id%4*110};let destination=home;
 if(!workerFree(g,home,true)){
  const candidates=[];for(let y=20;y<2200;y+=40)for(let x=20;x<1800;x+=40){const point={x:p.team?(g.worldWidth??classicWidth)-x:x,y};if(workerFree(g,point,true))candidates.push(point);}
  candidates.sort((a,b)=>workerDistance(a,home)-workerDistance(b,home));destination=candidates[0]||home;
 }
 stopWorker(g,p.id);Object.assign(w,destination,{lane:destination.y<1100?'north':'south',activity:'Zurück ins Lager teleportiert'});
 g.effects.push({type:'spawn',...destination,team:p.team,life:.7,maxLife:.7});return true;
}
export function workerFree(g,p,solid=g.options.solidBuildings){return p.x>=10&&p.x<=(g.worldWidth??classicWidth)-10&&p.y>=10&&p.y<=2190&&(!solid||!g.buildings.some(b=>b.hp>0&&Math.abs(b.x-p.x)<48&&Math.abs(b.y-p.y)<48)&&!g.castles.some(c=>c.hp>0&&workerDistance(c,p)<300));}
const workerReach=t=>t.type==='castle'?330:WORKER_RULES.reach;
export function stopWorker(g,owner=0){const w=g.players[owner]?.worker;if(!w)return;w.orders=[];w.route=null;w.retryAt=0;w.workTarget=null;w.activity='Bereit';}
export function orderWorker(g,owner,order,append=false){
 const w=g.players[owner]?.worker;if(!w||g.winner!==null)return {error:'Kein Arbeiter verfügbar.'};
 if(order.kind==='move'&&(!Number.isFinite(order.x)||!Number.isFinite(order.y)||!workerFree(g,order)))return {error:'Freien Boden als Laufziel wählen.'};
 if(order.kind!=='move'){
  const t=[...g.buildings,...g.castles].find(b=>b.id===order.target&&b.hp>0&&b.team===w.team);
  if(t?.buildLeft>0)return {error:'Dieses Gebäude wird bereits selbstständig gebaut.'};
  if(!t)return {error:'Beschädigtes verbündetes Gebäude wählen.'};
  if(!(t.buildLeft>0)&&t.hp>=t.maxHP)return {error:'Dieses Gebäude ist bereits vollständig repariert.'};
 }
 if(!append)stopWorker(g,owner);
 (w.orders??=[]).push({...order});return {ok:true};
}
// Building collision is optional. Only solid-layout games need the navigation grid.
function workerRoute(g,w,target,reach){
 if(!g.options.solidBuildings)return [{x:target.x,y:target.y}];
 const size=40,nx=Math.ceil(g.worldWidth/size),ny=55,index=(x,y)=>y*nx+x,point=i=>({x:(i%nx)*size+20,y:Math.floor(i/nx)*size+20});
 const start=index(Math.min(nx-1,Math.floor(w.x/size)),Math.min(ny-1,Math.floor(w.y/size)));
 const previous=new Int32Array(nx*ny).fill(-2),queue=[start];previous[start]=-1;let end=-1;
 for(let head=0;head<queue.length;head++){
  const at=queue[head],p=point(at);
  if(workerDistance(p,target)<=reach&&workerFree(g,p)){end=at;break;}
  const x=at%nx,y=Math.floor(at/nx);
  for(const [xx,yy] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
   if(xx<0||xx>=nx||yy<0||yy>=ny)continue;const next=index(xx,yy),q=point(next);
   if(previous[next]!==-2||!workerFree(g,q)||!workerFree(g,{x:(p.x+q.x)/2,y:(p.y+q.y)/2}))continue;
   previous[next]=at;queue.push(next);
  }
 }
 if(end<0)return null;const route=[];
 for(let at=end;at!==start;at=previous[at])route.push(point(at));
 route.reverse();if(reach===30)route.push({x:target.x,y:target.y});return route;
}
export function tickWorkers(g,dt){
 for(const p of g.players){
  const w=p.worker;if(returnWorkerToCamp(g,p))continue;w.workTarget=null;const order=w.orders?.[0];if(!order){w.activity='Bereit';continue;}
  const target=order.kind==='move'?order:[...g.buildings,...g.castles].find(b=>b.id===order.target&&b.hp>0&&b.team===p.team);
  const done=()=>{w.orders.shift();w.route=null;w.retryAt=0;w.activity='Bereit';};
  if(!target||order.kind!=='move'&&target.buildLeft<=0&&target.hp>=target.maxHP){done();continue;}
  const reach=order.kind==='move'?2:workerReach(target);
  if(workerDistance(w,target)>reach){
   const signature=g.options.solidBuildings?g.buildings.filter(b=>b.hp>0).map(b=>b.id).join(','):'';
   if(!w.route||w.routeSignature!==signature){
    if(w.retryAt>g.time&&w.routeSignature===signature){w.activity='Weg blockiert';continue;}
    w.route=workerRoute(g,w,target,order.kind==='move'?30:reach-8);w.routeSignature=signature;
    if(!w.route){w.retryAt=g.time+1;w.activity='Weg blockiert';continue;}
   }
   const beforeX=w.x,beforeY=w.y;
   let remaining=WORKER_RULES.speed*dt;
   while(w.route.length&&remaining>0){const step=w.route[0],d=workerDistance(w,step),n=Math.min(d,remaining);if(d){w.x+=(step.x-w.x)*n/d;w.y+=(step.y-w.y)*n/d;}remaining-=n;if(d<=n+.001)w.route.shift();if(returnWorkerToCamp(g,p))break;}
   if(!workerInCamp(w,g.worldWidth)||!w.orders?.length)continue;
   if((p.race==='Frostmark'||p.race==='Clockwork')&&(beforeX!==w.x||beforeY!==w.y)){
     w.visualMoveYaw=Math.atan2(w.y-beforeY,w.x-beforeX);w.visualMoveAt=g.time;
     w.visualTravel=(w.visualTravel||0)+Math.hypot(w.x-beforeX,w.y-beforeY);
   }
   if(!w.route.length)w.route=null;w.lane=w.y<1100?'north':'south';w.activity='Unterwegs';continue;
  }
  if(order.kind==='move'){done();continue;}
  if(target.buildLeft>0){done();continue;}
  const goldRate=target.type==='castle'?1/WORKER_RULES.repairHP:(target.investedGold||target.def?.gold||0)*WORKER_RULES.repairFraction/target.maxHP;
  const woodRate=target.type==='castle'?0:(target.investedWood||target.def?.wood||0)*WORKER_RULES.repairFraction/target.maxHP;
  const hp=Math.max(0,Math.min(WORKER_RULES.repairHP*dt,target.maxHP-target.hp,goldRate?p.gold/goldRate:Infinity,woodRate?p.wood/woodRate:Infinity));
  if(hp<=0){w.activity='Reparatur wartet auf Ressourcen';continue;}
  p.gold=Math.max(0,p.gold-hp*goldRate);p.wood=Math.max(0,p.wood-hp*woodRate);target.hp=Math.min(target.maxHP,target.hp+hp);
  if(p.race==='Frostmark'||p.race==='Clockwork')w.visualWorkYaw=Math.atan2(target.y-w.y,target.x-w.x);
  w.workTarget=target.id;w.activity='Repariert: '+(target.def?.name||'Schloss');
 }
}
