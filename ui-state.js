// Preserve reading position and focus when live economy or production values change.
export function cameraMotion(keys,dt,speed=650){
 const x=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 const y=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 const length=Math.hypot(x,y)||1;return {x:x/length*speed*dt,y:y/length*speed*dt};
}
export function stablePanelHTML(host,html){
 if(host.__renderedHTML===html)return;
 const top=host.scrollTop,left=host.scrollLeft,active=host.ownerDocument?.activeElement;
 const focus=active&&host.contains(active)?[...active.attributes].filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value]):null;
 host.innerHTML=html;host.__renderedHTML=html;
 if(focus?.length){const candidate=[...host.querySelectorAll('button')].find(b=>focus.every(([k,v])=>b.getAttribute(k)===v));candidate?.focus({preventScroll:true});}
 host.scrollTop=top;host.scrollLeft=left;
}
