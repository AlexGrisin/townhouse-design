// Material editor: per-floor, per-mesh and per-material-slot overrides.
export function createMaterialEditor(THREE, canvas, camera, getRoot, getFloor) {
 const $=id=>document.getElementById(id), key='townhouse-materials-v1';
 let data={version:1,active:'Default',variants:{Default:{}}}, selected=null, meshes=[], originals=new Map(), generated=new Map(), floor=null;
 try{const saved=JSON.parse(localStorage.getItem(key));if(saved?.version===1&&saved.variants?.[saved.active])data=saved}catch{}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(data));$('mat-message').textContent='Сохранено на этом устройстве'}catch{$('mat-message').textContent='Хранилище недоступно; экспортируйте JSON'}};
 const entries=()=>data.variants[data.active][floor]??={};
 const slotKey=(o,i)=>o.userData.editorKey+':'+i;
 const slots=o=>Array.isArray(o.material)?o.material:[o.material];
 function texture(kind,scale){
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
 function restore(o,i){const m=slots(o)[i],b=originals.get(slotKey(o,i));if(!b)return;if(m.color&&b.color)m.color.copy(b.color);if('roughness'in m)m.roughness=b.roughness;m.map=b.map;if('roughnessMap'in m)m.roughnessMap=b.roughnessMap;m.needsUpdate=true}
 function apply(o,i,v){restore(o,i);if(!v)return;const m=slots(o)[i];if(v.color&&m.color)m.color.set(v.color);if(v.finish&&v.finish!=='original'&&'roughness'in m){m.roughness={matte:.88,satin:.48,gloss:.16}[v.finish];m.roughnessMap=null}if(v.texture==='plain')m.map=null;else if(v.texture&&v.texture!=='original'&&o.geometry?.attributes?.uv)m.map=texture(v.texture,Number(v.scale)||1);m.needsUpdate=true}
 function applyAll(){for(const o of meshes)slots(o).forEach((m,i)=>apply(o,i,entries()[slotKey(o,i)]));sync()}
 function sync(){const enabled=!!selected;for(const id of ['mat-color','mat-texture','mat-finish','mat-scale','mat-reset','mat-apply','mat-group','mat-scope'])$(id).disabled=!enabled;$('mat-target').textContent=selected?selected.name||'Mesh':'Выберите объект';const s=$('mat-slot');s.replaceChildren();if(!enabled)return;slots(selected).forEach((m,i)=>{const op=document.createElement('option');op.value=i;op.textContent=m.name||'Material '+(i+1);s.append(op)});syncValues()}
 function syncValues(){if(!selected)return;const i=Number($('mat-slot').value)||0,m=slots(selected)[i],v=entries()[slotKey(selected,i)]||{};$('mat-color').value=m.color?'#'+m.color.getHexString():'#ffffff';$('mat-texture').value=v.texture||'original';$('mat-finish').value=v.finish||'original';$('mat-scale').value=v.scale||1;$('mat-group').textContent='Материал: '+(m.name||'без имени');$('mat-message').textContent=selected.geometry?.attributes?.uv?'':'У объекта нет UV: текстуры недоступны, цвет работает'}
 function select(o){selected=o;$('mat-object').value=String(meshes.indexOf(o));sync()}
 function refreshVariants(){const s=$('mat-variant');s.replaceChildren();for(const n of Object.keys(data.variants)){const op=document.createElement('option');op.value=n;op.textContent=n;s.append(op)}s.value=data.active}
 function update(){if(!selected)return;const i=Number($('mat-slot').value)||0,m=slots(selected)[i],v={color:$('mat-color').value,texture:$('mat-texture').value,finish:$('mat-finish').value,scale:Number($('mat-scale').value)};const group=$('mat-scope').value==='group'&&m.name;for(const o of meshes)slots(o).forEach((other,j)=>{if((o===selected&&j===i)||(group&&other.name===m.name)){entries()[slotKey(o,j)]=v;apply(o,j,v)}});save()}
 function attach(root,f){selected=null;meshes=[];originals.clear();generated.clear();floor=f;const counts=new Map();root.traverse(o=>{if(!o.isMesh)return;const n=o.name||'Mesh',i=counts.get(n)||0;counts.set(n,i+1);o.userData.editorKey=n+'#'+i;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();meshes.push(o);slots(o).forEach((m,j)=>originals.set(slotKey(o,j),{color:m.color?.clone(),roughness:m.roughness,map:m.map,roughnessMap:m.roughnessMap}))});const s=$('mat-object');s.replaceChildren(new Option('Выбрать из списка',''));meshes.forEach((o,i)=>s.append(new Option(o.name||'Mesh '+i,String(i))));applyAll();refreshVariants()}
 $('mat-object').onchange=()=>{const v=$('mat-object').value;if(v===''){selected=null;sync()}else select(meshes[Number(v)])};
 $('mat-slot').onchange=syncValues;
 for(const id of ['mat-color','mat-texture','mat-finish','mat-scale'])$(id).oninput=update;
 $('mat-apply').onclick=update;
 $('mat-reset').onclick=()=>{if(!selected)return;const i=Number($('mat-slot').value)||0;delete entries()[slotKey(selected,i)];restore(selected,i);syncValues();save()};
 $('mat-reset-floor').onclick=()=>{if(!floor||!confirm('Сбросить материалы этого этажа в текущем варианте?'))return;delete data.variants[data.active][floor];applyAll();save()};
 $('mat-variant').onchange=()=>{data.active=$('mat-variant').value;if(floor)applyAll();save()};
 $('mat-new').onclick=()=>{const n=prompt('Название нового варианта');if(!n?.trim()||Object.hasOwn(data.variants,n.trim())||['__proto__','constructor','prototype'].includes(n.trim()))return;data.variants[n.trim()]=JSON.parse(JSON.stringify(data.variants[data.active]));data.active=n.trim();refreshVariants();save()};
 $('mat-export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='townhouse-materials.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
 $('mat-import').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const d=JSON.parse(await f.text());if(d.version!==1||!d.variants||typeof d.variants!=='object'||!Object.hasOwn(d.variants,d.active))throw Error('Неверный формат');for(const floors of Object.values(d.variants)){if(!floors||typeof floors!=='object')throw Error('Неверный вариант');for(const changes of Object.values(floors)){if(!changes||typeof changes!=='object')throw Error('Неверный этаж');for(const v of Object.values(changes)){if(!v||!/^#[0-9a-f]{6}$/i.test(v.color)||!['original','plain','wood','stone','fabric','tile','plaster'].includes(v.texture)||!['original','matte','satin','gloss'].includes(v.finish)||!Number.isFinite(v.scale)||v.scale<1||v.scale>8)throw Error('Неверный материал')}}}data=d;refreshVariants();if(floor)applyAll();save()}catch(err){$('mat-message').textContent=err.message}finally{e.target.value=''}};
 const ray=new THREE.Raycaster();let down=null;
 canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,id:e.pointerId}});
 canvas.addEventListener('pointerup',e=>{if(!down||down.id!==e.pointerId||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7||!$('mat-pick').checked||!getRoot())return;const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hits=ray.intersectObjects(meshes,false).filter(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent}return true});if(hits.length){select(hits[0].object);$('mat-slot').value=String(hits[0].face?.materialIndex||0);syncValues()}});
 refreshVariants();sync();return {attach};
}
