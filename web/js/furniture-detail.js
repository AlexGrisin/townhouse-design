// V32: preserve each existing mesh name, transform, material and bounding box.
export function detailFurniture(THREE,RoundedBoxGeometry,root){
 const candidates=[];root.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!Array.isArray(o.material))candidates.push(o)});
 const stats={rounded:0,seams:0};
 function isBox(g,b){const p=g.attributes.position,eps=1e-5;const corners=new Set();for(let i=0;i<p.count;i++){const a=[p.getX(i),p.getY(i),p.getZ(i)];let key='';for(let j=0;j<3;j++){const lo=b.min.getComponent(j),hi=b.max.getComponent(j);if(Math.abs(a[j]-lo)<eps)key+='0';else if(Math.abs(a[j]-hi)<eps)key+='1';else return false}corners.add(key)}return corners.size===8}
 for(const o of candidates){
  const n=o.name.toLowerCase().replace(/_/g,' '),m=(o.material.name||'').toLowerCase();
  const soft=/sofa|mattress|pillow|headboard|seat|back/.test(n)&&!/cabinet|shelf|display|washer|dryer|bracket|tv |mirror/.test(n)&&/linen|fabric|olive|upholster|velvet|mattress|pillow|sofa|headboard/.test(n+' '+m);
  const hard=/^(b1|f1|f2) (cabinet|cabinet top|tabletop|coffee table|bed base|leg) /.test(n)||/v23 door leaf/.test(n);
  if(!soft&&!hard)continue;
  const g=o.geometry;g.computeBoundingBox();const b=g.boundingBox.clone(),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3()),small=Math.min(size.x,size.y,size.z);
  if(small<.012)continue;const boxLike=isBox(g,b),existingCushion=/^v14 sofa (chaise cushion|seat |back cushion)/.test(n);if(!boxLike&&!existingCushion)continue;
  const radius=Math.min(small*.28,soft?.045:.007);
  if(boxLike){const rounded=new RoundedBoxGeometry(size.x,size.y,size.z,soft?4:2,radius);rounded.translate(center.x,center.y,center.z);rounded.computeBoundingBox();
  if(rounded.boundingBox.min.distanceTo(b.min)>.0001||rounded.boundingBox.max.distanceTo(b.max)>.0001)throw Error('Furniture envelope changed '+o.name);
  o.geometry=rounded;o.userData.townhouseRounded=true;stats.rounded++;}
  // A sewn edge on broad horizontal cushions/mattresses; stays strictly inside the original part envelope.
  if(soft&&/mattress|pillow|seat|sofa/.test(n)&&size.x>.28&&size.z>.28&&size.y>.06){
   const inset=radius*.30, y=b.max.y-radius*.10-.002, r=Math.min(.002,radius*.12);
   const x0=b.min.x+inset,x1=b.max.x-inset,z0=b.min.z+inset,z1=b.max.z-inset;
   if(x1>x0&&z1>z0){
    const mat=o.material.clone();mat.name=o.material.name;mat.color?.multiplyScalar(.82); // Same material slot identity for themed fabric.
    const seamGroup=new THREE.Group();seamGroup.name=o.name+' seam group';o.add(seamGroup);
    const segs=[[[x0,y,z0],[x1,y,z0]],[[x1,y,z0],[x1,y,z1]],[[x1,y,z1],[x0,y,z1]],[[x0,y,z1],[x0,y,z0]]];
    for(let i=0;i<segs.length;i++){const [a,c]=segs[i].map(v=>new THREE.Vector3(...v)),d=c.clone().sub(a);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),mat);mesh.name=o.name+' seam '+i;mesh.userData.townhouseSeamSegment=true;mesh.position.copy(a).add(c).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());seamGroup.add(mesh)}
    stats.seams++;
   }
  }
 }
 root.updateMatrixWorld(true);
 return stats;
}

// GLTFExporter preserves node extras, but a scene's userData is not reliably
// restored on GLTFLoader's wrapper group. Count actual tagged mesh nodes instead.
export function collectDetailStats(root){
 let rounded=0,segments=0;
 root.traverse(o=>{
  if(!o.isMesh)return;
  if(o.userData.townhouseRounded===true&&o.geometry?.attributes?.position?.count>24)rounded++;
  if(o.userData.townhouseSeamSegment===true&&o.geometry?.attributes?.position?.count>0)segments++;
 });
 if(segments%4!==0)throw Error('Incomplete upholstery seam: '+segments+' segments');
 return {rounded,seams:segments/4};
}
