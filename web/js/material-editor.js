import {materials,materialIds,materialFamily} from './material-library.js?v=32';
import {themes,hasTheme,themeValue} from './interior-themes.js?v=32';
import {describe,partLabel} from './object-catalog.js?v=29';
// Material editor: per-floor, per-mesh and per-material-slot overrides.
export function createMaterialEditor(THREE, canvas, camera, getRoot, getFloor, realism, navigation) {
 const $=id=>document.getElementById(id), key='townhouse-materials-v1';
 let data={version:1,active:'Default',variants:{Default:{}}}, selected=null, meshes=[], originals=new Map(), generated=new Map(), floor=null, groups=new Map(), byMesh=new Map(), item=null, pending=false, undo=[], redo=[];
 try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.version===1&&saved.variants?.[saved.active])data=saved}catch{}
 function normalizeThemes(d){const out=Object.create(null);for(const [name,id] of Object.entries(d.themes||{})){if(Object.hasOwn(d.variants,name)&&hasTheme(id))out[name]=id}d.themes=out}
 normalizeThemes(data);
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(data));$('mat-message').textContent='Сохранено на этом устройстве'}catch{$('mat-message').textContent='Хранилище недоступно; экспортируйте JSON'}};
 const entries=()=>data.variants[data.active][floor]??={};
 const slotKey=(o,i)=>o.userData.editorKey+':'+i;
 const slots=o=>Array.isArray(o.material)?o.material:[o.material];
 const effective=(o,i)=>entries()[slotKey(o,i)]??themeValue(data.themes[data.active],o,slots(o)[i],floor);
 function texture(kind,scale){kind=materialFamily(kind);
  const k=kind+':'+scale;if(generated.has(k))return generated.get(k);
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let seed=719;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  x.fillStyle='#dedede';x.fillRect(0,0,256,256);
  if(kind==='wood'){for(let i=0;i<350;i++){x.strokeStyle='rgba(70,55,40,'+(rand()*.22)+')';x.beginPath();const y=rand()*256;x.moveTo(0,y);x.bezierCurveTo(90,y+rand()*12-6,170,y+rand()*12-6,256,y);x.stroke()}for(let y=0;y<256;y+=64){x.fillStyle='#888';x.fillRect(0,y,256,2)}}
  else if(kind==='stone'){for(let i=0;i<4500;i++){let v=120+Math.floor(rand()*130);x.fillStyle='rgba('+v+','+v+','+v+',.2)';x.fillRect(rand()*256,rand()*256,2+rand()*7,2+rand()*7)}for(let i=0;i<7;i++){x.strokeStyle='rgba(80,80,80,.18)';x.beginPath();x.moveTo(0,rand()*256);x.bezierCurveTo(70,rand()*256,160,rand()*256,256,rand()*256);x.stroke()}}
  else if(kind==='fabric'){for(let i=0;i<256;i+=4){x.fillStyle='rgba(70,70,70,.14)';x.fillRect(i,0,1,256);x.fillRect(0,i,256,1)}}
  else if(kind==='tile'){x.fillStyle='#999';x.fillRect(0,0,256,3);x.fillRect(0,0,3,256)}
  else if(kind==='plaster'){for(let i=0;i<14000;i++){x.fillStyle=rand()>.5?'rgba(100,100,100,.1)':'rgba(255,255,255,.25)';x.fillRect(rand()*256,rand()*256,2,2)}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(scale,scale);generated.set(k,t);return t;
 }
 // Only changes to shader features (map presence), not color or texture repeat,
 // require a new Three.js material program. Keep original slot semantics.
 const signature=m=>[m.map,m.normalMap,m.roughnessMap].map(t=>t?[t.mapping,t.channel,t.colorSpace].join(','):'none').join(':');
 function restore(o,i){const m=slots(o)[i],b=originals.get(slotKey(o,i));if(!b)return;if(m.color&&b.color)m.color.copy(b.color);if('roughness'in m)m.roughness=b.roughness;m.map=b.map;if('normalMap'in m){m.normalMap=b.normalMap;if(b.normalScale)m.normalScale.copy(b.normalScale)}if('roughnessMap'in m)m.roughnessMap=b.roughnessMap}
 let writes=0,shaderChanges=0,previewParts=[];
 function apply(o,i,v){const m=slots(o)[i],before=signature(m);restore(o,i);
  if(v){if(v.color&&m.color)m.color.set(v.color);if(v.finish&&v.finish!=='original'&&'roughness'in m){m.roughness={matte:.88,satin:.48,gloss:.16}[v.finish];m.roughnessMap=null}
   if(v.texture==='plain'){m.map=null;m.normalMap=null;m.roughnessMap=null}
   else if(v.texture&&v.texture!=='original'&&o.geometry?.attributes?.uv){const maps=realism?.get(v.texture,Number(v.scale)||1);if(maps){m.map=maps[0];m.normalMap=maps[1];m.normalScale?.setScalar(.55);if(!v.finish||v.finish==='original'){m.roughnessMap=maps[2];m.roughness=1}}else{m.map=texture(v.texture,Number(v.scale)||1);m.normalMap=null;m.roughnessMap=null}}}
  writes++;if(before!==signature(m)){m.needsUpdate=true;shaderChanges++}navigation?.invalidate?.()
 }
 function applyAll(){for(const o of meshes)slots(o).forEach((m,i)=>apply(o,i,effective(o,i)));syncValues();navigation?.invalidate?.()}
 function snapshot(){return JSON.parse(JSON.stringify(entries()))}
 function history(){ $('mat-undo').disabled=!undo.length;$('mat-redo').disabled=!redo.length}
 function push(){undo.push(snapshot());if(undo.length>40)undo.shift();redo=[];history()}
 function discard(){if(pending&&floor){pending=false;for(const [o,i] of previewParts)apply(o,i,effective(o,i));previewParts=[];syncValues()}$('mat-cancel').disabled=true;$('mat-apply').disabled=true}
 function list(){const q=$('mat-search').value.trim().toLocaleLowerCase('ru'),r=$('mat-room').value,s=$('mat-item');s.replaceChildren();for(const g of [...groups.values()].sort((a,b)=>(a.room+a.label).localeCompare(b.room+b.label,'ru'))){if(r&&g.room!==r)continue;if(q&&!(g.room+' '+g.label+' '+g.parts.map(o=>o.name).join(' ')).toLocaleLowerCase('ru').includes(q))continue;s.append(new Option((r?'':g.room+' · ')+g.label,g.key))}s.value=item?.key||'';if(!s.options.length)s.append(new Option('Ничего не найдено',''))}
 function sync(){const enabled=!!selected;for(const id of ['mat-color','mat-texture','mat-finish','mat-scale','mat-reset','mat-scope','mat-slot','mat-focus','mat-clear','mat-object'])$(id).disabled=!enabled;for(const b of document.querySelectorAll('#mat-presets button,#mat-swatches button'))b.disabled=!enabled;$('mat-target').textContent=item?item.room+' / '+item.label:'Выберите предмет';const s=$('mat-slot');s.replaceChildren();if(enabled)slots(selected).forEach((m,i)=>s.append(new Option('Поверхность '+(i+1)+(m.name?' · '+m.name:''),i)));$('mat-apply').disabled=!pending;$('mat-cancel').disabled=!pending;syncValues();history()}
 function syncValues(){if(!selected){$('mat-group').textContent='';return}const i=Number($('mat-slot').value)||0,m=slots(selected)[i],v=effective(selected,i)||{};$('mat-color').value=m.color?'#'+m.color.getHexString():'#ffffff';$('mat-texture').value=v.texture||'original';$('mat-finish').value=v.finish||'original';$('mat-scale').value=v.scale||1;$('mat-scale-value').textContent=$('mat-scale').value+'×';$('mat-group').textContent=item.parts.length+' деталей · '+(m.name||'материал');}
 function select(o,slot=0){discard();selected=o||null;item=o?byMesh.get(o):null;if(item){$('mat-room').value=item.room;if(![...$('mat-item').options].some(x=>x.value===item.key))$('mat-search').value='';}list();const p=$('mat-object');p.replaceChildren();if(item)item.parts.forEach((o,i)=>p.append(new Option(partLabel(o.name,i),String(meshes.indexOf(o)))));p.value=String(meshes.indexOf(o));sync();if(selected){$('mat-slot').value=String(slot);syncValues()}navigation?.highlight(item?.parts||[])}
 function refreshVariants(){const s=$('mat-variant');s.replaceChildren();for(const n of Object.keys(data.variants))s.append(new Option(n,n));s.value=data.active;const id=data.themes[data.active];$('theme-active').textContent='Активный вариант: '+data.active;for(const b of document.querySelectorAll('[data-theme]'))b.setAttribute('aria-pressed',String(b.dataset.theme===id))}
 function targets(){if(!selected)return [];const i=Number($('mat-slot').value)||0,m=slots(selected)[i],scope=$('mat-scope').value,out=[];for(const o of meshes)slots(o).forEach((other,j)=>{if(scope==='object'?o===selected&&j===i:scope==='item'?item.parts.includes(o)&&((m.name&&other.name===m.name)||o===selected&&j===i):((m.name&&other.name===m.name)||o===selected&&j===i))out.push([o,j])});return out}
 function values(){return {color:$('mat-color').value,texture:$('mat-texture').value,finish:$('mat-finish').value,scale:Number($('mat-scale').value)}}
 function preview(){if(!selected)return;const v=values(),next=targets(),keys=new Set(next.map(([o,i])=>slotKey(o,i)));for(const [o,i] of previewParts)if(!keys.has(slotKey(o,i)))apply(o,i,effective(o,i));for(const [o,i] of next)apply(o,i,v);previewParts=next;pending=true;$('mat-scale-value').textContent=v.scale+'×';$('mat-apply').disabled=$('mat-cancel').disabled=false;$('mat-message').textContent='Предпросмотр · '+targets().length+' поверхностей. Примените или отмените.'}
 function commit(){if(!selected||!pending)return;const v=values();push();for(const [o,i] of previewParts)entries()[slotKey(o,i)]=v;previewParts=[];pending=false;sync();save()}
 function detach(){pending=false;previewParts=[];for(const o of meshes)slots(o).forEach((m,i)=>restore(o,i));for(const t of generated.values())t.dispose();generated.clear();selected=item=null;meshes=[];groups.clear();byMesh.clear();originals.clear();floor=null;undo=[];redo=[];navigation?.highlight([]);$('mat-room').replaceChildren(new Option('Все помещения',''));$('mat-search').value='';$('mat-object').replaceChildren();list();sync()}
 function attach(root,f){detach();floor=f;undo=[];redo=[];navigation?.highlight([]);root.updateMatrixWorld(true);const counts=new Map();root.traverse(o=>{if(!o.isMesh)return;const n=o.name||'Mesh',i=counts.get(n)||0;counts.set(n,i+1);o.userData.editorKey=n+'#'+i;meshes.push(o);slots(o).forEach((m,j)=>originals.set(slotKey(o,j),{color:m.color?.clone(),roughness:m.roughness,map:m.map,normalMap:m.normalMap,normalScale:m.normalScale?.clone(),roughnessMap:m.roughnessMap}));const d=describe(n,f,new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));let g=groups.get(d.key);if(!g){g={...d,parts:[]};groups.set(d.key,g)}g.parts.push(o);byMesh.set(o,g)});$('mat-room').replaceChildren(new Option('Все помещения',''));for(const r of [...new Set([...groups.values()].map(g=>g.room))].sort((a,b)=>a.localeCompare(b,'ru')))$('mat-room').append(new Option(r,r));$('mat-search').value='';$('mat-object').replaceChildren();list();applyAll();refreshVariants();sync()}
 $('mat-room').onchange=list;$('mat-search').oninput=list;
 $('mat-item').onchange=()=>{const g=groups.get($('mat-item').value);if(g)select(g.parts[0])};
 $('mat-object').onchange=()=>{const o=meshes[Number($('mat-object').value)];if(o)select(o)};
 $('mat-slot').onchange=()=>{const i=Number($('mat-slot').value);discard();$('mat-slot').value=String(i);syncValues()};
 $('mat-scope').onchange=()=>{if(pending)preview()};
 for(const id of ['mat-color','mat-texture','mat-finish','mat-scale'])$(id).oninput=preview;
 $('mat-apply').onclick=commit;$('mat-cancel').onclick=()=>{discard();$('mat-message').textContent='Предпросмотр отменён'};
 $('mat-clear').onclick=()=>select(null);$('mat-focus').onclick=()=>navigation?.focus(item?.parts||[]);
 $('material-editor').addEventListener('toggle',()=>{if(!$('material-editor').open){discard();navigation?.highlight([])}else navigation?.highlight(item?.parts||[])});
 for(const b of document.querySelectorAll('#mat-presets button'))b.onclick=()=>{if(!selected)return;$('mat-texture').value=b.dataset.texture;$('mat-color').value=b.dataset.color;preview()};
 for(const color of ['#e9e4da','#d1b18a','#b2a18b','#74543a','#79816e','#333333']){const b=document.createElement('button');b.type='button';b.style.background=color;b.title=color;b.setAttribute('aria-label','Цвет '+color);b.onclick=()=>{$('mat-color').value=color;preview()};$('mat-swatches').append(b)}
 function travel(from,to){if(!from.length)return;discard();to.push(snapshot());data.variants[data.active][floor]=from.pop();applyAll();sync();save()}
 $('mat-undo').onclick=()=>travel(undo,redo);$('mat-redo').onclick=()=>travel(redo,undo);
 $('mat-reset').onclick=()=>{if(!selected)return;discard();push();for(const [o,i] of targets()){delete entries()[slotKey(o,i)];apply(o,i,effective(o,i))}sync();save()};
 $('mat-reset-floor').onclick=()=>{if(!floor||!confirm('Сбросить материалы этого этажа в текущем варианте?'))return;discard();push();delete data.variants[data.active][floor];applyAll();sync();save()};
 $('mat-variant').onchange=()=>{discard();data.active=$('mat-variant').value;undo=[];redo=[];refreshVariants();if(floor)applyAll();sync();save()};
 $('mat-new').onclick=()=>{discard();const n=prompt('Название нового варианта');if(!n?.trim()||Object.hasOwn(data.variants,n.trim())||['__proto__','constructor','prototype'].includes(n.trim()))return;data.variants[n.trim()]=JSON.parse(JSON.stringify(data.variants[data.active]));if(data.themes[data.active])data.themes[n.trim()]=data.themes[data.active];data.active=n.trim();undo=[];redo=[];history();refreshVariants();save()};
 $('mat-export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='townhouse-materials.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
 $('mat-import').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const d=JSON.parse(await f.text());if(d.version!==1||!d.variants||typeof d.variants!=='object'||!Object.hasOwn(d.variants,d.active))throw Error('Неверный формат');for(const floors of Object.values(d.variants)){if(!floors||typeof floors!=='object')throw Error('Неверный вариант');for(const changes of Object.values(floors)){if(!changes||typeof changes!=='object')throw Error('Неверный этаж');for(const v of Object.values(changes)){if(!v||!/^#[0-9a-f]{6}$/i.test(v.color)||!['original','plain',...materialIds].includes(v.texture)||!['original','matte','satin','gloss'].includes(v.finish)||!Number.isFinite(v.scale)||v.scale<1||v.scale>8)throw Error('Неверный материал')}}}if(d.themes!==undefined&&(typeof d.themes!=='object'||d.themes===null||Array.isArray(d.themes)||Object.entries(d.themes).some(([n,id])=>!Object.hasOwn(d.variants,n)||!hasTheme(id))))throw Error('Неизвестная тема оформления');discard();data=d;normalizeThemes(data);undo=[];redo=[];refreshVariants();if(floor)applyAll();sync();save()}catch(err){$('mat-message').textContent=err.message}finally{e.target.value=''}};
 function activateVariant(name){discard();data.active=name;undo=[];redo=[];refreshVariants();if(floor)applyAll();sync();save()}
 function activateTheme(id){if(!hasTheme(id))return;const label=themes[id].name;let name=Object.keys(data.variants).find(n=>data.themes[n]===id&&n===label)||Object.keys(data.variants).find(n=>data.themes[n]===id);
  if(!name){name=label;let i=2;while(Object.hasOwn(data.variants,name))name=label+' ('+(i++)+')';data.variants[name]={};data.themes[name]=id}
  activateVariant(name);
 }
 const textureSelect=$('mat-texture');
 for(const m of materials){if(![...textureSelect.options].some(o=>o.value===m.id))textureSelect.append(new Option(m.label,m.id))}
 const themeList=$('theme-list');
 for(const [id,t] of Object.entries(themes)){const b=document.createElement('button');b.type='button';b.className='theme-card';b.dataset.theme=id;b.setAttribute('aria-pressed','false');const title=document.createElement('strong');title.textContent=t.name;const desc=document.createElement('small');desc.textContent=t.description;const palette=document.createElement('span');palette.className='theme-palette';for(const c of t.palette){const sw=document.createElement('span');sw.style.background=c;sw.title=c;palette.append(sw)}b.append(title,desc,palette);b.onclick=()=>activateTheme(id);themeList.append(b)}
 $('theme-default').onclick=()=>{if(!Object.hasOwn(data.variants,'Default'))data.variants.Default={};activateVariant('Default')};
 $('theme-original').onclick=()=>{discard();let n='Исходный проект';let i=2;while(Object.hasOwn(data.variants,n))n='Исходный проект ('+(i++)+')';data.variants[n]={};activateVariant(n)};
 const ray=new THREE.Raycaster();let down=null;
 canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,id:e.pointerId}});
 canvas.addEventListener('pointerup',e=>{if(!down||down.id!==e.pointerId||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7||!$('material-editor').open||!$('mat-pick').checked||!getRoot())return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hits=ray.intersectObjects(meshes,false).filter(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent}return true});if(hits.length){select(hits[0].object,hits[0].face?.materialIndex||0)}});
 refreshVariants();sync();return {attach,detach,clearPreview:discard,audit:()=>({writes,shaderChanges,previewSlots:previewParts.length,meshCount:meshes.length})};
}
