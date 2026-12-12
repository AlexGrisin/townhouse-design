// V33: use the actual punctual light positions already authored in each GLB.
// Lighting is a visual proposal, not an electrical/photometric project.
const scenes={
 morning:{label:'Утро',hemi:.48,sun:1.9,environment:.78,exposure:1.08,sunColor:0xffe2c1,sky:0xeae7df,direction:[-8,7,6],local:.35,kelvin:3500,accent:.3},
 day:{label:'День',hemi:.42,sun:2.35,environment:.75,exposure:1.08,sunColor:0xfff2df,sky:0xeae7df,direction:[-7,13,8],local:.12,kelvin:4000,accent:.15},
 sunset:{label:'Закат',hemi:.25,sun:1.25,environment:.48,exposure:1.12,sunColor:0xffbd85,sky:0xd5b7a4,direction:[8,4,-6],local:.65,kelvin:3000,accent:.8},
 evening:{label:'Вечер',hemi:.10,sun:.025,environment:.22,exposure:1.15,sunColor:0x9fbaff,sky:0x34373d,direction:[-7,13,8],local:1,kelvin:3000,accent:1},
 night:{label:'Ночь',hemi:.045,sun:.008,environment:.12,exposure:1.12,sunColor:0x9fbaff,sky:0x242832,direction:[-7,13,8],local:.10,kelvin:2700,accent:.35}
};
const spotRooms={
 '−1':['Столовая','Гостиная','Кухня','Хранение','Санузел'],
 '1':['Гостиная','Столовая','Кухня','Кухня','Прихожая','Санузел'],
 '2':['Главная спальня','Главная спальня','Коридор','Санузел','Кабинет','Малая спальня']
};
const taskRooms={'54':'Главная спальня','84':'Кабинет','95':'Малая спальня'};
function identify(name,floor){
 const n=name.toLowerCase().replace(/ /g,'_'),spot=n.match(/(?:evening_spot_|fixture_spot_glow_)(\d+)/);
 if(spot)return {room:spotRooms[floor]?.[Number(spot[1])],kind:'spot',index:Number(spot[1])};
 if(/evening_pendant|fixture_glow_/.test(n))return {room:/cabinet_top_71/.test(n)?'Кухня':'Столовая',kind:'pendant'};
 if(/evening_kitchen|fixture_kitchen_glow/.test(n))return {room:'Кухня',kind:'linear'};
 const task=n.match(/evening_task_.*tabletop_(54|84|95)/);
 if(task)return {room:taskRooms[task[1]],kind:'task'};
 return null;
}
function kelvinRGB(k){const t=k/100;const clamp=x=>Math.max(0,Math.min(255,x))/255;return [clamp(t<=66?255:329.698727446*Math.pow(t-60,-.1332047592)),clamp(t<=66?99.4708025861*Math.log(t)-161.1195681661:288.1221695283*Math.pow(t-60,-.0755148492)),clamp(t>=66?255:t<=19?0:138.5177312231*Math.log(t-10)-305.0447927307)]}
export function createInteriorLighting(THREE,scene,invalidate){
 const $=id=>document.getElementById(id),key='townhouse-lighting-v1';
 let settings={version:1,scenario:'day',temperature:'auto',rooms:{}};
 try{const s=JSON.parse(localStorage.getItem(key));if(s?.version===1&&Object.hasOwn(scenes,s.scenario)&&['auto','2700','3000','3500','4000'].includes(s.temperature)&&s.rooms&&typeof s.rooms==='object')settings=s}catch{}
 let rig=null,entries=[],glows=[],floor=null,quality='balanced',onChange=()=>{};
 function save(){try{localStorage.setItem(key,JSON.stringify(settings))}catch{}}
 const level=room=>{const n=settings.rooms[floor]?.[room];return Number.isFinite(n)?Math.max(0,Math.min(100,n)):100};
 const factor=e=>{const s=scenes[settings.scenario];return level(e.room)/100*(e.kind==='stair'||e.kind==='linear'?s.accent:s.local)};
 const tint=()=>new THREE.Color().setRGB(...kelvinRGB(settings.temperature==='auto'?scenes[settings.scenario].kelvin:Number(settings.temperature)),THREE.SRGBColorSpace);
 function detach(){for(const g of glows){g.material.emissive?.copy(g.base);g.material.emissiveIntensity=g.intensity}glows=[];if(rig){for(const e of entries)e.light.shadow?.dispose();scene.remove(rig);rig.clear()}rig=null;entries=[];floor=null;$('lighting-rooms').replaceChildren();$('lighting-status').textContent='Загрузка этажа…'}
 function add(room,kind,p,aim,cd,range,angle,source){
  if(!room)return;
  const light=new THREE.SpotLight(0xffffff,0,range,angle,.65,2);
  light.name='V33 '+room+' '+kind;light.position.copy(p);light.target.position.copy(aim);
  light.shadow.mapSize.set(512,512);light.shadow.camera.near=.05;light.shadow.camera.far=range;light.shadow.bias=-.00015;light.shadow.normalBias=.015;
  rig.add(light,light.target);entries.push({room,kind,light,cd,source});
 }
 function attach(root,f){
  detach();floor=f;rig=new THREE.Group();rig.name='V33 web lighting rig';scene.add(rig);root.updateMatrixWorld(true);
  const original=[];root.traverse(o=>{if(o.isLight){const i=identify(o.name,f);if(i?.room)original.push({o,i});o.visible=false}
   if(o.isMesh&&/fixture_.*glow/i.test(o.name)){const i=identify(o.name,f);if(i?.room)for(const material of [].concat(o.material))if(material.emissive)glows.push({...i,material,base:material.emissive.clone(),intensity:material.emissiveIntensity})}});
  for(const {o,i} of original){const p=o.getWorldPosition(new THREE.Vector3()),target=p.clone();target.y=i.kind==='pendant'||i.kind==='linear'||i.kind==='task'?.85:.15;
   const options={spot:[125,3.8,.62],pendant:[70,2.8,.66],linear:[65,3.2,.50],task:[12,1.0,.68]}[i.kind];
   add(i.room,i.kind,p,target,...options,o.name);
  }
  // Two low-output step accents positioned over the existing stair run. No new mesh or structural change.
  const steps=[];root.traverse(o=>{if(o.isMesh&&/^(V21[ _](B1|F1)|V29[ _]descent[ _]F1)[ _]/.test(o.name)){const b=new THREE.Box3().setFromObject(o);if(b.max.y>=0||f==='2')steps.push(b)}});
  if(steps.length){steps.sort((a,b)=>a.max.y-b.max.y);for(const b of [steps[Math.floor(steps.length*.35)],steps[Math.floor(steps.length*.7)]]){const c=b.getCenter(new THREE.Vector3()),p=c.clone();p.y=b.max.y+.55;add('Лестница','stair',p,new THREE.Vector3(c.x,b.max.y,c.z),5,1.25,.65,'inferred stair accent')}}
  // Additional proposed task zones, based on the wardrobe and laundry positions
  // in the existing model. No construction or fixture position is implied.
  if(f==='−1')add('Постирочная','task',new THREE.Vector3(2.4,2.95,1.0),new THREE.Vector3(2.4,1.0,.8),55,2.8,.55,'inferred laundry task');
  if(f==='2')add('Гардеробная','spot',new THREE.Vector3(4.7,2.68,5.1),new THREE.Vector3(4.7,.2,5.1),100,3.2,.48,'inferred dressing spot');
  // Preserve the existing geometry, materials and catalog; these lights are viewer-only.
  const rooms=[...new Set(entries.map(e=>e.room))];
  for(const room of rooms){const label=document.createElement('label'),name=document.createElement('span'),input=document.createElement('input'),out=document.createElement('output');
   name.textContent=room;input.type='range';input.min='0';input.max='100';input.step='5';input.value=String(level(room));input.dataset.lightRoom=room;input.setAttribute('aria-label',room);out.textContent=input.value+'%';
   input.oninput=()=>{settings.rooms[floor]??={};settings.rooms[floor][room]=Number(input.value);out.textContent=input.value+'%';save();apply()};
   label.append(name,input,out);$('lighting-rooms').append(label);
  }
  apply();
 }
 function apply(){const color=tint(),active=entries.filter(e=>factor(e)>0),shadow=quality==='ultra'?(active.find(e=>e.kind==='spot')||null):null;
  for(const e of entries){e.light.color.copy(color);e.light.intensity=e.cd*factor(e);e.light.castShadow=e===shadow}
  for(const g of glows){g.material.emissive.copy(color);g.material.emissiveIntensity=2*factor(g)}
  $('lighting-status').textContent=floor?entries.length+' источников · '+active.length+' активных · '+(settings.temperature==='auto'?scenes[settings.scenario].kelvin:settings.temperature)+' K':'Загрузка этажа…';
  $('lighting-scenario').value=settings.scenario;$('lighting-temperature').value=settings.temperature;$('night').textContent=['evening','night'].includes(settings.scenario)?'День':'Вечер';
  onChange();invalidate(true);
 }
 function setScenario(id){if(!Object.hasOwn(scenes,id))return;settings.scenario=id;save();apply()}
 $('lighting-scenario').onchange=e=>setScenario(e.target.value);
 $('lighting-temperature').onchange=e=>{settings.temperature=e.target.value;save();apply()};
 $('lighting-reset').onclick=()=>{if(!floor)return;delete settings.rooms[floor];settings.temperature='auto';for(const input of $('lighting-rooms').querySelectorAll('input')){input.value='100';input.nextElementSibling.textContent='100%'}save();apply()};
 $('lighting-scenario').value=settings.scenario;$('lighting-temperature').value=settings.temperature;
 return {attach,detach,setScenario,toggle(){setScenario(['evening','night'].includes(settings.scenario)?'day':'evening')},setQuality(q){quality=q;apply()},setOnChange(fn){onChange=fn},get preset(){return scenes[settings.scenario]},get scenario(){return settings.scenario},audit(){return {floor,scenario:settings.scenario,temperature:settings.temperature==='auto'?scenes[settings.scenario].kelvin:Number(settings.temperature),lights:entries.map(e=>({room:e.room,kind:e.kind,source:e.source,intensity:e.light.intensity,shadow:e.light.castShadow,position:e.light.position.toArray()})),rooms:Object.fromEntries([...new Set(entries.map(e=>e.room))].map(r=>[r,level(r)]))}}};
}
