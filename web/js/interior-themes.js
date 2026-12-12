// V27: palette presets apply to existing surfaces only, never alter geometry.
const finish=(color,texture='plain',surface='matte',scale=1)=>({color,texture,finish:surface,scale});
const wood=c=>finish(c,'wood','original',2);
const floor=c=>finish(c,'wood','original',3);
const fabric=c=>finish(c,'fabric','original',4);
const stone=c=>finish(c,'stone','original',2);
const tile=c=>finish(c,'tile','original',3);
export const themes={
 japandi:{name:'Japandi · природный',description:'Молочные стены, светлый дуб, лён, шалфей. Спокойный минимализм.',palette:['#f3efe5','#c9aa83','#ded5c4','#82917b','#52483e'],roles:{
 wall:finish('#f3efe5','plaster','original',2),ceiling:finish('#fcfaf5'),floor:floor('#d2b58f'),cabinet:wood('#c9aa83'),accent:finish('#82917b'),counter:stone('#e1d8c8'),seat:fabric('#a5ad96'),sofa:fabric('#ded5c4'),curtain:fabric('#e7dfd1'),rug:fabric('#c8beaa'),bedding:fabric('#eee9de'),door:wood('#c9aa83'),stair:wood('#c9aa83'),decor:finish('#82917b','plain','satin')}},
 warm:{name:'Warm Modern · тёплый современный',description:'Тёплый greige, орех, травертин, кремовый текстиль и карамель.',palette:['#eae1d4','#98704d','#d5c2a9','#b47e5b','#504238'],roles:{
 wall:finish('#eae1d4','plaster','original',2),ceiling:finish('#f8f4ed'),floor:floor('#bb9772'),cabinet:wood('#98704d'),accent:finish('#b6a18b'),counter:stone('#d5c2a9'),seat:fabric('#b47e5b'),sofa:fabric('#e2d2be'),curtain:fabric('#dfd0bc'),rug:fabric('#b9a28a'),bedding:fabric('#f2e8db'),door:wood('#98704d'),stair:wood('#98704d'),decor:finish('#b47e5b','plain','satin')}},
 contrast:{name:'Modern Contrast · графит и дерево',description:'Светлая архитектура, графитовые фасады, тёмный орех и глубокий синий.',palette:['#e8e7e2','#644a38','#3f4447','#a6a6a1','#42596d'],roles:{
 wall:finish('#e8e7e2','plaster','original',2),ceiling:finish('#faf9f5'),floor:floor('#997c60'),cabinet:wood('#644a38'),accent:finish('#3f4447','plain','satin'),counter:stone('#d4d5d2'),seat:fabric('#42596d'),sofa:fabric('#a6a6a1'),curtain:fabric('#d5d6d4'),rug:fabric('#777c80'),bedding:fabric('#efeeea'),door:finish('#505453','plain','satin'),stair:wood('#644a38'),decor:finish('#42596d','plain','satin')}},
 iberian:{name:'Iberian · Испания и Португалия',description:'Известковые стены, терракота, натуральное дерево и кобальтовые акценты в духе азулежу.',palette:['#f4eee2','#b56848','#98734d','#315b8b','#d1b787'],roles:{
 wall:finish('#f4eee2','plaster','original',2),ceiling:finish('#fffaf0'),floor:tile('#b56848'),upperFloor:floor('#c7a57b'),cabinet:wood('#98734d'),accent:finish('#315b8b','plain','satin'),counter:stone('#e6d9bf'),seat:fabric('#315b8b'),sofa:fabric('#e1d0b1'),curtain:fabric('#f1e5cd'),rug:fabric('#d1b787'),bedding:fabric('#f3e9d8'),door:wood('#98734d'),stair:wood('#98734d'),decor:finish('#315b8b','plain','satin')}},
 moody:{name:'Moody Modern · тёмные стены',description:'Глубокий серо-оливковый, тёплый орех, светлый дуб и кремовый текстиль. Камень и коньячные акценты.',palette:['#414940','#886344','#c5a47b','#e2d9c8','#ad7653'],roles:{
 wall:finish('#414940','plaster','original',2),ceiling:finish('#eeeae0'),floor:floor('#c5a47b'),cabinet:wood('#886344'),accent:finish('#303b36','plain','satin'),counter:stone('#ded7c9'),seat:fabric('#ad7653'),sofa:fabric('#e2d9c8'),curtain:fabric('#d3c8b5'),rug:fabric('#b9ab95'),bedding:fabric('#eae1d3'),door:wood('#886344'),stair:wood('#886344'),decor:finish('#ad7653','plain','satin')}}
};
// Upgrade theme texture sources without changing the authored palette or saved overrides.
const textureChoices={
 japandi:{wall:'plaster-fine',floor:'floor-light',cabinet:'wood-warm',counter:'travertine-light',sofa:'fabric-woven',seat:'fabric-soft',curtain:'fabric-white',bedding:'fabric-white',door:'wood-warm',stair:'wood-warm'},
 warm:{wall:'plaster-fine',floor:'floor-classic',cabinet:'wood-walnut',counter:'travertine-cream',sofa:'fabric-soft',seat:'leather-brown',curtain:'fabric-woven',bedding:'fabric-white',door:'wood-walnut',stair:'wood-walnut'},
 contrast:{wall:'plaster-fine',floor:'floor-modern',cabinet:'wood-dark',counter:'travertine-gray',sofa:'fabric-woven',seat:'fabric-soft',curtain:'fabric-white',door:'wood-dark',stair:'wood-dark'},
 iberian:{wall:'plaster-textured',floor:'tile-74',upperFloor:'floor-light',cabinet:'wood-warm',counter:'travertine-light',sofa:'fabric-soft',seat:'fabric-woven',curtain:'fabric-white',door:'wood-warm',stair:'wood-warm'},
 moody:{wall:'plaster-fine',floor:'floor-light',cabinet:'wood-walnut',counter:'travertine-cream',sofa:'fabric-soft',seat:'leather-brown',curtain:'fabric-woven',bedding:'fabric-white',door:'wood-walnut',stair:'wood-walnut'}
};
for(const [id,roles] of Object.entries(textureChoices))for(const [role,texture] of Object.entries(roles))if(themes[id].roles[role])themes[id].roles[role].texture=texture;
export function hasTheme(id){return typeof id==='string'&&Object.hasOwn(themes,id)}
export function surfaceRole(name,material,floor){
 const n=name.toLowerCase().replace(/_/g,' '),m=(material.name||'').toLowerCase();
 // Preserve technical materials: glass, sanitary ceramic, appliance internals, lights, metalwork.
 if(!material.color||material.transparent||/glass|mirror|metal|chrome|aluminium|ceramic|emissive|appliance|laundry enamel|tv |display/.test(m)||/fixture|lamp|glow|cooktop|shower|toilet|cistern|sink|window|frame|mirror|v18 tv|v19 |handle|screen|decor leaf/.test(n))return null;
 if(/ceiling/.test(n))return 'ceiling';
 if(/wall|lintel|sill|door header/.test(n)&&!/casing/.test(n))return 'wall';
 if(/slab|floor|parquet/.test(n))return floor==='2'?'upperFloor':'floor';
 if(/v21 |v29 descent|stair|winder/.test(n))return 'stair';
 if(/door leaf|door casing/.test(n))return 'door';
 if(/curtain/.test(n))return 'curtain';
 if(/mattress|pillow/.test(n))return 'bedding';
 if(/headboard/.test(n))return 'sofa';
 if(/rug/.test(n))return 'rug';
 if(/sofa|v14 sofa/.test(n)||(/olive|fabric|linen/.test(m)&&/back (71|82|84|92)( |$)/.test(n)))return 'sofa';
 if(/olive|fabric|linen|upholster/.test(m)&&/seat|back|chair/.test(n))return 'seat';
 if(/cabinet top|countertop|tabletop/.test(n))return /stone|marble/.test(m)?'counter':'cabinet';
 if(/cabinet|v23 shelf|v23 display|v28 hall shelf|bed base|coffee table/.test(n)&&/oak|wood|greige|plan cabinet/.test(m)){
  if(/f1 cabinet 70 |b1 cabinet 50 |f2 cabinet (68|76) /.test(n+' '))return 'accent';
  return 'cabinet';
 }
 if(/decor vase|decor book/.test(n))return 'decor';
 if(/oak|wood/.test(m))return 'cabinet';
 if(/stone/.test(m))return 'counter';
 return null;
}
export function themeValue(id,o,material,floor){
 if(!hasTheme(id))return undefined;
 const r=surfaceRole(o.name,material,floor),p=themes[id].roles;
 return r?p[r]||(r==='upperFloor'?p.floor:undefined):undefined;
}
