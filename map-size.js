export const classicWidth=7200;
export const courtyardX=x=>x<=1900?x:x>=classicWidth-1900?x+(classicWidth-3800)*.5:1900+(x-1900)*1.5;
export const mapWidth=map=>map==='courts'?courtyardX(classicWidth):classicWidth;

// Positions measured from the nearest base edge, shared by walls and terrain.
export const courtWalls=[1900,2770];
export const courtRampLength=120;
export function courtElevation(x,onRamp=false){
  const distance=Math.min(x,mapWidth('courts')-x);
  return courtWalls.reduce((level,wall)=>{
    const rise=courtyardX(wall)-distance;
    return level+(onRamp?Math.max(0,Math.min(1,rise/courtRampLength)):Number(rise>=0));
  },0);
}
export function unitGroundScale(map,x,y){
  if(map!=='courts'||y<66||y>2134)return 1;
  const edge=Math.min(x,mapWidth(map)-x);
  if(edge<45)return 1;
  return 1+.095*courtElevation(x,true);
}
