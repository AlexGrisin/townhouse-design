// Canonical model generator. Only geometry inputs and this module invalidate the GLB cache.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
export const geometryHTML=`<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyGeometry} from '/js/geometry.js';
import {collectDetailStats} from '/js/furniture-detail.js';
const loader=new GLTFLoader();
const inventory=root=>{root.updateMatrixWorld(true);const out=[];root.traverse(o=>{if(o.isMesh){const b=new THREE.Box3().setFromObject(o);const min=b.min.toArray(),max=b.max.toArray();if([...min,...max].some(v=>!Number.isFinite(v)))throw Error('Nonfinite geometry '+o.name);out.push({name:o.name,min,max})}});return out};
window.buildFloor=async(floor,file)=>{
 const {scene}=await loader.loadAsync('/models/'+file);
 applyGeometry(THREE,RoundedBoxGeometry,scene,floor);
 const objects=inventory(scene);
 const has=n=>objects.some(o=>o.name.includes(n));
 const count=re=>objects.filter(o=>re.test(o.name)).length;
 const assert=(ok,msg)=>{if(!ok)throw Error(floor+': '+msg)};
 assert(objects.length>150,'Unexpectedly few meshes');
 assert(scene.userData.detailStats?.rounded>0,'No furniture details generated');
 if(floor==='1')assert(scene.userData.detailStats.seams>0,'Missing upholstery seams');
 if(floor==='−1'){assert(has('washer glass')&&has('dryer glass')&&has('basement refrigerator upper door'),'Missing appliances');assert(count(/^V21 B1 (stair|winder)/)===9,'Basement tread count');}
 if(floor==='1'){for(const name of ['kitchen refrigerator upper door','oven glass','microwave glass','dishwasher door','integrated freezer front','V23 hall mirror'])assert(has(name),'Missing '+name);assert(count(/^V21 F1 /)===15,'First-floor tread count');}
 if(floor==='2'){
  assert(has('V23 bedroom mirror')&&has('V23 dressing mirror'),'Missing mirrors');
  const shelf=objects.filter(o=>o.name.startsWith('V28 hall shelf '));
  const display=objects.filter(o=>o.name.startsWith('V23 display 74 '));
  assert(shelf.length===7&&display.length>=7,'Missing hall shelf or display parts');
  const limits=rows=>[Math.min(...rows.map(o=>o.min[0])),Math.max(...rows.map(o=>o.max[0]))];
  const [l,r]=limits(shelf),[dl,dr]=limits(display);
  assert(Math.abs(r-l-.430)<.002&&Math.abs(l-dr)<.002&&Math.abs(r-dl-1.501)<.005,'Hall shelf must adjoin display, combined 1500 mm');
  assert(shelf.every(o=>o.min[2]>=4.003&&o.max[2]<=4.374),'Shelf intrudes into corridor or wall');
  const glass=display.find(o=>o.name.endsWith('glass')),back=display.find(o=>o.name.endsWith('back'));
  assert(glass&&back&&glass.max[2]<back.min[2],'Display glass faces wrong direction');
  const mirror=objects.find(o=>o.name==='V23 dressing mirror');
  assert(mirror.min[2]>=4.509&&mirror.max[2]<=4.523,'Dressing mirror must be outside partition');
  assert(!objects.some(o=>/^F2_cabinet_(72|top_73)_detail/.test(o.name)),'Old misplaced corridor furniture remains');
 }
 if(floor==='1'||floor==='2'){
  const prefix=floor==='1'?'V29 descent B1 ':'V29 descent F1 ';
  const steps=objects.filter(o=>o.name.startsWith(prefix)).sort((a,b)=>Number(a.name.split(' ').at(-1))-Number(b.name.split(' ').at(-1)));
  const rise=floor==='1'?3.30:2.95;
  assert(steps.length===(floor==='1'?17:15),'Missing descent treads');
  assert(steps.every((o,i)=>o.max[1]<-.1&&(!i||o.max[1]>steps[i-1].max[1])),'Descent tread levels invalid');
  assert(Math.abs(steps[0].min[1]+rise)<.002&&steps.at(-1).max[1]>-.25,'Descent does not meet inferred levels');
  const slab=scene.getObjectByName('F'+floor+'_slab_0');
  assert(!!slab,'Missing slab');scene.updateMatrixWorld(true);
  const probe=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObject(slab,false).length;
  assert(!probe(2,.8)&&!probe(3.8,1.9),'Slab covers stairwell');
  assert(probe(3.8,2.5)>0&&probe(5,3)>0,'Stair landing or adjacent floor missing');
  if(floor==='2'){const guard=objects.find(o=>o.name==='F2_stair_guard_44');assert(guard&&guard.max[0]<=3.171,'Guard obstructs right approach')}
 }
 assert(count(/^V23 door_leaf/)>=2,'Missing door leaves');
 const buffer=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:false});
 const reload=await loader.parseAsync(buffer,'');
 const detailStats=collectDetailStats(reload.scene),expected=scene.userData.detailStats;
 assert(detailStats.rounded===expected.rounded&&detailStats.seams===expected.seams,'GLB detail node metadata lost: '+JSON.stringify(detailStats)+' vs '+JSON.stringify(expected));
 const roundtrip=inventory(reload.scene);
 assert(roundtrip.length===objects.length,'GLB mesh count changed '+objects.length+' / '+roundtrip.length);
 // Check overall bounds after serialisation; names may be sanitised by the loader.
 const bounds=rows=>[...Array.from({length:3},(_,i)=>Math.min(...rows.map(o=>o.min[i]))),...Array.from({length:3},(_,i)=>Math.max(...rows.map(o=>o.max[i])))];
 assert(bounds(objects).every((v,i)=>Math.abs(v-bounds(roundtrip)[i])<.002),'GLB bounds changed');
 const blob=new Blob([buffer],{type:'application/octet-stream'});
 const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(blob)});
 return {data,objects,detailStats,roundtripCount:roundtrip.length,bounds:bounds(objects)};
};
</script>`;
const files=['floor-minus1.glb','floor-1.glb','floor-2.glb'];
export async function generateModels(page,url,dest,report){
 await page.goto(url+'/__geometry_build');await page.waitForFunction(()=>typeof window.buildFloor==='function');
 const manifest={version:25,source:'shared geometry.js',floors:{}};
 for(const [floor,file] of [['−1','floor-minus1.glb'],['1','floor-1.glb'],['2','floor-2.glb']]){
  const {data,objects,detailStats,roundtripCount,bounds}=await page.evaluate(([f,n])=>window.buildFloor(f,n),[floor,file]);
  const bytes=Buffer.from(data,'base64');await writeFile(resolve(dest,file),bytes);
  await writeFile(resolve(report,file+'.json'),JSON.stringify({floor,objects,detailStats,roundtripCount,bounds},null,2));
  manifest.floors[file]={sha256:createHash('sha256').update(bytes).digest('hex'),meshes:roundtripCount,bounds,detailStats};
  console.log('Generated',file,roundtripCount,'meshes',JSON.stringify(detailStats));
 }
 await writeFile(resolve(dest,'manifest.json'),JSON.stringify(manifest,null,2));
}
export async function validateCachedModels(dest){
 const m=JSON.parse(await readFile(resolve(dest,'manifest.json'),'utf8'));
 if(m.version!==25||m.source!=='shared geometry.js')throw Error('Invalid canonical manifest');
 for(const file of files){
  const bytes=await readFile(resolve(dest,file)),entry=m.floors?.[file];
  if(bytes.length<20||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)throw Error('Invalid GLB '+file);
  if(!entry||entry.sha256!==createHash('sha256').update(bytes).digest('hex')||!Number.isInteger(entry.meshes)||entry.meshes<=150||entry.bounds?.length!==6||!entry.bounds.every(Number.isFinite))throw Error('Invalid cached manifest entry '+file);
  if(!Number.isInteger(entry.detailStats?.rounded)||entry.detailStats.rounded<=0||!Number.isInteger(entry.detailStats?.seams)||entry.detailStats.seams<0||(file==='floor-1.glb'&&entry.detailStats.seams===0))throw Error('Invalid cached detail metadata '+file);
  console.log('Verified canonical GLB',file,entry.meshes,'meshes');
 }
}
