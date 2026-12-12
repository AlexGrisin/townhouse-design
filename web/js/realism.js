import {materialIds,materialFamily} from './material-library.js?v=32';
// V16: CC0 image-based PBR maps. Keep authored geometry; replace recognized surface materials only.
export async function createRealism(THREE,renderer,scene) {
 const base=new URL('../textures/pbr/',import.meta.url), loader=new THREE.TextureLoader();
 const kinds=materialIds, packs=new Map(), scaled=new Map(),owned=new Set();
 const loadMap=async(kind,role)=>{const t=await loader.loadAsync(new URL(kind+'/'+role+'.jpg',base).href);t.colorSpace=role==='color'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t};
 const loadPack=async kind=>{const results=await Promise.allSettled(['color','normal','roughness'].map(r=>loadMap(kind,r)));if(results.some(r=>r.status==='rejected')){results.forEach(r=>{if(r.status==='fulfilled')r.value.dispose()});return}const maps=results.map(r=>r.value);packs.set(kind,maps);maps.forEach(t=>owned.add(t))};
 const hdr=async()=>{try{const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');const t=await new RGBELoader().loadAsync(new URL('day.hdr',base).href);const p=new THREE.PMREMGenerator(renderer), target=p.fromEquirectangular(t);const previous=scene.environment;scene.environment=target.texture;previous?.dispose();t.dispose();p.dispose();return true}catch(e){console.warn('HDRI fallback',e);return false}};
 let cursor=0;const worker=async()=>{while(cursor<kinds.length){const kind=kinds[cursor++];await loadPack(kind)}};
 const results=await Promise.all([Promise.all(Array.from({length:4},worker)),hdr()]);
 function get(kind,repeat=1){const k=kind+':'+repeat;if(scaled.has(k))return scaled.get(k);const pack=packs.get(kind)||packs.get(materialFamily(kind));if(!pack)return null;const maps=pack.map(t=>{const n=t.clone();n.repeat.set(repeat,repeat);n.needsUpdate=true;return n});scaled.set(k,maps);maps.forEach(t=>owned.add(t));return maps}
 function classify(o,m){const n=(m.name||'').toLowerCase(), object=(o.name||'').toLowerCase();if(/glass|window|mirror|metal|chrome|water|light|emissive/.test(n))return null;if(/oak|wood|walnut|timber|parquet/.test(n))return /floor|parquet/.test(object+' '+n)?'floor':'wood';if(/linen|fabric|olive|upholster|velvet/.test(n))return 'fabric';if(/tile|ceramic/.test(n))return 'tile';if(/stone|marble|travertine/.test(n))return 'stone';if(/plaster/.test(n))return 'plaster';return null}
 function apply(root){root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh)return;
 o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
 if(!o.geometry?.attributes?.uv)return;
 // Project horizontal floor slabs in metre-based X/Z coordinates instead of stretching UV over the whole room.
 if(/^(B1|F1|F2)_slab_/.test(o.name)){o.geometry=o.geometry.clone();const p=o.geometry.attributes.position,uv=o.geometry.attributes.uv,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);uv.setXY(i,v.x,v.z)}uv.needsUpdate=true}
 for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial||m.transparent)continue;const kind=classify(o,m), maps=get(kind,kind==='floor'?3:kind==='fabric'?4:2);if(!maps)continue;[m.map,m.normalMap,m.roughnessMap]=maps;m.normalScale.setScalar(kind==='plaster'?.22:.55);m.roughness=1;m.needsUpdate=true}})}
 function owns(t){return owned.has(t)}
 return {apply,get,owns,loaded:packs.size,total:kinds.length,hdr:results[1]};
}
