// V24/V25: build and validate the exact GLB consumed by Web and Blender.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { createHash } from 'node:crypto';
const cwd=process.cwd(), web=resolve(cwd,'web'), three=resolve(cwd,'node_modules/three');
const dest=resolve(web,'models/v25'), report=resolve(cwd,'geometry-report');
await mkdir(dest,{recursive:true});await mkdir(report,{recursive:true});
const html=`<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {applyGeometry} from '/js/geometry.js';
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
 if(floor==='−1'){assert(has('washer glass')&&has('dryer glass')&&has('basement refrigerator upper door'),'Missing appliances');assert(count(/^V21 B1 (stair|winder)/)===9,'Basement tread count');}
 if(floor==='1'){for(const name of ['kitchen refrigerator upper door','oven glass','microwave glass','dishwasher door','integrated freezer front','V23 hall mirror'])assert(has(name),'Missing '+name);assert(count(/^V21 F1 /)===15,'First-floor tread count');}
 if(floor==='2')assert(has('V23 bedroom mirror')&&has('V23 dressing mirror'),'Missing mirrors');
 assert(count(/^V23 door_leaf/)>=2,'Missing door leaves');
 const buffer=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:false});
 const reload=await loader.parseAsync(buffer,'');
 const roundtrip=inventory(reload.scene);
 assert(roundtrip.length===objects.length,'GLB mesh count changed '+objects.length+' / '+roundtrip.length);
 // Check overall bounds after serialisation; names may be sanitised by the loader.
 const bounds=rows=>[...Array.from({length:3},(_,i)=>Math.min(...rows.map(o=>o.min[i]))),...Array.from({length:3},(_,i)=>Math.max(...rows.map(o=>o.max[i])))];
 assert(bounds(objects).every((v,i)=>Math.abs(v-bounds(roundtrip)[i])<.002),'GLB bounds changed');
 const blob=new Blob([buffer],{type:'application/octet-stream'});
 const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(blob)});
 return {data,objects,roundtripCount:roundtrip.length,bounds:bounds(objects)};
};
</script>`;
const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.hdr':'application/octet-stream'};
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1');let p=decodeURIComponent(url.pathname);
 if(p==='/__geometry_build'){res.setHeader('Content-Type','text/html');res.end(html);return}
 if(p==='/')p='/index.html';
 const base=p.startsWith('/three/')?three:web;
 const path=resolve(base,'.'+(base===three?p.slice(6):p));
 if(!path.startsWith(base+'/'))throw Error('Invalid path');
 const bytes=await readFile(path);res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');res.end(bytes);
 }catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 page.on('pageerror',e=>console.error('Page error:',e));
 await page.goto(url+'/__geometry_build');await page.waitForFunction(()=>typeof window.buildFloor==='function');
 const manifest={version:25,source:'shared geometry.js',floors:{}};
 for(const [floor,file] of [['−1','floor-minus1.glb'],['1','floor-1.glb'],['2','floor-2.glb']]){
  const {data,objects,roundtripCount,bounds}=await page.evaluate(([f,n])=>window.buildFloor(f,n),[floor,file]);
  const bytes=Buffer.from(data,'base64');await writeFile(resolve(dest,file),bytes);
  await writeFile(resolve(report,file+'.json'),JSON.stringify({floor,objects,roundtripCount,bounds},null,2));
  manifest.floors[file]={sha256:createHash('sha256').update(bytes).digest('hex'),meshes:roundtripCount,bounds};
  console.log('Generated',file,roundtripCount,'meshes');
 }
 await writeFile(resolve(dest,'manifest.json'),JSON.stringify(manifest,null,2));
 // Test the real viewer using the same pinned Three.js modules served locally.
 await page.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',async route=>{
  const p=new URL(route.request().url()).pathname.split('/three@0.169.0/')[1];
  const response=await page.request.get(url+'/three/'+p);await route.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':'*'}});
 });
 await page.goto(url+'/');
 const capture=async(name)=>{try{await page.screenshot({path:resolve(report,name),timeout:15000})}catch(e){console.warn('Optional screenshot failed: '+name+' '+e.message)}};
 await page.selectOption('#quality','performance');
 for(const floor of ['1','−1','2']){
  await page.selectOption('#floor',floor);
  await page.waitForFunction(f=>document.querySelector('#status').textContent.includes('единый GLB')&&window.townhouseAudit?.()?.floor===f,floor,{timeout:60000});
  const audit=await page.evaluate(()=>window.townhouseAudit());if(!audit||audit.objects.length<150)throw Error('Viewer audit failed '+floor);
  await writeFile(resolve(report,'viewer-'+floor+'.json'),JSON.stringify(audit,null,2));
  await capture('floor-'+floor+'-iso.png');
  await page.click('#top');await page.waitForTimeout(500);await capture('floor-'+floor+'-top.png');
 }
 // V26 editor interaction tests on the unchanged canonical model.
 await page.selectOption('#floor','1');
 await page.waitForFunction(()=>window.townhouseAudit?.()?.floor==='1'&&document.querySelector('#status').textContent.includes('единый GLB'));
 await page.locator('#material-editor > summary').click();
 await page.selectOption('#mat-room','Кухня');
 await page.fill('#mat-search','остров');
 const island=page.locator('#mat-item option').filter({hasText:'Кухонный остров'});
 if(await island.count()!==1)throw Error('Expected one logical island in catalog');
 await page.selectOption('#mat-item',await island.getAttribute('value'));
 if(await page.locator('#mat-object option').count()<2)throw Error('Island not grouped');
 await page.click('#mat-focus');
 await page.selectOption('#mat-scope','object');
 const oldColor=await page.inputValue('#mat-color');
 const newColor=oldColor==='#79816e'?'#74543a':'#79816e';
 const saved=()=>page.evaluate(()=>localStorage.getItem('townhouse-materials-v1'));
 const initial=await saved();
 await page.locator('#mat-color').evaluate((o,v)=>{o.value=v;o.dispatchEvent(new Event('input',{bubbles:true}))},newColor);
 if(await saved()!==initial)throw Error('Preview persisted without Apply');
 await page.click('#mat-cancel');
 if(await page.inputValue('#mat-color')!==oldColor)throw Error('Cancel did not restore original');
 await page.locator('#mat-color').evaluate((o,v)=>{o.value=v;o.dispatchEvent(new Event('input',{bubbles:true}))},newColor);
 await page.click('#mat-apply');if(!(await saved())?.includes(newColor))throw Error('Apply did not persist');
 await page.click('#mat-undo');if(await page.inputValue('#mat-color')!==oldColor)throw Error('Undo failed');
 await page.click('#mat-redo');if(await page.inputValue('#mat-color')!==newColor)throw Error('Redo failed');
 await capture('editor-desktop.png');
 await page.setViewportSize({width:390,height:844});
 await page.locator('#material-editor > summary').scrollIntoViewIfNeeded();
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw Error('Mobile horizontal overflow');
 // Capture the actual phone viewport rather than resizing the WebGL surface for a full-page screenshot.
 await capture('editor-mobile.png');
 await page.click('#mat-clear');
 if(await page.locator('#mat-focus').isEnabled())throw Error('Clear selection failed');
 await page.selectOption('#floor','2');
 await page.waitForFunction(()=>window.townhouseAudit?.()?.floor==='2');
 await page.fill('#mat-search','кровать');
 await page.waitForFunction(()=>[...document.querySelectorAll('#mat-item option')].filter(o=>o.textContent.includes('кровать')).length===2,undefined,{timeout:10000});
 if(await page.locator('#mat-item option').filter({hasText:'кровать'}).count()!==2)throw Error('Upper floor bed catalog missing');
 console.log('Canonical GLBs, viewer and V26 editor smoke checks completed');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
