// V24/V25: build and validate the exact GLB consumed by Web and Blender.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import {geometryHTML,generateModels,validateCachedModels} from './geometry-build.mjs';
const cwd=process.cwd(), web=resolve(cwd,'web'), three=resolve(cwd,'node_modules/three');
const dest=resolve(web,'models/v25'), report=resolve(cwd,'geometry-report');
await mkdir(dest,{recursive:true});await mkdir(report,{recursive:true});

const types={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.hdr':'application/octet-stream'};
const server=createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1');let p=decodeURIComponent(url.pathname);
 if(p==='/__geometry_build'){res.setHeader('Content-Type','text/html');res.end(geometryHTML);return}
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
 if(!process.argv.includes('--cached-models'))await generateModels(page,url,dest,report);
 await validateCachedModels(dest);

 const manifest=JSON.parse(await readFile(resolve(dest,'manifest.json'),'utf8'));
 // Test the real viewer using the same pinned Three.js modules served locally.
 await page.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',async route=>{
  const p=new URL(route.request().url()).pathname.split('/three@0.169.0/')[1];
  const response=await page.request.get(url+'/three/'+p);await route.fulfill({response,headers:{...response.headers(),'access-control-allow-origin':'*'}});
 });
 await page.goto(url+'/');
 // Wait on a cheap, explicit lifecycle state; geometry inventory is deliberately
 // collected once after readiness rather than recalculated on every poll.
 async function waitFloor(floor,timeout=30000){
  const started=Date.now();
  try{
   await page.waitForFunction(f=>{const s=window.townhouseLoadState?.();return s?.floor===f&&(s.phase==='ready'||s.phase==='error')},floor,{timeout,polling:150});
   const state=await page.evaluate(()=>window.townhouseLoadState());
   if(state.phase!=='ready'||state.loadedFloor!==floor||!state.canonical||state.contextLost)throw Error('Floor not ready: '+JSON.stringify(state));
   if(!['detachMs','fetchMs','parseMs','materialsMs','editorMs','sceneMs','queueMs','firstFrameMs'].every(k=>Number.isFinite(state.timings?.[k])&&state.timings[k]>=0))throw Error('Missing phase measurements '+JSON.stringify(state));
   console.log('Floor ready',floor,Date.now()-started+'ms',JSON.stringify(state));
   return state;
  }catch(e){const diagnostic=await page.evaluate(()=>({load:window.townhouseLoadState?.(),status:document.querySelector('#status')?.textContent,requested:document.querySelector('#floor')?.value,quality:document.querySelector('#quality')?.value}));throw Error('Floor '+floor+' failed: '+JSON.stringify(diagnostic),{cause:e})}
 }
 const capture=async(name)=>{if(!process.argv.includes('--screenshots'))return;try{await page.screenshot({path:resolve(report,name),timeout:15000})}catch(e){console.warn('Optional screenshot failed: '+name+' '+e.message)}};
 await page.selectOption('#quality','performance');
 for(const floor of ['1','−1','2']){
  await page.selectOption('#floor',floor);
  await waitFloor(floor,60000);
  const audit=await page.evaluate(()=>window.townhouseAudit());if(!audit||audit.objects.length<150)throw Error('Viewer audit failed '+floor);
  const file=floor==='−1'?'floor-minus1.glb':'floor-'+floor+'.glb',expected=manifest.floors[file].detailStats;
  if(audit.detailStats?.rounded!==expected.rounded||audit.detailStats?.seams!==expected.seams)throw Error('Viewer detail metadata mismatch '+floor);
  await writeFile(resolve(report,'viewer-'+floor+'.json'),JSON.stringify(audit,null,2));
  await capture('floor-'+floor+'-iso.png');
  await page.click('#top');if(process.argv.includes('--screenshots'))await page.waitForTimeout(500);await capture('floor-'+floor+'-top.png');
 }
 // V26 editor interaction tests on the unchanged canonical model.
 await page.selectOption('#floor','1');
 await waitFloor('1');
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
 const perfBeforePreview=await page.evaluate(()=>window.townhousePerformance().editor);
 await page.locator('#mat-color').evaluate((o,v)=>{o.value=v;o.dispatchEvent(new Event('input',{bubbles:true}))},newColor);
 if(await saved()!==initial)throw Error('Preview persisted without Apply');
 const perfAfterPreview=await page.evaluate(()=>window.townhousePerformance().editor);
 if(perfAfterPreview.writes-perfBeforePreview.writes!==1||perfAfterPreview.shaderChanges!==perfBeforePreview.shaderChanges)throw Error('Color preview must update only selected slot without shader recompilation: '+JSON.stringify({perfBeforePreview,perfAfterPreview}));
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
 await waitFloor('2');
 await page.fill('#mat-search','кровать');
 await page.waitForFunction(()=>[...document.querySelectorAll('#mat-item option')].filter(o=>o.textContent.includes('кровать')).length===2,undefined,{timeout:10000});
 if(await page.locator('#mat-item option').filter({hasText:'кровать'}).count()!==2)throw Error('Upper floor bed catalog missing');
 // Exercise the formerly flaky mobile switch multiple times at the same 30s budget.
 for(const floor of ['1','2','−1','2']){await page.selectOption('#floor',floor);await waitFloor(floor)}
 // Rapid changes must not let a stale asynchronous model replace the last requested floor.
 await page.evaluate(()=>{const s=document.querySelector('#floor');for(const floor of ['1','−1','2']){s.value=floor;s.dispatchEvent(new Event('change',{bubbles:true}))}});
 await waitFloor('2');
 await page.waitForTimeout(700);
 const idle0=await page.evaluate(()=>window.townhouseLoadState());
 await page.waitForTimeout(700);
 const idle1=await page.evaluate(()=>window.townhouseLoadState());
 if(idle1.phase!=='ready'||idle1.loadedFloor!=='2'||idle1.contextLost||idle1.frames-idle0.frames>3)throw Error('Idle render or stale floor regression: '+JSON.stringify({idle0,idle1}));
 // V27 themes: actual material controls, persistence, floor switching and isolation.
 await page.setViewportSize({width:1440,height:1000});
 if(await page.locator('#theme-list [data-theme]').count()!==5)throw Error('Expected five design themes');
 async function selectWall(){
  await page.selectOption('#mat-room','Общие элементы');
  await page.fill('#mat-search','Стена');
  const wall=page.locator('#mat-item option').filter({hasText:/^Стена/}).first();
  if(!await wall.count())throw Error('Wall not found in editor');
  await page.selectOption('#mat-item',await wall.getAttribute('value'));
 }
 const beforeDefault=JSON.stringify(JSON.parse(await saved()).variants.Default);
 await selectWall();
 for(const [id,color] of [['japandi','#f3efe5'],['warm','#eae1d4'],['contrast','#e8e7e2'],['moody','#414940'],['iberian','#f4eee2']]){
  await page.click('[data-theme="'+id+'"]');
  if(await page.inputValue('#mat-color')!==color)throw Error('Theme did not change actual wall color '+id);
  const store=JSON.parse(await saved());
  if(store.themes[store.active]!==id)throw Error('Theme selection not persisted '+id);
  if(await page.locator('[data-theme="'+id+'"]').getAttribute('aria-pressed')!=='true')throw Error('Active theme not indicated '+id);
 }
 for(const floor of ['1','−1']){
  await page.selectOption('#floor',floor);
  await waitFloor(floor,60000);
  await selectWall();
  if(await page.inputValue('#mat-color')!=='#f4eee2')throw Error('Theme not applied across floors '+floor);
 }
 await page.selectOption('#mat-scope','object');
 await page.locator('#mat-color').evaluate(o=>{o.value='#aa9988';o.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.click('#mat-apply');
 await page.click('#theme-default');
 if(JSON.stringify(JSON.parse(await saved()).variants.Default)!==beforeDefault)throw Error('Theme overwrote original variant');
 await page.click('[data-theme="iberian"]');
 if(await page.inputValue('#mat-color')!=='#aa9988')throw Error('Theme override not retained');
 await page.click('#mat-reset');
 if(await page.inputValue('#mat-color')!=='#f4eee2')throw Error('Reset did not restore theme baseline');
 await capture('theme-iberian.png');
 await page.click('[data-theme="moody"]');
 if(await page.inputValue('#mat-color')!=='#414940')throw Error('Moody basement wall color');
 await page.selectOption('#floor','1');
 await waitFloor('1',60000);
 await selectWall();
 if(await page.inputValue('#mat-color')!=='#414940')throw Error('Moody main-floor wall color');
 await page.click('#stairs-down');
 if(await page.locator('#stairs-down').getAttribute('aria-pressed')!=='true')throw Error('Descent toggle not active');
 const visible=await page.evaluate(()=>window.townhouseAudit().objects);
 if(!visible.some(o=>/^V29[ _]descent[ _]B1/.test(o.name)&&o.visible)||visible.some(o=>/^V21[ _]F1[ _]/.test(o.name)&&o.visible))throw Error('Basement descent cutaway visibility');
 await capture('stairs-down-1.png');
 await page.click('#stairs-down');
 await page.selectOption('#floor','2');
 await waitFloor('2',60000);
 await page.click('#stairs-down');
 if(!(await page.evaluate(()=>window.townhouseAudit().objects)).some(o=>/^V29[ _]descent[ _]F1/.test(o.name)&&o.visible))throw Error('Upper descent missing');
 await capture('stairs-down-2.png');
 await capture('theme-moody.png');
 // V30–V32: material pack availability, editable texture, detail geometry and quality controls.
 const info=await page.evaluate(()=>window.townhouseAudit());
 if(info.textures!==25)throw Error('Expected 25 loaded PBR packs, got '+info.textures);
 if(!info.detailStats?.rounded)throw Error('Missing furniture detail metadata');
 if(await page.locator('#mat-texture option').count()!==27)throw Error('Expected 25 textures plus plain/original');
 await selectWall();
 await page.selectOption('#mat-texture','plaster-textured');
 await page.click('#mat-apply');
 const newStore=JSON.parse(await saved());
 if(!Object.values(newStore.variants[newStore.active]['2']).some(v=>v.texture==='plaster-textured'))throw Error('Expanded texture was not saved');
 await page.click('#mat-reset');
 const exposure0=await page.evaluate(()=>window.townhouseAudit().exposure);
 await page.locator('#exposure').evaluate(o=>{o.value='1.25';o.dispatchEvent(new Event('input',{bubbles:true}))});
 if(await page.evaluate(()=>window.townhouseAudit().exposure)<=exposure0)throw Error('Exposure control not applied');
 // Small software-rendered viewport to validate both optional passes without expensive full-size GPU buffers.
 await page.setViewportSize({width:640,height:480});
 for(const [q,mode] of [['balanced','SSAO'],['ultra','GTAO']]){
  const beforeFrames=await page.evaluate(()=>window.townhouseLoadState().frames);
  await page.selectOption('#quality',q);
  if(info.aoSupported)await page.waitForFunction(m=>{const s=window.townhouseLoadState();return s.ao===m&&s.lastRenderedAO===m},mode,{timeout:20000,polling:250});
  else if(await page.evaluate(()=>window.townhouseLoadState()?.ao)!=='direct')throw Error('AO fallback not direct');
  await page.waitForFunction(n=>window.townhouseLoadState().frames>n,beforeFrames,{timeout:20000,polling:150});
  if(await page.evaluate(()=>window.townhouseLoadState().contextLost))throw Error('Context lost in '+q);
  const localShadows=await page.evaluate(()=>window.townhouseLightingAudit().lights.filter(l=>l.shadow).length);
  if(localShadows!==(q==='ultra'?1:0))throw Error('Unexpected local shadow budget '+q+' '+localShadows);
  await capture('quality-'+q+'.png');
 }
 await page.selectOption('#quality','performance');
 await page.waitForFunction(()=>{const s=window.townhouseLoadState();return s.ao==='direct'&&s.lastRenderedAO==='direct'},undefined,{timeout:20000,polling:150});
 // V33: inspect actual light instances, not just controls. Keep full previous regression checks.
 await page.locator('#lighting-panel > summary').click();
 const lightAudit=()=>page.evaluate(()=>window.townhouseLightingAudit());
 const setScenario=async id=>{const frames=await page.evaluate(()=>window.townhouseLoadState().frames);await page.selectOption('#lighting-scenario',id);await page.waitForFunction(n=>window.townhouseLoadState().frames>n,frames,{timeout:20000,polling:150});const a=await lightAudit();if(a.scenario!==id)throw Error('Lighting scenario not applied '+id);return a};
 for(const [floor,baseCount,required] of [['−1',9,['Кухня','Гостиная','Столовая','Санузел','Хранение','Постирочная','Лестница']],['1',13,['Кухня','Столовая','Гостиная','Прихожая','Санузел','Лестница']],['2',9,['Главная спальня','Малая спальня','Кабинет','Санузел','Коридор','Гардеробная','Лестница']]]){
  await page.selectOption('#floor',floor);await waitFloor(floor);
  const a=await setScenario('evening');
  if(a.floor!==floor||a.lights.filter(x=>!x.source.startsWith('inferred')).length!==baseCount||a.lights.some(x=>!Number.isFinite(x.intensity)||x.intensity<=0||x.position.some(v=>!Number.isFinite(v))))throw Error('Missing authored lighting '+JSON.stringify(a));
  if(required.some(r=>!Object.hasOwn(a.rooms,r)))throw Error('Missing lighting zone '+floor+' '+JSON.stringify(a.rooms));
  if(a.lights.filter(x=>x.shadow).length!==0)throw Error('Performance lighting must not allocate local shadows');
  await capture('lighting-'+floor+'-evening.png');
 }
 const e=await setScenario('evening'),d=await setScenario('day'),n=await setScenario('night');
 const sum=a=>a.lights.reduce((s,l)=>s+l.intensity,0);
 if(!(sum(e)>sum(d)&&sum(e)>sum(n)&&n.temperature===2700&&d.temperature===4000))throw Error('Scenario lighting levels or temperature invalid');
 await setScenario('morning');await setScenario('sunset');await setScenario('evening');
 const room='Кабинет',slider=page.locator('[data-light-room="'+room+'"]');
 await slider.evaluate(o=>{o.value='0';o.dispatchEvent(new Event('input',{bubbles:true}))});
 const muted=await lightAudit();
 if(muted.rooms[room]!==0||muted.lights.some(l=>l.room===room&&l.intensity!==0)||muted.lights.filter(l=>l.room!==room).some(l=>l.intensity!==e.lights.find(x=>x.source===l.source&&x.kind===l.kind&&x.room===l.room)?.intensity&&l.kind!=='stair'))throw Error('Room dimmer affects wrong lights');
 await page.selectOption('#lighting-temperature','3500');
 if((await lightAudit()).temperature!==3500)throw Error('Manual light temperature failed');
 await page.selectOption('#floor','1');await waitFloor('1');
 if(Object.hasOwn((await lightAudit()).rooms,room))throw Error('Room controls leaked across floors');
 await page.selectOption('#floor','2');await waitFloor('2');
 if((await lightAudit()).rooms[room]!==0)throw Error('Room dimmer did not survive floor switch');
 const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem('townhouse-lighting-v1')));
 if(persisted.rooms['2'][room]!==0||persisted.temperature!=='3500')throw Error('Lighting preferences not persisted');
 await page.click('#lighting-reset');
 if((await lightAudit()).rooms[room]!==100||(await lightAudit()).temperature!==3000)throw Error('Lighting reset failed');
 await page.setViewportSize({width:390,height:844});
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw Error('Lighting panel mobile overflow');
 await capture('lighting-mobile.png');
 await setScenario('day');
 await page.locator('#lighting-panel > summary').click();
 const perf=await page.evaluate(()=>window.townhousePerformance());
 if(perf.cacheBytes>perf.cacheLimit||perf.cacheEntries>3||!perf.loads.some(l=>l.cacheHit))throw Error('Binary cache not bounded or reused: '+JSON.stringify(perf));
 if(perf.viewport.pixels>900001)throw Error('Performance render pixel budget exceeded');
 const sorted=perf.loads.map(l=>l.elapsedMs).sort((a,b)=>a-b),pct=p=>sorted[Math.max(0,Math.ceil(sorted.length*p)-1)];
 const summary={count:sorted.length,p50Ms:pct(.5),p95Ms:pct(.95),maxMs:sorted.at(-1),cacheHits:perf.loads.filter(l=>l.cacheHit).length};
 await writeFile(resolve(report,'performance-v33.1.json'),JSON.stringify({...perf,summary},null,2));
 console.log('V33.1 performance summary',JSON.stringify(summary));
 console.log('Canonical GLBs, editor, five themes, 25 PBR packs and V33 room lighting validated');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
