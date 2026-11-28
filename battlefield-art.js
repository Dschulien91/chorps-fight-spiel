const sceneryPaths={
  wreck:"art/battlefield/siege-wreck.webp",terrace:"art/battlefield/terrace.webp",
  keepEast:"art/battlefield/east-keep.webp",river:"art/battlefield/river.webp",rampart:"art/battlefield/rampart.webp",
  northBridge:"art/battlefield/north-bridge.webp",southBridge:"art/battlefield/south-bridge.webp",
  lake:"art/battlefield/lake.webp", keep:"art/battlefield/keep.webp", meadow:"art/battlefield/meadow.webp",
  groves:"art/battlefield/groves.webp", paving:"art/battlefield/paving.webp"
};
const scenery={};
let sceneryLoading;
export function loadScenery(){
  return sceneryLoading??=Promise.all(Object.entries(sceneryPaths).map(async([name,url])=>{
    try{
      let image;
      if(typeof Image==='undefined'){
        const response=await fetch(url);
        if(!response.ok)return;
        image=await createImageBitmap(await response.blob());
      }else{
        image=new Image();image.src=url;await image.decode();
      }
      scenery[name]=image;
      if(name==='rampart'){
        const canvas=typeof document==='undefined'?new OffscreenCanvas(image.width,image.height):document.createElement('canvas');
        canvas.width=image.width;canvas.height=image.height;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(image,0,0);
        const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),data=pixels.data;
        for(let i=0;i<data.length;i+=4){
          const l=data[i]*.299+data[i+1]*.587+data[i+2]*.114;
          // Cool charcoal stone with a silver edge on sunlit details.
          const tone=12+.72*255*Math.pow(l/255,1.52);
          data[i]=tone*.88;data[i+1]=tone*.95;data[i+2]=tone*1.06;
        }
        ctx.putImageData(pixels,0,0);scenery[name+'East']=canvas;
      }
    }catch{/* Vector terrain remains available while artwork is unavailable. */}
  }));
}
export function terrainMaterial(c,key,scale){
  if(!scenery[key])return null;
  const pattern=c.createPattern(scenery[key],'repeat');
  pattern.setTransform(new DOMMatrix().scale(scale));
  return pattern;
}
export function paintMeadow(c,w,h){
  const grass=terrainMaterial(c,'meadow',.68);
  if(!grass)return;
  c.save();c.globalAlpha=.72;c.fillStyle=grass;c.fillRect(0,0,w,h);c.restore();
}
const woodlandParts=[[18,6,432,488],[472,18,563,463],[1042,78,469,390],[7,524,448,472],[460,504,547,479],[1016,554,514,414]];
export function paintWoodland(c,index,x,y,width,displayHeight){
  if(index===5&&scenery.lake){
    const height=displayHeight??width*scenery.lake.height/scenery.lake.width;
    c.drawImage(scenery.lake,x-width/2,y-height*.76,width,height);
    return true;
  }
  if(!scenery.groves)return false;
  const [sx,sy,w,h]=woodlandParts[index],height=displayHeight??width*h/w;
  c.drawImage(scenery.groves,sx,sy,w,h,x-width/2,y-height*.76,width,height);
  return true;
}
export function paintKeep(c,castle){
  if(!scenery.keep)return false;
  const {x,y,team,hp,maxHP}=castle;
  const width=540,height=width*scenery.keep.height/scenery.keep.width,bottom=y+178;
  c.save();c.translate(x,bottom);
  c.fillStyle='rgba(26,36,24,.30)';c.beginPath();c.ellipse(6,-20,width*.50,60,0,0,Math.PI*2);c.fill();
  c.drawImage(team&&scenery.keepEast||scenery.keep,-width/2,-height,width,height);
  const accent=team?'#db725c':'#56c6aa';
  for(const offset of [-.36,.36]){
    const px=width*offset,py=-height*.37;
    c.fillStyle=accent;c.strokeStyle='#554939';c.lineWidth=2;
    c.beginPath();c.moveTo(px-11,py);c.lineTo(px+11,py);c.lineTo(px+11,py+43);c.lineTo(px,py+54);c.lineTo(px-11,py+43);c.closePath();c.fill();c.stroke();
    c.fillStyle='#efdb9d';c.fillRect(px-2,py+8,4,19);c.fillRect(px-6,py+14,12,3);
  }
  c.fillStyle='#1e3227';c.fillRect(-210,46,420,22);
  c.fillStyle=accent;c.fillRect(-207,49,414*Math.min(1,Math.max(0,hp/maxHP)),16);
  c.restore();return true;
}

