import {detailFurniture} from './furniture-detail.js?v=32.1';
import {fixFurniture} from './furniture-fixes.js?v=25';
import {addPlanAppliances} from './plan-appliances.js?v=25';
import {correctPlanGeometry} from './plan-geometry.js?v=29';
function upgrade(THREE,RoundedBoxGeometry,root,f){
 const add=(name,x0,x1,t,b,z0,z1,mat,r=0)=>{const w=x1-x0,h=z1-z0,d=b-t;const g=r?new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2,h/2,d/2)):new THREE.BoxGeometry(w,h,d);const o=new THREE.Mesh(g,mat);o.name=name;o.position.set((x0+x1)/2,(z0+z1)/2,(t+b)/2);root.add(o);return o;};
 if(f==='1'){const old=[];root.traverse(o=>{if(o.isMesh&&/^(F1_sofa_81_|F1_sofa_83_|F1_back_82_|F1_back_84_)/.test(o.name))old.push(o)});if(old.length!==9)throw Error('Unexpected sofa count: '+old.length);const fabric=old[0].material.clone();for(const o of old)o.removeFromParent();const x=.532,y=4.063,W=3,B=y+1.7,front=B-1.07,chaise=1.077;const part=(n,l,r,t,b,z0,z1,rad=.04)=>add('V14 sofa '+n,x+l,x+r,t,b,z0,z1,fabric,rad);part('base',0,W,front,B,.055,.29);part('chaise base',0,chaise,y,front,.055,.29);part('chaise cushion',.14,chaise-.025,y+.025,B-.22,.29,.48,.055);for(let i=0;i<2;i++){let l=chaise+i*(W-chaise-.15)/2,r=chaise+(i+1)*(W-chaise-.15)/2;part('seat '+i,l+.015,r-.015,front+.03,B-.22,.29,.48,.05)}part('left arm',0,.14,front,B,.29,.64);part('right arm',W-.15,W,front,B,.29,.64);part('continuous back',0,W,B-.20,B,.27,.86,.045);for(let i=0;i<3;i++){let l=.16+i*(W-.32)/3,r=.16+(i+1)*(W-.32)/3;part('back cushion '+i,l+.012,r-.012,B-.31,B-.13,.47,.83,.055)}}
 const H=f==='−1'?3.15:2.78;const ceiling=new THREE.MeshStandardMaterial({color:0xded9ce,roughness:.86});const frame=new THREE.MeshStandardMaterial({color:0x49423b,roughness:.35});if(f!=='1'){const panels=f==='−1'?[[0,1.65,3.2,6.865],[1.65,7.39,0,6.865]]:[[-1.196,0,2.2,6.47],[0,4.27,2.3,6.47],[4.27,10.92,0,6.47]];for(const [x0,x1,t,b] of panels)add('V14 ceiling',x0,x1,t,b,H,H+.04,ceiling);root.updateMatrixWorld(true);const wins=[];root.traverse(o=>{if(o.isMesh&&new RegExp('^'+(f==='−1'?'B1':'F2')+'_window_[0-9]+$').test(o.name))wins.push(o)});for(const o of wins){const q=new THREE.Box3().setFromObject(o),x=(q.min.x+q.max.x)/2,t=q.min.z,b=q.max.z,z0=q.min.y,z1=q.max.y;for(const yy of [t,b-.04])add('V14 frame jamb',x-.028,x+.028,yy,yy+.04,z0,z1,frame);for(const zz of [z0,z1-.04])add('V14 frame rail',x-.028,x+.028,t,b,zz,zz+.04,frame)}}
 root.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material)){for(const [k,v] of [['oak',.48],['stone',.38],['linen',.85],['olive',.83],['plaster',.85],['greige',.55]])if(m.name.toLowerCase().includes(k)&&!m.roughnessMap){m.roughness=v;break}}});}

export function applyGeometry(THREE,RoundedBoxGeometry,root,floor){
 upgrade(THREE,RoundedBoxGeometry,root,floor);
 fixFurniture(THREE,root,floor);
 addPlanAppliances(THREE,root,floor);
 correctPlanGeometry(THREE,root,floor);
 root.userData.detailStats=detailFurniture(THREE,RoundedBoxGeometry,root);
 root.updateMatrixWorld(true);
}
