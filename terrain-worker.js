import {Renderer} from './renderer.js';
import {loadScenery} from './battlefield-art.js';

self.onmessage=async({data:{map,region}})=>{
  await loadScenery();
  const renderer=Object.create(Renderer.prototype);
  renderer.map=map;
  const bitmap=renderer.createTerrain(region,new OffscreenCanvas(1,1)).transferToImageBitmap();
  self.postMessage({map,region,bitmap},[bitmap]);
};
