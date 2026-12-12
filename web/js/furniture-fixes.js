// V18: plan-based television placement and chair orientation. Units: metres.
// Existing furniture positions and GLB geometry are retained; only chair yaw changes.
export function fixFurniture(THREE,root,floor){
 const config={
 '−1':{chairs:[[57,58,52],[59,60,52],[61,62,52],[63,64,52],[65,66,52],[67,68,52]],prefix:'B1',tv:[{id:'lounge',x:4.276,z:2.43,y:1.10,inches:55}]},
 '1':{chairs:[[72,73,70],[74,75,70],[76,77,70],[91,92,86],[93,94,86],[95,96,86],[97,98,86]],prefix:'F1',tv:[{id:'living',x:2.339,z:2.40,y:1.10,inches:55}]},
 '2':{chairs:[[59,60,54],[89,90,84],[100,101,95]],prefix:'F2',tv:[{id:'bedroom-left',x:1.137,z:1.65,y:1.40,inches:43},{id:'bedroom-right',x:8.308,z:3.44,y:1.40,inches:43}]}
 }[floor];if(!config)return;
 const {prefix}=config;
 const group=(type,id)=>{const out=[];const re=new RegExp('^'+prefix+'_'+type+'_'+id+'_detail[0-9]+$');root.traverse(o=>{if(o.isMesh&&re.test(o.name))out.push(o)});return out};
 const bounds=objects=>{const b=new THREE.Box3();for(const o of objects)b.union(new THREE.Box3().setFromObject(o));return b};
 root.updateMatrixWorld(true);
 for(const [seatId,backId,tableId] of config.chairs){
  const seats=group('seat',seatId),backs=group('back',backId),tables=group(floor==='1'&&tableId===70?'cabinet':'tabletop',tableId);
  if(!seats.length||!backs.length||!tables.length){console.warn('Chair alignment skipped',floor,seatId);continue}
  const sb=bounds(seats),bb=bounds(backs),tb=bounds(tables),c=sb.getCenter(new THREE.Vector3()),b=bb.getCenter(new THREE.Vector3());
  const toward=tb.getCenter(new THREE.Vector3()).sub(c);toward.y=0;
  // Aim perpendicular to the nearest table edge rather than diagonally at its centre.
  const dx=Math.max(tb.min.x-c.x,0,c.x-tb.max.x),dz=Math.max(tb.min.z-c.z,0,c.z-tb.max.z);
  if(dx>dz)toward.set(Math.sign(toward.x),0,0);else if(dz>0)toward.set(0,0,Math.sign(toward.z));else if(Math.abs(toward.x)>Math.abs(toward.z))toward.set(Math.sign(toward.x),0,0);else toward.set(0,0,Math.sign(toward.z));
  const forward=c.clone().sub(b);forward.y=0;if(forward.lengthSq()<1e-8||toward.lengthSq()<1e-8)continue;
  const angle=Math.atan2(toward.x,toward.z)-Math.atan2(forward.x,forward.z);
  if(Math.abs(Math.sin(angle))<1e-7&&Math.cos(angle)>0)continue;
  const pivot=new THREE.Group();pivot.name=prefix+'_chair_pivot_'+seatId;pivot.position.copy(root.worldToLocal(c.clone()));root.add(pivot);pivot.updateMatrixWorld(true);
  for(const part of [...seats,...backs])pivot.attach(part);
  pivot.rotation.y+=angle;pivot.updateMatrixWorld(true);
 }
 const housing=new THREE.MeshStandardMaterial({name:'TV housing charcoal',color:0x17191c,roughness:.65,metalness:.15});
 const glass=new THREE.MeshPhysicalMaterial({name:'TV screen dark glass',color:0x101419,roughness:.24,metalness:.15,clearcoat:.65,clearcoatRoughness:.2});
 for(const t of config.tv){
  const w=t.inches*.0254*16/Math.sqrt(337),h=w*9/16;
  const tv=new THREE.Group();tv.name='V18 TV '+t.id;tv.position.set(t.x,t.y,t.z);root.add(tv);
  const part=(name,geo,mat,z)=>{const o=new THREE.Mesh(geo,mat);o.name='V18 TV '+t.id+' '+name;o.position.z=z;tv.add(o)};
  part('housing',new THREE.BoxGeometry(w+.018,h+.018,.045),housing,0);
  part('screen',new THREE.PlaneGeometry(w,h),glass,.023);
  part('bracket',new THREE.BoxGeometry(.22,.15,.035),housing,-.04);
 }
 root.updateMatrixWorld(true);
}
