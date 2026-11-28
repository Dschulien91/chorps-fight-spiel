const bambooPalette={
 'Mending Mist':['mist','#acebc3'],
 'Salvo':['comet','#b7e4a5'],
 'The Finest Workmanship':['shield','#e5cf87'],
 'Mythic Ward':['shield','#ffd593'],
 'Hammered':['cask','#fcc283'],
 'Free Ale':['cup','#ddb66d'],
 'Merry':['cup','#dcb36d'],
 'Sloshed':['cup','#f0af7a'],
 'Hold my ale, watch this.':['crack','#efad58'],
 'Reeling Impact':['crack','#f4be80'],
 'Overload':['lightning','#a3e5cf'],
 'Custom Shell':['comet','#95ebcb'],
 'Tipsy Disc':['disc','#a8f0a2'],
 'Morning After':['spiral','#b19cc9'],
 'Resonant Stride':['blink','#ffb088'],
 'Resonant Clone':['blink','#ffb088'],
 'Celestial Bombard':['comet','#e2d483'],
 'Storm Fist':['lightning','#c0f3ff'],
 'Wilting Touch':['wilt','#c281e7'],
};
const bambooTrails={
 'jade-mist':'mist','mist-bolt':'mist','Mending Mist':'mist','jade-disc':'disc','Tipsy Disc':'disc',
 'barrel-shot':'cask','puff-shell':'comet','Custom Shell':'comet','ember-orb':'ember',
 'Salvo':'comet','Mist Ship Salvo':'comet','Celestial Bombard':'comet','Wilting Touch':'wilt','Storm Fist':'lightning'
};
function bambooLine(c,pts,color,width=2){
 c.beginPath();c.moveTo(...pts[0]);
 for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function bambooEllipse(c,x,y,rx,ry,color,fill=false){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
 if(fill){c.fillStyle=color;c.fill();}else{c.strokeStyle=color;c.stroke();}
}
export function drawBambooPulse(c,name,x,y,p){
 const style=bambooPalette[name];if(!style)return false;
 const [shape,tint]=style;
 const radius=10+46*p;
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(1-p)*4);c.lineWidth=2;
 switch(shape){
  case 'mist':
   for(let i=0;i<5;i++){const angle=i*1.257+p*2;const dx=Math.cos(angle)*radius*.52,dy=Math.sin(angle)*radius*.24-p*18;
    bambooEllipse(c,dx,dy,5+4*p,2.3,tint);bambooLine(c,[[dx-2,dy],[dx+2,dy],[dx,dy-3]],'#f1ffdc',1);}
   break;
  case 'disc':
   c.rotate(p*Math.PI*2);bambooEllipse(c,0,-6,12+16*p,6+7*p,tint);
   for(let i=0;i<4;i++){c.rotate(Math.PI/2);bambooLine(c,[[8,0],[12,3],[17,0]],'#e4ffbe',2);}
   break;
  case 'lightning':
   bambooLine(c,[[5,-87*(1-p)-26],[-13,-36],[5,-25],[-6,-14],[0,4]],tint,3.5);
   bambooEllipse(c,0,4,radius*.68,radius*.31,tint);break;
  case 'crack':case 'comet':
   bambooEllipse(c,0,1,radius,radius*.46,tint);
   for(let i=0;i<7;i++){
    const phi=i*2.39996,dx=Math.cos(phi)*radius,dy=Math.sin(phi)*radius*.43;
    bambooLine(c,[[dx*.42,dy*.42],[dx*.82,dy-4-i],[dx,dy-10-i]],i%2?tint:'#fff1b2',1.7);
   }break;
  case 'blink':case 'spiral':case 'wilt':
   for(let i=0;i<7;i++){const a=p*4+i*.95,dx=Math.cos(a)*radius*.56,dy=Math.sin(a)*radius*.26-p*13;
    bambooLine(c,[[dx*.74,dy-5],[dx,dy],[dx+2,dy+5]],tint,2.6);}
   if(shape==='blink')bambooEllipse(c,0,4,radius,radius*.38,tint);
   break;
  case 'shield':
   bambooLine(c,[[-14,-17],[0,-21],[14,-17],[11,0],[0,12],[-11,0],[-14,-17]],tint,3);
   bambooEllipse(c,0,-6,4,6,'#ffefca');break;
  case 'cask':case 'cup':{
   const y=-p*22;
   bambooLine(c,[[-10,y-8],[-7,y+7],[7,y+7],[10,y-8],[-10,y-8]],tint,2.6);
   bambooEllipse(c,0,y-7,10,3,'#fff1bb');
   bambooLine(c,[[9,y-5],[15,y-3],[12,y+3],[7,y+4]],tint);
   break;}
 }
 c.restore();return true;
}
export function drawBambooTrail(c,e,p){
 const style=bambooTrails[e.spell];if(!style)return false;
 const dx=e.tx-e.x,dy=e.ty-e.y;
 const arc=style==='cask'?Math.sin(Math.PI*p)*37:0;
 const x=e.x+p*dx,y=e.y+p*dy-arc;const color=style==='ember'?'#ffad77':style==='wilt'?'#c987e4':'#b7eeba';
 c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
 if(style==='disc'){bambooEllipse(c,0,0,10,3.5,'#a7df8c',true);bambooEllipse(c,0,0,8,3,'#edfbc3');}
 else if(style==='cask'){c.rotate(p*10);bambooEllipse(c,0,0,7,5,'#a56a3e',true);bambooLine(c,[[-4,-4],[-4,4]],'#efcc8a',2);bambooLine(c,[[4,-4],[4,4]],'#efcc8a',2);}
 else if(style==='lightning'){bambooLine(c,[[-29,0],[-21,6],[-11,-3],[0,0]],'#bbf4ff',3);}
 else{
  for(let i=3;i>=0;i--){const radius=3+Math.sin(i*.55+p*2);
   bambooEllipse(c,-i*7,Math.sin(i*2+p*6)*3,radius+1,radius*.65,color,i===0);
  }
 }
 c.restore();return true;
}
