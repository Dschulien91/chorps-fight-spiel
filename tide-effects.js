const tideMotifs={
 'Mythic Ward':'shell','Toxic Spit':'venom','Ghastly Brood':'eggs','Groundquake':'rift',
 'Recovery Aura':'pearl','Rock Smash':'shards','Spikeshell':'spines','Gorging Frenzy':'claws',
 'Gooey':'slime','Fork-Spear Assault':'fork','Cleanse':'ripple','Summon Crayfish':'pincers',
 'Enthralling Chant':'chant','Tidal Wall':'crest','Sweeping Exhale':'spray','Tide Rush':'stream'
};
const tideColors={shell:'#e7ccff',venom:'#9ce460',eggs:'#92dfad',rift:'#cca571',pearl:'#acebcd',shards:'#dda773',spines:'#ffbc8d',claws:'#fc8d78',slime:'#91e0a3',fork:'#f3c17f',ripple:'#e7f9ff',pincers:'#ff966b',chant:'#c3a5f8',crest:'#79e7f6',spray:'#9ceef6',stream:'#96d8ff'};
function tideStroke(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function tideRing(c,x,y,rx,ry,filled=false){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(filled)c.fill();else c.stroke();}
export function drawTidePulse(c,name,x,y,p){
 const motif=tideMotifs[name];if(!motif)return false;
 const r=9+23*p;
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,4*(1-p));c.lineCap='round';c.lineJoin='round';c.lineWidth=2.2;
 c.strokeStyle=c.fillStyle=tideColors[motif];
 switch(motif){
 case 'shell':case 'spines':{
   tideRing(c,0,-7,14,11);
   for(let i=0;i<7;i++){const a=Math.PI*(1+i/6),dx=Math.cos(a),dy=Math.sin(a);
     tideStroke(c,[[dx*3,0],[dx*12,-5+dy*9],[dx*(motif==='spines'?21:15),-7+dy*16]]);}
   break;}
 case 'venom':case 'slime':case 'eggs':{
   for(let i=0;i<5;i++){const a=i*2.4,xx=Math.cos(a)*r*.55,yy=Math.sin(a)*r*.25-(motif==='venom'?p*12:2);
     tideRing(c,xx,yy,motif==='eggs'?5:3+i%3,motif==='eggs'?7:3,motif==='slime');}
   break;}
 case 'rift':case 'shards':{
   for(let i=0;i<7;i++){const a=i*.898,dx=Math.cos(a)*r,dy=Math.sin(a)*r*.48;
     tideStroke(c,[[0,2],[dx*.4,dy*.65+2],[dx*.62,dy*.5-2],[dx,dy]]);
     if(motif==='shards')tideStroke(c,[[dx,dy-5],[dx+4,dy-10-p*6],[dx+6,dy-4],[dx,dy-5]]);}
   break;}
 case 'pincers':case 'claws':case 'fork':{
   if(motif==='pincers')for(const side of [-1,1]){tideStroke(c,[[side*6,6],[side*16,-4],[side*11,-16]]);tideStroke(c,[[side*16,-4],[side*19,-12]]);}
   else for(let i=-1;i<=1;i++)tideStroke(c,[[i*7-r*.45,6+i*2],[i*7+4,-1],[i*7+r*.6,-13-i*i*2]]);
   break;}
 case 'pearl':case 'ripple':case 'chant':{
   for(let i=0;i<3;i++)tideRing(c,0,-i*(motif==='chant'?7:2),r*(1-i*.24),r*(1-i*.24)*.43);
   if(motif==='pearl'){tideRing(c,0,-12-p*6,4,4,true);tideStroke(c,[[-5,-12-p*6],[5,-12-p*6]]);}
   break;}
 case 'crest':case 'spray':case 'stream':{
   for(let i=0;i<4;i++)tideStroke(c,[[-r,i*4-8],[-r*.3,i*4-12],[r*.3,i*4-5],[r,i*4-12-(motif==='stream'?r*.4:0)]]);
   break;}
 }
 c.restore();return true;
}
const tideTrailNames={venom:'venom',conch:'conch',stone:'stone',current:'current',surf:'current','Sweeping Exhale':'current','Tidecaller Cleanse':'conch','Tidecaller Chant':'chant'};
export function drawTideTrail(c,e,p){
 const kind=tideTrailNames[e.spell];if(!kind)return false;
 const dx=e.tx-e.x,dy=e.ty-e.y;
 c.save();c.translate(e.x+dx*p,e.y+dy*p-(kind==='stone'?32*Math.sin(p*Math.PI):0));c.rotate(Math.atan2(dy,dx));c.lineWidth=2;
 c.strokeStyle=kind==='venom'?'#a4db65':kind==='chant'?'#d9afff':'#b5f6f1';c.fillStyle=kind==='venom'?'#67ad49':kind==='stone'?'#997f65':'#58bbd6';
 if(kind==='stone'){c.rotate(p*7);c.beginPath();c.moveTo(-7,-3);c.lineTo(-2,-7);c.lineTo(6,-5);c.lineTo(8,3);c.lineTo(0,7);c.lineTo(-7,2);c.closePath();c.fill();c.strokeStyle='#d6c9a9';c.stroke();}
 else if(kind==='venom'){tideRing(c,0,0,6,3,true);tideRing(c,-8,0,2.5,2,true);tideRing(c,-13,-2,1,1,true);}
 else for(let i=0;i<3;i++){const x=-8*i;if(kind==='conch'||kind==='chant')tideRing(c,x,0,2+i,4+i);else tideStroke(c,[[x-6,0],[x-2,-2],[x+3,1],[x+6,-1]]);}
 c.restore();return true;
}
export function drawTideWall(c,projectile,time){
 c.save();c.translate(projectile.x,projectile.y);c.rotate(Math.atan2(projectile.ty-projectile.fromY,projectile.tx-projectile.fromX));
 c.fillStyle='#3590abb8';c.strokeStyle='#bceff6';c.lineWidth=3;
 c.beginPath();c.moveTo(-7,-40);
 for(let i=0;i<=12;i++){const y=-40+i*80/12;c.lineTo(5+Math.cos(y*.22-time*8)*3,y);}
 c.lineTo(-10,35);c.quadraticCurveTo(-22,0,-7,-40);c.closePath();c.fill();c.stroke();c.restore();
}