// Both the terrain tiles and the decorative margin draw the same outcrops
// in world coordinates, including stones that straddle a tile or map edge.
export function paintKeepOutcrops(c,w,h){
  for(const team of [0,1]){
    c.save();
    if(team){c.translate(w,0);c.scale(-1,1);}
    const rocks=[];
    for(const south of [false,true]){
      const rim=south?h:0;
      const bank=(x,offset,width,height,flip)=>rocks.push([x,rim+(south?offset:-offset),width,height,flip]);
      // Offset the foothills behind the crest and leave gaps between spurs.
      bank(115,98,420,237,true);bank(385,158,290,220,false);
      bank(610,64,245,150,false);bank(960,166,335,190,true);
      bank(1230,45,187,109,true);bank(1510,98,225,135,false);
      bank(145,south?12:-46,205,125,false);bank(432,south?3:-36,114,73,true);
      bank(745,32,95,56,true);bank(1085,22,150,98,false);
    }
    for(const [y,width,height] of [[275,242,187],[523,155,122],[845,250,210],[1050,326,224],[1240,286,213],[1515,195,166],[1810,268,194],[2000,160,110]]){
      rocks.push([55-width*.48,y,width,height,y%2===0],[40-width*.26,y+49,width*.49,height*.46,y%2!==0]);
    }
    rocks.sort((a,b)=>a[1]+a[3]*.24-b[1]-b[3]*.24);
    for(const [x,y,width,height,flip] of rocks){
      c.save();c.translate(x,y);if(flip)c.scale(-1,1);
      paintWoodland(c,2,0,0,width,height);c.restore();
    }
    c.restore();
  }
}

export function paintRampart(c,x1,y1,x2,y2,east){
  if(!scenery.rampart)return false;
  // Draw each course in a consistent orientation on the mirrored banks.
  if(x1>x2||y1>y2){[x1,x2]=[x2,x1];[y1,y2]=[y2,y1];}
  const length=Math.hypot(x2-x1,y2-y1),pieces=Math.ceil(length/205),span=length/pieces;
  c.save();c.translate(x1,y1);c.rotate(Math.atan2(y2-y1,x2-x1));
  for(let i=0;i<pieces;i++)c.drawImage(east&&scenery.rampartEast||scenery.rampart,span*i-1,-28,span+2,48);
  c.restore();return true;
}
export function paintRiverCrossing(c,width,height,north,south,rand){
  const mid=width/2;
  const center=y=>mid+57*Math.sin((y-north)*Math.PI/(south-north))*Math.cos(y/420);
  const bankWidth=y=>150+13*Math.sin(y/86)+9*Math.cos(y/59);
  const bank=(y,side)=>center(y)+side*bankWidth(y);
  const points=[];
  for(const side of [-1,1]){
    for(let i=0;i<=112;i++){
      const y=-10+(side<0?i:112-i)*(height+20)/112;
      points.push([bank(y,side),y]);
    }
  }
  c.save();c.beginPath();for(const [i,[x,y]] of points.entries())i?c.lineTo(x,y):c.moveTo(x,y);
  c.closePath();c.lineJoin='round';c.strokeStyle='#736e4c';c.lineWidth=16;c.stroke();
  c.fillStyle=terrainMaterial(c,'river',.83)||'#356e70';c.fill();
  c.strokeStyle='#9cbea58c';c.lineWidth=4;c.stroke();c.restore();
  for(let i=0;i<235;i++){
    const y=rand()*height,side=rand()>.5?1:-1,x=bank(y,side)+side*(rand()*17-7),r=2+rand()*6;
    c.fillStyle=i%3?'#777b66':'#a39a7e';c.beginPath();c.ellipse(x,y,r*1.5,r,-.48,0,Math.PI*2);c.fill();
  }
  for(const [y,image] of [[north,scenery.northBridge],[south,scenery.southBridge]]){
    if(image)c.drawImage(image,mid-260,y-188,520,376);
    else{c.fillStyle='#92836b';c.fillRect(mid-260,y-133,520,266);}
  }
}

export function paintTerraceFace(c,x,start,end,inward,taperStart,taperEnd){
  const stone=scenery.terrace;
  const count=Math.ceil((end-start)/242),span=(end-start)/count;
  c.save();c.translate(x,start);c.transform(0,1,inward,0,0,0);
  const len=end-start;
  c.beginPath();c.moveTo(0,0);c.lineTo(len,0);
  if(taperEnd)c.bezierCurveTo(len-12,5,len-22,62,len-58,72);else c.lineTo(len,72);
  if(taperStart){c.lineTo(58,72);c.bezierCurveTo(26,62,12,5,0,0);}else c.lineTo(0,72);
  c.closePath();c.clip();
  const shadow=c.createLinearGradient(0,0,0,72);
  shadow.addColorStop(0,'#22281fd4');shadow.addColorStop(1,'#22281f00');
  c.fillStyle=shadow;c.fillRect(0,0,end-start,72);
  if(stone)for(let i=0;i<count;i++)c.drawImage(stone,i*span-1,0,span+2,57);
  c.restore();
}

