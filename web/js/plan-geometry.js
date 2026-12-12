// V21/V23: plan footprint corrections. Coordinates in metres, Y up.
// Measured plan pages 1–2; vertical stair levels and door finishes are provisional.
export function correctPlanGeometry(THREE,root,floor){
 const mat=(name,color)=>new THREE.MeshStandardMaterial({name,color,roughness:.65});
 const oak=mat('Plan oak',0x96785a), wood=mat('Plan cabinet',0xc3b69f), door=mat('Plan door',0xc9c0ad);
 const mirror=new THREE.MeshPhysicalMaterial({name:'Mirror approximation',color:0xc5d1d5,metalness:1,roughness:.045});
 const glass=new THREE.MeshPhysicalMaterial({name:'Display glass',color:0xdce9e8,transparent:true,opacity:.24,roughness:.12,metalness:.05,depthWrite:false});
 function meshes(re){const a=[];root.traverse(o=>{if(o.isMesh&&re.test(o.name))a.push(o)});return a}
 function bounds(a){root.updateMatrixWorld(true);const b=new THREE.Box3();for(const o of a)b.union(new THREE.Box3().setFromObject(o));return b}
 function box(n,x0,x1,y0,y1,z0,z1,m){if(Math.min(x1-x0,y1-y0,z1-z0)<=0)throw Error('Invalid box '+n);const o=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),m);o.name=n;o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);root.add(o);return o}
 function tread(n,poly,h,m){const s=new THREE.Shape();poly.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-Math.PI/2);const o=new THREE.Mesh(g,m);o.name=n;root.add(o)}
 const rect=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
 if(floor==='−1'){
  // Plan shows 1300 mm lower flight and a 1220 mm turn. Only the drawn portion
  // is modeled; full rise / continuation cannot be derived from these sheets.
  const old=meshes(/^B1_(stair|winder)_\d+$/);
  if(old.length!==10)throw Error('Unexpected basement stair count '+old.length);
  const m=old[0].material;old.forEach(o=>o.removeFromParent());
  const x=.3096,z=.2838,turn=1.0114,run=1.878;
  for(let i=0;i<6;i++){const far=z+turn+run-i*run/6;tread('V21 B1 stair '+(i+1),rect(x,x+1.30,far-run/6,far),.2*(i+1),m)}
  const p=[x+1.22,z+turn];
  const edge=[[x,z+turn],[x,z+.65*turn],[x+.50,z],[x+1.22,z]];
  const wedges=[[p,edge[0],edge[1]],[p,edge[1],[x,z],edge[2]],[p,edge[2],edge[3]]];
  wedges.forEach((poly,i)=>tread('V21 B1 winder '+(i+7),poly,.2*(i+7),m));
  // The missing upper run remains an explicit audit issue.
  for(const o of meshes(/^B1_cabinet_(50|top_51)_detail\d+$/))o.position.y+=.20;
 }
 // V29 stair preview: shared U-plan, lower left approach and upper right landing.
 // Heights 3.30 / 2.95 m are inferred from ceiling heights + 150 mm slab.
 // The basement continuation beyond the drawn steps remains an inferred preview.
 const x=.3096,z=.2838,L=1.16,C=1.75,R=1.07,D=1.19,rx=x+L+C,join=z+D,far=join+.79;
 function flightPolys(){
  const polys=[];
  for(let i=0;i<3;i++)polys.push(rect(rx,rx+R,far-(i+1)*.79/3,far-i*.79/3));
  const p=[rx,join],e=[[rx+R,join],[rx+R,z+D/2],[rx+R,z],[rx+R*.42,z],[rx,z]];
  polys.push([p,e[0],e[1]],[p,e[1],e[2],e[3]],[p,e[3],e[4]]);
  for(let i=2;i>=0;i--)polys.push(rect(x+L+i*C/3,x+L+(i+1)*C/3,z,join));
  const q=[x+L,join],a=[[x+L,z],[x+L*.5,z],[x,z],[x,z+D/2],[x,join]];
  polys.push([q,a[0],a[1]],[q,a[1],a[2],a[3]],[q,a[3],a[4]]);
  for(let i=0;i<3;i++)polys.push(rect(x,x+L,join+i*.88/3,join+(i+1)*.88/3));
  return polys.reverse();
 }
 function solid(n,poly,holes,base,thickness,m){
  const shape=new THREE.Shape();poly.forEach(([a,b],i)=>i?shape.lineTo(a,-b):shape.moveTo(a,-b));shape.closePath();
  for(const h of holes){const path=new THREE.Path();h.forEach(([a,b],i)=>i?path.lineTo(a,-b):path.moveTo(a,-b));path.closePath();shape.holes.push(path)}
  const g=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false});g.rotateX(-Math.PI/2);
  const o=new THREE.Mesh(g,m);o.name=n;o.position.y=base;root.add(o);return o;
 }
 function flight(n,rise,offset,m){
  const polys=flightPolys(),step=rise/(polys.length+1);
  polys.forEach((poly,i)=>solid(n+(i+1),poly,[],offset+step*i,step,m));
 }
 function basementDescent(m){
  // Match all nine measured lower treads to V21; only upper continuation is provisional.
  const turn=1.0114,run=1.878;
  const polys=[];
  for(let i=0;i<6;i++){const end=z+turn+run-i*run/6;polys.push(rect(x,x+1.30,end-run/6,end))}
  const p=[x+1.22,z+turn],edge=[[x,z+turn],[x,z+.65*turn],[x+.50,z],[x+1.22,z]];
  polys.push([p,edge[0],edge[1]],[p,edge[1],[x,z],edge[2]],[p,edge[2],edge[3]]);
  polys.forEach((poly,i)=>solid('V29 descent B1 '+(i+1),poly,[],-3.30+.2*i,.2,m));
  const remaining=[];
  for(let i=0;i<3;i++)remaining.push(rect(x+1.22+(rx-x-1.22)*i/3,x+1.22+(rx-x-1.22)*(i+1)/3,z,join));
  const q=[rx,join];remaining.push([q,[rx,z],[rx+R,z],[rx+R,z+D/2]],[q,[rx+R,z+D/2],[rx+R,join]]);
  for(let i=0;i<3;i++)remaining.push(rect(rx,rx+R,join+i*.79/3,join+(i+1)*.79/3));
  const step=(3.30-1.8)/(remaining.length+1);
  remaining.forEach((poly,i)=>solid('V29 descent B1 '+(i+10),poly,[],-1.5+step*i,step,m));
 }
 if(floor==='1'||floor==='2'){
  const slab=meshes(new RegExp('^F'+floor+'_slab_0$'))[0];if(!slab)throw Error('Missing stair slab '+floor);
  const outer=floor==='1'?[[0,0],[10.93611,0],[10.93611,4.15572],[9.72608,4.15572],[9.72608,6.13481],[10.93611,6.13481],[10.93611,6.43467],[0,6.43467]]:
    [[0,0],[10.922,0],[10.922,6.46994],[-1.19592,6.46994],[-1.19592,2.34597],[0,2.34597],[.30339,1.47461]];
  const l=floor==='1'?x:.305,top=floor==='1'?z:.29986,right=floor==='1'?rx+R:4.28978,corner=floor==='1'?rx:3.2187,bend=floor==='1'?join:1.47461;
  const hole=[[l,top],[right,top],[right,far],[corner,far],[corner,bend],[l,bend]];
  const material=slab.material;slab.removeFromParent();solid(slab.name,outer,[hole],-.15,.15,material);
  if(floor==='1'){
   const old=meshes(/^F1_(stair|winder)_\d+$/);if(old.length!==15)throw Error('Unexpected F1 stair count '+old.length);
   const m=old[0].material;old.forEach(o=>o.removeFromParent());
   flight('V21 F1 ',2.95,0,m);
   basementDescent(m);
  }else{
   const old=meshes(/^F2_stair_guard_44$/);if(old.length!==1)throw Error('Missing upper stair guard');
   const b=bounds(old),m=old[0].material;old[0].removeFromParent();
   box('F2_stair_guard_44',b.min.x,3.17,b.min.y,b.max.y,b.min.z,b.max.z,m);
   flight('V29 descent F1 ',2.95,-2.95,oak);
  }
 }
 // Closed leaves only for rectangular, unambiguous openings. Existing headers retained.
 const pre={'−1':'B1','1':'F1','2':'F2'}[floor];
 for(const h of meshes(new RegExp('^'+pre+'_door_header_\\d+$'))){
  const b=bounds([h]),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
  if(Math.min(s.x,s.z)>.20||Math.max(s.x,s.z)<.65||Math.max(s.x,s.z)>1.1)continue;
  const alongX=s.x>s.z,w=Math.max(s.x,s.z)-.055,H=b.min.y-.025,n='V23 door_leaf '+h.name;
  if(alongX)box(n,c.x-w/2,c.x+w/2,.012,H,c.z-.021,c.z+.021,door);
  else box(n,c.x-.021,c.x+.021,.012,H,c.z-w/2,c.z+w/2,door);
 }
 // Replace the clearly labelled shelf/display cabinet bodies, keep their measured envelopes.
 function shelf(id,topId,front,sections,glazed=false){
  const old=meshes(new RegExp('^'+pre+'_cabinet_('+id+'|top_'+topId+')_detail\\d+$'));
  if(!old.length)throw Error('Missing cabinet '+id);
  const b=bounds(old),l=b.min.x,r=b.max.x,t=b.min.z,d=b.max.z,lo=b.min.y,hi=b.max.y;
  old.forEach(o=>o.removeFromParent());const n='V23 '+(glazed?'display ':'shelf ')+id;
  const m=old[0].material||wood,k=.024;
  box(n+' left',l,l+k,lo,hi,t,d,m);box(n+' right',r-k,r,lo,hi,t,d,m);
  for(let j=0;j<=3;j++){const y=lo+(hi-lo-k)*j/3;box(n+' horizontal '+j,l+k,r-k,y,y+k,t,d,m)}
  for(let j=1;j<sections;j++){const x=l+(r-l)*j/sections;box(n+' divider '+j,x-k/2,x+k/2,lo+k,hi-k,t,d,m)}
  const back=front===1?t:d-k;box(n+' back',l+k,r-k,lo+k,hi-k,back,back+k,m);
  if(glazed){const z=front===1?d:t;box(n+' glass',l+k,r-k,lo+k,hi-k,z-.005,z+.005,glass)}
 }
 if(floor==='−1')shelf(87,88,-1,3);
 if(floor==='1'){
  shelf(99,100,-1,5);shelf(101,102,-1,2,true);
  // Hall mirror over suspended unit; mounting height/finish provisional.
  box('V23 hall mirror',7.6358,8.5058,.95,2.18,6.112,6.124,mirror);
 }
 if(floor==='2'){
  shelf(82,83,1,2);
  // Floor 2 furniture plan: 1070 mm display + 430 mm open shelf, total 1500 mm.
  // Both face the corridor (negative Z), against the partition at Z=4.373 m.
  const hallOld=meshes(/^F2_cabinet_(72|top_73)_detail\d+$/);
  const displayOld=meshes(/^F2_cabinet_(74|top_75)_detail\d+$/);
  if(!hallOld.length||!displayOld.length)throw Error('Missing upper hall furniture');
  const displayBounds=bounds(displayOld),hallBounds=bounds(hallOld);
  shelf(74,75,-1,2,true);
  const l=displayBounds.max.x,r=l+.430,t=displayBounds.min.z,d=4.373;
  const lo=hallBounds.min.y,hi=hallBounds.max.y,k=.024,m=hallOld[0].material;
  hallOld.forEach(o=>o.removeFromParent());
  box('V28 hall shelf left',l,l+k,lo,hi,t,d,m);
  box('V28 hall shelf right',r-k,r,lo,hi,t,d,m);
  box('V28 hall shelf back',l+k,r-k,lo+k,hi-k,d-k,d,m);
  for(let j=0;j<=3;j++){const y=lo+(hi-lo-k)*j/3;box('V28 hall shelf horizontal '+j,l+k,r-k,y,y+k,t,d,m)}
  box('V23 bedroom mirror',1.9773,3.0773,.85,2.05,1.600,1.612,mirror);
  box('V23 dressing mirror',4.284,5.284,.90,2.10,4.510,4.522,mirror);
 }
 root.updateMatrixWorld(true);
}
