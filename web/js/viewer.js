import {createInteriorLighting} from './interior-lighting.js?v=33';
import {collectDetailStats} from './furniture-detail.js?v=32.1';
import {createLightingEffects} from './lighting-effects.js?v=32';
import {applyGeometry} from './geometry.js?v=32.1';
import {createRealism} from './realism.js?v=32.2';
import {createMaterialEditor} from './material-editor.js?v=33.1';

const status=s=>$('status').textContent=s;let timer=setTimeout(()=>status('Загрузка CDN не завершена. Проверьте интернет; доступен резервный рендер.'),15000);
try{const THREE=await import('three');const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const {OrbitControls}=await import('three/addons/controls/OrbitControls.js');const {RoundedBoxGeometry}=await import("three/addons/geometries/RoundedBoxGeometry.js");const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js');
const stage=$('stage'),renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;stage.appendChild(renderer.domElement);renderer.domElement.style.visibility='hidden';const scene=new THREE.Scene();scene.background=new THREE.Color(0xeae7df);const camera=new THREE.PerspectiveCamera(48,1,.03,250);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();const hemi=new THREE.HemisphereLight(0xeef5ff,0x9b8065,2);scene.add(hemi);const sun=new THREE.DirectionalLight(0xfff4df,3);sun.position.set(-7,13,8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:60});sun.shadow.bias=-.0003;scene.add(sun,sun.target);let root,box,center,size,walking=false,seq=0,dirty=true,loadedFloor=null,loadStarted=0,frameCount=0,lastRenderedAO=null,aoMode='direct',forceFrame=true,stageVisible=true,loadAbort=null,renderWidth=0,renderHeight=0,renderRatio=0,lastFrameMs=0;
const history=[],modelCache=new Map(),cacheLimit=24*1024*1024;let cacheBytes=0;
let loadState={phase:'initializing',floor:null,canonical:false};
function invalidate(shadows=false,force=false){dirty=true;forceFrame||=force;if(shadows)renderer.shadowMap.needsUpdate=true}
new IntersectionObserver(([e])=>{stageVisible=e.isIntersecting;if(stageVisible)invalidate()},{threshold:0}).observe(stage);
renderer.shadowMap.autoUpdate=false;controls.addEventListener('change',()=>invalidate());
window.townhouseLoadState=()=>({...loadState,loadedFloor,frames:frameCount,ao:aoMode,lastRenderedAO,elapsedMs:Math.round(loadState.elapsedMs??(loadStarted?performance.now()-loadStarted:0)),memory:{...renderer.info.memory},programs:renderer.info.programs?.length??0,lastFrameMs,stageVisible,cacheBytes,contextLost:renderer.getContext().isContextLost()});const realism=await createRealism(THREE,renderer,scene);const loader=new GLTFLoader();const selectionBox=new THREE.Box3();const selectionHelper=new THREE.Box3Helper(selectionBox,0x00a9af);selectionHelper.visible=false;selectionHelper.material.depthTest=false;selectionHelper.renderOrder=999;scene.add(selectionHelper);
function selectionBounds(parts){const b=new THREE.Box3();for(const o of parts)b.union(new THREE.Box3().setFromObject(o));return b}
const navigation={invalidate:()=>invalidate(),highlight(parts){selectionHelper.visible=false;if(parts.length){selectionBox.copy(selectionBounds(parts));if(!selectionBox.isEmpty())selectionHelper.visible=true}invalidate()},focus(parts){if(!parts.length)return;const b=selectionBounds(parts);if(b.isEmpty())return;const target=b.getCenter(new THREE.Vector3()),extent=b.getSize(new THREE.Vector3()),r=Math.max(.5,extent.length()/2);const direction=camera.position.clone().sub(controls.target).normalize();const distance=r/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*Math.max(1,1/camera.aspect)*1.25;walking=false;controls.enablePan=controls.enableZoom=true;controls.target.copy(target);camera.position.copy(target).addScaledVector(direction,distance);controls.update()}};
const interior=createInteriorLighting(THREE,scene,invalidate);
const effects=createLightingEffects(THREE,renderer,scene,camera,s=>{$('ao-status').textContent=s;aoMode=s==='SSAO'||s==='GTAO'?s:'direct';invalidate(true,true)});
const editor=createMaterialEditor(THREE,renderer.domElement,camera,()=>root,()=>$('floor').value,realism,navigation);const quality=()=>{resize();effects.setQuality($('quality').value);interior.setQuality($('quality').value);invalidate(true,true)};
$('quality').onchange=quality;const keys=new Set();addEventListener('keydown',e=>{if(walking&&['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();keys.add(e.key)}});addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>keys.clear());
function resize(){
 const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight),q=$('quality').value,mobile=innerWidth<=800;
 // Bound pixel work on high-DPI screens; retain the chosen AO and texture quality.
 const cap=q==='performance'?1:q==='ultra'?2:1.5,budget=q==='performance'?900000:q==='balanced'?2000000:4500000;
 const ratio=Math.min(devicePixelRatio,cap,Math.sqrt(budget/(w*h)));
 const n=Math.min(renderer.capabilities.maxTextureSize,q==='performance'?(mobile?512:1024):q==='ultra'?4096:2048);
 if(sun.shadow.mapSize.x!==n){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(n,n);invalidate(true)}
 sun.shadow.normalBias=.012;sun.shadow.bias=-.00008;
 if(w===renderWidth&&h===renderHeight&&ratio===renderRatio)return;
 if(ratio!==renderRatio)renderer.setPixelRatio(ratio);
 renderer.setSize(w,h);renderWidth=w;renderHeight=h;renderRatio=ratio;camera.aspect=w/h;camera.updateProjectionMatrix();effects.resize(w,h);invalidate();
}
new ResizeObserver(resize).observe(stage);quality();
function view(kind){if(!root)return;walking=kind==='walk';controls.enablePan=!walking;controls.enableZoom=!walking;const r=Math.max(size.x,size.y,size.z);if(kind==='top'){camera.position.copy(center).add(new THREE.Vector3(0,r*1.65,.01));controls.target.copy(center)}else if(walking){camera.position.set(center.x,box.min.y+1.7,box.max.z-.8);controls.target.set(center.x,box.min.y+1.7,center.z-1)}else{camera.position.copy(center).add(new THREE.Vector3(r*.85,r*1.15,r*1.05));controls.target.copy(center)}controls.update();invalidate()}
function lighting(){const p=interior.preset;hemi.intensity=p.hemi;sun.intensity=p.sun;scene.environmentIntensity=p.environment;renderer.toneMappingExposure=p.exposure*Number($('exposure').value);sun.color.set(p.sunColor);scene.background.set(p.sky);if(center){sun.position.copy(center).add(new THREE.Vector3(...p.direction));sun.target.position.copy(center)}invalidate(true,true)}
interior.setOnChange(lighting);lighting();
let descentMode=false;
function stairsView(){const f=$('floor').value;root?.traverse(o=>{if(o.isMesh&&/^V21[ _]F1[ _]/.test(o.name))o.visible=!(f==='1'&&descentMode)});const b=$('stairs-down');b.disabled=f==='−1'||!root;b.setAttribute('aria-pressed',String(descentMode));b.textContent=descentMode?'Вернуть обзор':'Спуск по лестнице';invalidate(true)}
$('stairs-down').onclick=()=>{if(!root||$('floor').value==='−1')return;editor.clearPreview();descentMode=!descentMode;stairsView();if(!descentMode){view('iso');return}walking=false;controls.enablePan=controls.enableZoom=true;controls.target.set(2.3,-.65,1.15);camera.position.set(5.5,5.2,5.8);controls.update()};
function walls(){root?.traverse(o=>{if(o.isMesh){if(/ceiling/i.test(o.name))o.visible=$('ceil').checked;else if(/wall|lintel|sill|door_header|door_leaf/i.test(o.name))o.visible=$('walls').checked}});invalidate(true)}

// Dispose each resource once, including editor-restored base maps. Shared PBR packs
// remain owned by realism and are reused across floor switches.
function disposeFloor(obj){
 if(!obj)return;scene.remove(obj);
 const geometries=new Set(),materials=new Set(),textures=new Set();
 obj.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [].concat(o.material)){materials.add(m);for(const t of Object.values(m))if(t?.isTexture&&!realism.owns(t))textures.add(t)}}if(o.isLight&&o.shadow)o.shadow.dispose?.()});
 for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
}
async function modelBytes(path,signal){const url=new URL(path,document.baseURI).href;if(modelCache.has(url)){const bytes=modelCache.get(url);modelCache.delete(url);modelCache.set(url,bytes);return {bytes,url,hit:true}}const response=await fetch(url,{signal});if(!response.ok)throw Error('GLB HTTP '+response.status);const bytes=await response.arrayBuffer();if(bytes.byteLength<=cacheLimit&&!modelCache.has(url)){while(cacheBytes+bytes.byteLength>cacheLimit&&modelCache.size){const oldest=modelCache.keys().next().value;cacheBytes-=modelCache.get(oldest).byteLength;modelCache.delete(oldest)}modelCache.set(url,bytes);cacheBytes+=bytes.byteLength}return {bytes,url,hit:false}}
function detachFloor(){interior.detach();editor.detach();navigation.highlight([]);disposeFloor(root);root=null;loadedFloor=null;renderer.renderLists.dispose()}
async function load(){
 const floor=$('floor').value,token=++seq;loadStarted=performance.now();
 loadAbort?.abort();const abort=new AbortController();loadAbort=abort;
 const timings={},mark=(name,start)=>{timings[name]=Math.round(performance.now()-start)};let t=performance.now();
 loadState={phase:'loading',floor,canonical:false,timings};
 renderer.domElement.style.visibility='hidden';$('preview').style.display='block';
 status('Загрузка GLB…');clearTimeout(timer);walking=false;keys.clear();
 $('stairs-down').disabled=true;$('export-glb').disabled=true;
 let next=null;
 try{
  detachFloor();mark('detachMs',t);
  const filename=models[floor].split('/').pop();let canonical=false,g,hit=false;
  async function read(path){let start=performance.now();const asset=await modelBytes(path,abort.signal);mark('fetchMs',start);hit=asset.hit;if(token!==seq)throw Error('Stale floor request');start=performance.now();const parsed=await loader.parseAsync(asset.bytes,new URL('.',asset.url).href);mark('parseMs',start);return parsed}
  try{g=await read('models/v25/'+filename+'?v=32.1');canonical=true}catch(e){if(token!==seq)return;console.warn('Canonical model unavailable',e);g=await read(models[floor])}
  next=g.scene;if(token!==seq){disposeFloor(next);return}
  t=performance.now();if(!canonical)applyGeometry(THREE,RoundedBoxGeometry,next,floor);
  next.userData.detailStats=collectDetailStats(next);realism.apply(next);mark('materialsMs',t);
  t=performance.now();root=next;next=null;editor.attach(root,floor);scene.add(root);mark('editorMs',t);
  t=performance.now();
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  box=new THREE.Box3().setFromObject(root);box.min.y=Math.max(box.min.y,-.15);
  center=box.getCenter(new THREE.Vector3());size=box.getSize(new THREE.Vector3());
  sun.target.position.copy(center);sun.position.copy(center).add(new THREE.Vector3(-7,13,8));
  const span=Math.max(size.x,size.z)*.8+1;Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span});sun.shadow.camera.updateProjectionMatrix();
  interior.attach(root,floor);descentMode=false;stairsView();view('iso');walls();lighting();
  mark('sceneMs',t);loadedFloor=floor;loadState={phase:'rendering',floor,canonical,timings,cacheHit:hit,renderQueuedAt:performance.now()};invalidate(true,true);
  // Render the new floor immediately rather than waiting on a potentially throttled
  // offscreen animation frame (e.g. mobile editor scrolled below the canvas).
  drawFrame();
 }catch(e){disposeFloor(next);if(token!==seq)return;detachFloor();loadState={phase:'error',floor,canonical:false,timings,error:String(e.message||e),elapsedMs:performance.now()-loadStarted};status('Ошибка загрузки GLB: '+loadState.error);console.error('Floor load failed',floor,e)}
}
function completeFrame(){
 if(loadState.phase!=='rendering')return;
 loadState={...loadState,phase:'ready',elapsedMs:performance.now()-loadStarted};history.push({floor:loadedFloor,elapsedMs:Math.round(loadState.elapsedMs),cacheHit:loadState.cacheHit,timings:{...loadState.timings}});if(history.length>100)history.shift();
 renderer.domElement.style.visibility='visible';$('preview').style.display='none';$('export-glb').disabled=false;
 status('GLB загружен · V33.1 · '+(loadState.canonical?'единый GLB':'локальная сборка')+' · PBR '+realism.loaded+'/'+realism.total+' · HDRI '+(realism.hdr?'OK':'fallback'));
}
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();loadState={...loadState,phase:'error',error:'WebGL context lost'};renderer.domElement.style.visibility='hidden';$('preview').style.display='block';status('WebGL context lost');console.error('WebGL context lost')});
renderer.domElement.addEventListener('webglcontextrestored',()=>{load()});
// UI handlers invalidate explicitly; searching, opening panels and scrolling need no GPU redraw.
function drawFrame(){if(!root||loadState.phase==='error'||loadState.phase==='loading'||!dirty||(!stageVisible&&!forceFrame))return;dirty=false;forceFrame=false;const started=performance.now();if(loadState.phase==='rendering')loadState.timings.queueMs=Math.round(started-loadState.renderQueuedAt);try{effects.render();lastFrameMs=Math.round(performance.now()-started);frameCount++;lastRenderedAO=effects.mode;if(loadState.phase==='rendering')loadState.timings.firstFrameMs=lastFrameMs;completeFrame()}catch(e){loadState={...loadState,phase:'error',error:String(e.message||e)};status('Ошибка рендеринга: '+loadState.error);console.error('Render failed',e)}}

