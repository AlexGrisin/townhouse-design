// V16: CC0 image-based PBR maps. Keep authored geometry and existing textured materials.
export async function createRealism(THREE,renderer,scene) {
 const base=new URL('../textures/pbr/',import.meta.url), loader=new THREE.TextureLoader();
 const kinds=['wood','floor','fabric','tile','stone','plaster'], packs=new Map(), scaled=new Map();
 const loadMap=async(kind,role)=>{const t=await loader.loadAsync(new URL(kind+'/'+role+'.jpg',base).href);t.colorSpace=role==='color'?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t};
 const loadPack=async kind=>{const results=await Promise.allSettled(['color','normal','roughness'].map(r=>loadMap(kind,r)));if(results.some(r=>r.status==='rejected')){results.forEach(r=>{if(r.status==='fulfilled')r.value.dispose()});return}packs.set(kind,results.map(r=>r.value))};
 const hdr=async()=>{try{const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');const t=await new RGBELoader().loadAsync(new URL('day.hdr',base).href);const p=new THREE.PMREMGenerator(renderer), target=p.fromEquirectangular(t);const previous=scene.environment;scene.environment=target.texture;previous?.dispose();t.dispose();p.dispose();return true}catch(e){console.warn('HDRI fallback',e);return false}};
 const results=await Promise.all([Promise.all(kinds.map(loadPack)),hdr()]);
 function get(kind,repeat=1){const k=kind+':'+repeat;if(scaled.has(k))return scaled.get(k);const pack=packs.get(kind);if(!pack)return null;const maps=pack.map(t=>{const n=t.clone();n.repeat.set(repeat,repeat);n.needsUpdate=true;return n});scaled.set(k,maps);return maps}
 function classify(o,m){const n=(m.name||'').toLowerCase(), object=(o.name||'').toLowerCase();if(/glass|window|mirror|metal|chrome|water|light|emissive/.test(n))return null;if(/oak|wood|walnut|timber|parquet/.test(n))return /floor|parquet/.test(object+' '+n)?'floor':'wood';if(/linen|fabric|olive|upholster|velvet/.test(n))return 'fabric';if(/tile|ceramic/.test(n))return 'tile';if(/stone|marble|travertine/.test(n))return 'stone';if(/plaster/.test(n))return 'plaster';return null}
 function apply(root){root.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.uv)return;for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial||m.transparent||m.map||m.normalMap)continue;const kind=classify(o,m), maps=get(kind,kind==='floor'?3:kind==='fabric'?4:2);if(!maps)continue;[m.map,m.normalMap,m.roughnessMap]=maps;m.normalScale.setScalar(kind==='plaster'?.22:.55);m.roughness=1;m.needsUpdate=true}})}
 function owns(t){return [...scaled.values()].some(a=>a.includes(t))||[...packs.values()].some(a=>a.includes(t))}
 return {apply,get,owns,loaded:packs.size,hdr:results[1]};
}