// Keep the ledge anchored under the parapet. Its front face is taller
// towards the castle, where two terraces meet the valley floor.
export function paintCourtRim(c,left,right,y,depth){
  const count=Math.ceil((right-left)/238),span=(right-left)/count;
  c.save();c.translate(left,y);c.scale(1,Math.sign(depth));
  const height=Math.abs(depth),shadow=c.createLinearGradient(0,0,0,height+8);
  shadow.addColorStop(0,'#28281ec9');shadow.addColorStop(.7,'#30332262');shadow.addColorStop(1,'#30332200');
  c.fillStyle=shadow;c.fillRect(0,0,right-left,height+8);
  if(scenery.terrace)for(let i=0;i<count;i++){
    c.save();c.translate(i*span+(i%2?span:0),0);c.scale(i%2?-1:1,1);
    c.drawImage(scenery.terrace,-.5,-2,span+1,height);c.restore();
  }
  c.restore();
}

export function paintRoadImpact(c,x,y,r,seed){
  let state=seed;
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  c.save();c.translate(x,y);c.scale(r,r*.58);c.rotate(-.13);
  const rim=Array.from({length:25},(_,i)=>{
    const a=i*2*Math.PI/25,d=.82+rand()*.2;return [Math.cos(a)*d,Math.sin(a)*d];
  });
  c.beginPath();rim.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.closePath();
  const soil=c.createRadialGradient(-.12,-.18,.08,0,0,1);
  soil.addColorStop(0,'#403d31');soil.addColorStop(.62,'#615741');soil.addColorStop(.84,'#837352');soil.addColorStop(1,'#a59672');
  c.fillStyle=soil;c.fill();
  for(let i=0;i<76;i++){
    const a=rand()*Math.PI*2,d=i<46?.8+rand()*.48:rand()*.78,size=.024+rand()*.08;
    c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d);c.rotate(rand()*3);
    c.fillStyle='#4c4839';c.fillRect(0,.022,size*1.45,size);
    c.fillStyle=['#968c70','#b1a487','#79745f','#71654e'][i%4];c.fillRect(0,0,size*1.45,size);c.restore();
  }
  c.restore();
}

export function paintBrokenCart(c,x,y){
  c.save();c.translate(x,y);c.rotate(.18);
  c.fillStyle='#24332255';c.beginPath();c.ellipse(0,6,40,12,0,0,Math.PI*2);c.fill();
  const timber=(x,y,w,h)=>{c.fillStyle='#4c4030';c.fillRect(x,y,w,h);c.fillStyle='#ad9064';c.fillRect(x,y,w,2);};
  timber(-31,-3,69,4);timber(-32,7,55,4);
  for(let i=0;i<5;i++)timber(-23+i*7,-14+i%3,6,24-i%2*6);
  for(const [wx,wy] of [[-18,12],[27,-14]]){
    c.save();c.translate(wx,wy);c.scale(1,.72);c.strokeStyle='#514533';c.lineWidth=2;
    for(let i=0;i<4;i++){c.rotate(Math.PI/4);c.beginPath();c.moveTo(-10,0);c.lineTo(10,0);c.stroke();}
    c.lineWidth=4;c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.stroke();c.strokeStyle='#ab9875';c.lineWidth=1;c.stroke();c.restore();
  }
  c.restore();
}

export function paintLaneRamp(c,x,y,direction,length,width){
  c.save();c.translate(x,y);c.scale(-direction,1);
  // Shade the existing paving itself. The shoulders rise gradually towards the castle.
  const shade=c.createLinearGradient(0,0,length,0);
  shade.addColorStop(0,'#211c1400');shade.addColorStop(.20,'#211c142a');
  shade.addColorStop(.85,'#fff2b614');shade.addColorStop(1,'#fff2b600');
  c.fillStyle=shade;c.fillRect(0,-width/2,length,width);
  c.restore();
}

export function paintSiegeWreck(c,x,y,width){
  const im=scenery.wreck;if(im)c.drawImage(im,x-width/2,y-width*.35,width,width*im.height/im.width);
}