$('floor').addEventListener('change',load);$('iso').onclick=()=>view('iso');$('top').onclick=()=>view('top');$('walk').onclick=()=>view('walk');$('night').onclick=()=>interior.toggle();$('exposure').oninput=lighting;$('walls').onchange=walls;$('ceil').onchange=walls;$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(stage.requestFullscreen)stage.requestFullscreen().catch(e=>status(e.message));else status('Полноэкранный режим не поддерживается браузером')};let last=performance.now();renderer.setAnimationLoop(t=>{const dt=Math.min(.05,(t-last)/1000);last=t;if(walking&&keys.size){const f=new THREE.Vector3();camera.getWorldDirection(f);f.y=0;f.normalize();const r=new THREE.Vector3().crossVectors(f,new THREE.Vector3(0,1,0));const d=new THREE.Vector3();if(keys.has('w')||keys.has('ArrowUp'))d.add(f);if(keys.has('s')||keys.has('ArrowDown'))d.sub(f);if(keys.has('d')||keys.has('ArrowRight'))d.add(r);if(keys.has('a')||keys.has('ArrowLeft'))d.sub(r);d.normalize().multiplyScalar(dt*1.5);camera.position.add(d);controls.target.add(d);invalidate()}controls.update();drawFrame()});$('export-glb').onclick=async()=>{if(!root)return;editor.clearPreview();const button=$('export-glb');button.disabled=true;try{const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');const buffer=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:false});const a=document.createElement('a');const url=URL.createObjectURL(new Blob([buffer],{type:'model/gltf-binary'}));a.href=url;a.download='townhouse-floor-'+$('floor').value.replace('−','-')+'-corrected.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);status('GLB экспортирован: геометрия и материалы текущего этажа')}catch(e){status('Ошибка экспорта GLB: '+e.message)}finally{button.disabled=false}};
window.townhouseLightingAudit=()=>interior.audit();
window.townhousePerformance=()=>({loads:history.map(x=>({...x,timings:{...x.timings}})),editor:editor.audit(),viewport:{width:renderWidth,height:renderHeight,dpr:renderRatio,pixels:Math.round(renderWidth*renderHeight*renderRatio**2)},cacheBytes,cacheLimit,cacheEntries:modelCache.size,stageVisible,frames:frameCount,programs:renderer.info.programs?.length??0});
window.townhouseAudit=()=>{if(!root||loadState.phase!=='ready')return null;root.updateMatrixWorld(true);const objects=[];root.traverse(o=>{if(o.isMesh){const b=new THREE.Box3().setFromObject(o);objects.push({name:o.name,visible:o.visible,min:b.min.toArray(),max:b.max.toArray()})}});return {floor:loadedFloor,objects,ao:effects.mode,aoSupported:renderer.extensions.has('EXT_color_buffer_float'),textures:realism.loaded,detailStats:root.userData.detailStats,exposure:renderer.toneMappingExposure}};
await load();
}catch(e){clearTimeout(timer);status('WebGL / CDN недоступен: '+e.message+' · Показан резервный рендер V9 (до исправлений). Откройте страницу в Safari или Chrome, не в предпросмотре файлов.');}
