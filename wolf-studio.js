import {WolfBatch3D} from './wolf-renderer.js';
const canvas=document.querySelector('#wolf-canvas'),stage=canvas.parentElement;
const gl=canvas.getContext('webgl',{antialias:true,alpha:true,powerPreference:'high-performance'});
const $=id=>document.getElementById(id);
let batch,mode='idle',poseTime=0,time=0,last=performance.now(),paused=false,yaw=.5,zoom=1,crowd=false,samples=[],cpuSamples=[],measureStart=0,measuring=false,statsLast=0,color=[.4,.8,.84],drag=null;
function fail(message){$('error').hidden=false;$('error').textContent=message;}
if(!gl)fail('WebGL ist nicht verfügbar. Die 2D-Spielansicht funktioniert weiterhin.');
else{
 try{batch=new WolfBatch3D(gl);}catch(e){fail('3D-Modell konnte nicht geladen werden: '+e.message);}
 if(batch){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('Die Grafikverbindung wurde unterbrochen. Bitte lade diese Modellansicht neu.');});
 function resize(){const r=stage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);}
 new ResizeObserver(resize).observe(stage);resize();
 for(const b of document.querySelectorAll('[data-pose]'))b.addEventListener('click',()=>{mode=b.dataset.pose;poseTime=0;$('timeline').value=0;crowd=false;measuring=false;paused=false;$('pause').textContent='Ⅱ Anhalten';$('load-test').textContent='1.200 Wölfe anzeigen & messen';for(const q of document.querySelectorAll('[data-pose]'))q.setAttribute('aria-pressed',String(q===b));$('pose-label').textContent=b.childNodes[0].textContent.toUpperCase();});
 $('timeline').oninput=e=>{if(measuring){measuring=false;$('result').textContent='Messung angehalten. Für einen Vergleich erneut starten.';}poseTime=Number(e.target.value);time=poseTime;paused=true;$('pause').textContent='▶ Fortsetzen';};
 $('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶ Fortsetzen':'Ⅱ Anhalten';if(measuring){measuring=false;$('result').textContent='Messung angehalten. Für einen Vergleich erneut starten.';}};
 $('zoom').oninput=e=>{zoom=Number(e.target.value);};$('team-color').oninput=e=>{color=[1,3,5].map(i=>parseInt(e.target.value.slice(i,i+2),16)/255);};
 for(const b of document.querySelectorAll('[data-detail]'))b.onclick=()=>{crowd=false;measuring=false;mode='idle';poseTime=0;paused=true;$('pause').textContent='▶ Fortsetzen';$('load-test').textContent='1.200 Wölfe anzeigen & messen';yaw=b.dataset.detail==='face'?.75:b.dataset.detail==='collar'?.15:-.35;zoom=b.dataset.detail==='coat'?1.1:1.35;$('zoom').value=zoom;$('pose-label').textContent=b.textContent.toUpperCase();for(const q of document.querySelectorAll('[data-pose]'))q.setAttribute('aria-pressed',String(q.dataset.pose==='idle'));};
 $('reset').onclick=()=>{yaw=.5;zoom=1;$('zoom').value=1;};
 canvas.onpointerdown=e=>{drag={x:e.clientX,yaw};canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(drag)yaw=drag.yaw+(e.clientX-drag.x)*.012;};canvas.onpointerup=()=>drag=null;canvas.onpointercancel=()=>drag=null;
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.6,Math.min(1.6,zoom-e.deltaY*.001));$('zoom').value=zoom;},{passive:false});
 $('load-test').onclick=()=>{crowd=!crowd;paused=false;$('pause').textContent='Ⅱ Anhalten';$('load-test').textContent=crowd?'Zurück zum einzelnen Wolf':'1.200 Wölfe anzeigen & messen';$('pose-label').textContent=crowd?'1.200 WÖLFE · GPU-ANIMATION':'EINZELMODELL';samples=[];cpuSamples=[];measureStart=performance.now();measuring=crowd;$('result').textContent=crowd?'Messung läuft: 2 s Aufwärmen + 8 s Messfenster. Bitte den Tab sichtbar lassen.':'Einzelmodell. Animation links auswählen.';};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&measuring){measuring=false;$('result').textContent='Messung abgebrochen: Tab war im Hintergrund. Für belastbare Werte erneut starten.';}});
 function frame(now){if(gl.isContextLost())return;const frameStart=performance.now(),elapsed=now-last,dt=Math.min(.1,elapsed/1000);last=now;if(!paused){const rate=crowd?1:Number($('tempo').value);time+=dt*rate;poseTime+=dt*rate;}const width=stage.clientWidth,height=stage.clientHeight;
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);batch.begin();
  const fit=crowd?Math.min(width/5600,height/2550):Math.min(width/210,height/155)*zoom,camera={x:crowd?2535:-5,y:crowd?1100:-25,zoom:1};
  if(crowd){for(let i=0;i<1200;i++)batch.add({x:(i%40)*130,y:Math.floor(i/40)*80,z:5,scale:.85,yaw:yaw,phase:time*10+i*1.73,walk:1,color},130*.85*fit);}
  else batch.add({x:0,y:0,z:5,scale:1,yaw,phase:time*(mode==='walk'?10:2),walk:mode==='walk'?1:0,windup:mode==='attack'?Math.max(0,(poseTime%1.8-1.62)/.18):0,attack:mode==='attack'?poseTime%1.8:-1,hurt:mode==='hurt'?poseTime%1.6:-1,death:mode==='death'?poseTime:-1,color},130*fit);
  const stats=batch.draw({camera,fit,width,height,time,fog:false});
  if(now-statsLast>300){statsLast=now;$('count').textContent=stats.count.toLocaleString('de-DE');$('triangles').textContent=stats.triangles.toLocaleString('de-DE');$('calls').textContent=stats.drawCalls;$('upload').textContent=(stats.uploadBytes/1024).toFixed(1)+' KB';$('method').textContent=stats.instanced?'GPU Instancing':'Kompatibilitätsmodus';}
  if(measuring&&now-measureStart>2000){samples.push(elapsed);cpuSamples.push(performance.now()-frameStart);if(now-measureStart>=10000){measuring=false;const sorted=[...samples].sort((a,b)=>a-b),avg=samples.reduce((a,b)=>a+b,0)/samples.length,cpu=cpuSamples.reduce((a,b)=>a+b,0)/cpuSamples.length;$('result').textContent=`1.200 animierte Wölfe: ${(1000/avg).toFixed(1)} FPS · p95 ${sorted[Math.floor(sorted.length*.95)].toFixed(1)} ms/Bild · CPU-Aufbereitung ${cpu.toFixed(2)} ms/Bild. ${stats.drawCalls} Draw Call(s), ${stats.lodCounts.join('/')} pro Detailstufe. Grafiktest, keine Kampf-Simulation.`;}}
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
 }
}
