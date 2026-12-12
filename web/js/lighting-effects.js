// Three.js r169. Keep the direct renderer as a low-cost and safe fallback.
export function createLightingEffects(THREE,renderer,scene,camera,report){
 let composer=null,passes=[],mode='direct',wanted='performance',generation=0,width=1,height=1,pending=null,failed=false;
 function release(){for(const p of passes)p.dispose?.();composer?.dispose();passes=[];composer=null;mode='direct'}
 function resize(w,h){width=Math.max(1,w);height=Math.max(1,h);if(composer){composer.setPixelRatio(Math.min(renderer.getPixelRatio(),wanted==='balanced'?1:1.5));composer.setSize(width,height)}}
 async function configure(q){wanted=q;const token=++generation;release();report('Без AO');if(q==='performance'||failed||!renderer.extensions.has('EXT_color_buffer_float'))return;
  try{
   const [{EffectComposer},{RenderPass},{OutputPass},module]=await Promise.all([import('three/addons/postprocessing/EffectComposer.js'),import('three/addons/postprocessing/RenderPass.js'),import('three/addons/postprocessing/OutputPass.js'),q==='ultra'?import('three/addons/postprocessing/GTAOPass.js'):import('three/addons/postprocessing/SSAOPass.js')]);
   if(token!==generation)return;
   composer=new EffectComposer(renderer);const base=new RenderPass(scene,camera);passes.push(base);composer.addPass(base);
   const ao=q==='ultra'?new module.GTAOPass(scene,camera,1,1):new module.SSAOPass(scene,camera,1,1,16);
   if(q==='ultra'){ao.updateGtaoMaterial({radius:.22,thickness:.45,distanceExponent:1.5,samples:16});ao.blendIntensity=.75}
   else{ao.kernelRadius=5;ao.minDistance=.002;ao.maxDistance=.09}
   passes.push(ao);composer.addPass(ao);const out=new OutputPass();passes.push(out);composer.addPass(out);resize(width,height);mode=q==='ultra'?'GTAO':'SSAO';report(mode);
  }catch(e){if(token===generation){release();failed=true;report('Без AO (fallback)');console.warn('Postprocessing fallback',e)}}
 }
 return {setQuality(q){pending=configure(q);return pending},resize,render(){if(composer){try{composer.render();return}catch(e){release();failed=true;report('Без AO (fallback)');console.warn('Render fallback',e);renderer.setRenderTarget(null)}}renderer.render(scene,camera)},get mode(){return mode}};
}
