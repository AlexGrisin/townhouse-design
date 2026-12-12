// Plan audit: appliance fronts, existing cabinet footprints retained.
export function addPlanAppliances(THREE,root,floor){
 const metal=new THREE.MeshStandardMaterial({name:'Appliance stainless steel',color:0x8c9295,metalness:.72,roughness:.34});
 const black=new THREE.MeshPhysicalMaterial({name:'Appliance black glass',color:0x171b20,roughness:.22,metalness:.2,clearcoat:.7});
 const white=new THREE.MeshStandardMaterial({name:'Laundry enamel',color:0xe6e7e5,roughness:.35});
 const trim=new THREE.MeshStandardMaterial({name:'Appliance trim',color:0x33363a,roughness:.45});
 const display=new THREE.MeshStandardMaterial({name:'Appliance display',color:0x152328,emissive:0x38534e,emissiveIntensity:.25});
 function remove(prefix){const a=[];root.traverse(o=>{if(o.isMesh&&o.name.startsWith(prefix+'_detail'))a.push(o)});for(const o of a)o.removeFromParent()}
 function unit(name,x,z,y,angle){const g=new THREE.Group();g.name=name;g.position.set(x,y,z);g.rotation.y=angle;root.add(g);return g}
 function box(g,name,x,y,z,w,h,d,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.name=g.name+' '+name;o.position.set(x,y,z);g.add(o);return o}
 function panel(g,name,w,h,y,m=metal){box(g,name,0,y,0,w,h,.024,m)}
 function handle(g,y,w=.43){box(g,'handle',0,y,.035,w,.022,.032,metal)}
 function oven(g,w,h,y,name){panel(g,name,w,h,y,trim);box(g,name+' glass',0,y-.035,.016,w-.07,h-.16,.02,black);box(g,name+' controls',0,y+h/2-.065,.016,w-.035,.09,.02,metal);box(g,name+' display',0,y+h/2-.065,.03,.10,.03,.005,display);handle(g,y+h/2-.14,w-.12)}
 function fridge(g,w,h){panel(g,'upper door',w,h*.69,h*.31+h*.345,metal);panel(g,'lower door',w,h*.30,h*.15,metal);box(g,'upper handle',w*.36,h*.65,.033,.022,.42,.026,trim);box(g,'lower handle',w*.36,h*.20,.033,.022,.22,.026,trim)}
 function laundry(g,y,name){panel(g,name,.59,.84,y,white);const ring=new THREE.Mesh(new THREE.TorusGeometry(.205,.028,12,48),metal);ring.name=g.name+' '+name+' ring';ring.position.set(0,y-.04,.029);g.add(ring);const glass=new THREE.Mesh(new THREE.CircleGeometry(.183,48),black);glass.name=g.name+' '+name+' glass';glass.position.set(0,y-.04,.035);g.add(glass);box(g,name+' controls',0,y+.34,.02,.53,.09,.018,trim);box(g,name+' display',.12,y+.34,.033,.13,.035,.006,display)}
 if(floor==='−1'){
  // Plan: refrigerator in lower 600 mm bay, laundry pair in upper labelled bay.
  remove('B1_cabinet_73');remove('B1_cabinet_top_74');
  remove('B1_cabinet_83');remove('B1_cabinet_top_84');
  const r=unit('V19 basement refrigerator',1.421,5.9802,0,Math.PI);
  box(r,'body',0,.95,-.30,.60,1.90,.56,metal);fridge(r,.60,1.90);
  // Plan specifies 630 mm bay. Nominal 590 mm appliance width; 20 mm side clearance.
  // Position derived from left edge of former cabinet; adjacent wall fit remains to verify.
  remove('B1_cabinet_37');remove('B1_cabinet_top_38');
  const l=unit('V19 laundry stack',3.54,.934,0,0);
  box(l,'body',0,.88,-.30,.59,1.76,.58,white);
  const stack=new THREE.Group();stack.name='V19 laundry appliance fronts';l.add(stack);
  laundry(stack,.44,'washer');laundry(stack,1.32,'dryer');
 }
 if(floor==='1'){
  remove('F1_cabinet_64');remove('F1_cabinet_top_65');
  // Refrigerator opens toward the kitchen aisle (+X), as shown on the plan.
  const r=unit('V19 kitchen refrigerator',7.273,1.78645,0,Math.PI/2);
  box(r,'body',0,1.15,-.30,.59,2.30,.60,metal);fridge(r,.59,2.28);
  // Oven / microwave column: existing modeled end bay is wider than plan 600 mm.
  remove('F1_cabinet_62');remove('F1_cabinet_top_63');
  const c=unit('V19 oven microwave column',10.186,.8813,0,0);
  box(c,'column carcass',0,1.15,-.2925,.60,2.30,.585,white);
  panel(c,'lower cabinet',.60,.65,.325,white);
  oven(c,.595,.595,.96,'oven');oven(c,.595,.38,1.46,'microwave');
  panel(c,'upper cabinet',.60,.60,1.98,white);
  // Dishwasher: 600 mm module directly beside sink, front toward aisle.
  remove('F1_cabinet_56');
  const d=unit('V19 dishwasher',8.12795,.9024,0,0);
  box(d,'body',0,.44,-.30,.59,.88,.60,white);panel(d,'door',.59,.76,.43,white);handle(d,.76,.42);
  // Freezer under island countertop, first bay on aisle-facing side.
  // Retain island carcass, countertop and structural parts. Front is offset outside its measured bounds.
  const f=unit('V19 undercounter freezer',8.355,2.3103,0,-Math.PI/2);
  panel(f,'integrated freezer front',.606,.84,.44,white);handle(f,.79,.42);
 }
}
