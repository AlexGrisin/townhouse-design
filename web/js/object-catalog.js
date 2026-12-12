// Logical object catalog. The original mesh names remain stable storage keys.
const sets={
 '−1':[['Кухня','Кухонные шкафы','cabinet:75,77,79,81,85;cabinet_top:76,78,80,82,86'],['Кухня','Холодильник','@V19 basement refrigerator'],['Постирочная','Стиральная и сушильная машины','@V19 laundry'],['Столовая','Стол / остров','tabletop:52;leg:53,54,55,56'],['Гостиная','Диван','sofa:70;back:71'],['Гостиная','ТВ-тумба','cabinet:50;cabinet_top:51'],['Гостиная','Стеллаж','@V23 shelf 87'],['Санузел','Тумба с раковиной','cabinet:41;cabinet_top:42;sink:43']],
 '1':[['Кухня','Кухонный остров','cabinet:70;cabinet_top:71'],['Кухня','Кухонные шкафы','cabinet:52,54,58,60,67;cabinet_top:53,55,57,59,61,68'],['Кухня','Холодильник','@V19 kitchen refrigerator'],['Кухня','Духовка и СВЧ','@V19 oven microwave column'],['Кухня','Посудомоечная машина','@V19 dishwasher'],['Кухня','Морозильная камера','@V19 undercounter freezer'],['Кухня','Варочная панель','cooktop:66'],['Кухня','Мойка','sink:69'],['Гостиная','Диван','@V14 sofa'],['Гостиная','ТВ-тумба','cabinet:43;cabinet_top:44'],['Гостиная','Стеллаж','@V23 shelf 99'],['Столовая','Обеденный стол','tabletop:86;leg:87,88,89,90'],['Прихожая','Витрина','@V23 display 101'],['Прихожая','Зеркало','@V23 hall mirror'],['Прихожая','Скамья','entry_bench:105'],['Санузел','Тумба с раковиной','cabinet:49;cabinet_top:50;sink:51']],
 '2':[['Главная спальня','Двуспальная кровать','bed_base:63;mattress:64;headboard:65;pillow:66,67'],['Малая спальня','Односпальная кровать','bed_base:102;mattress:103;headboard:104;pillow:105,106'],['Главная спальня','Письменный стол','tabletop:54;leg:55,56,57,58'],['Кабинет','Письменный стол','tabletop:84;leg:85,86,87,88'],['Малая спальня','Письменный стол','tabletop:95;leg:96,97,98,99'],['Кабинет','Диван','sofa:91;back:92'],['Кабинет','Стеллаж','@V23 shelf 82'],['Коридор','Витрина','@V23 display 74'],['Коридор','Стеллаж','@V28 hall shelf'],['Главная спальня','Зеркало','@V23 bedroom mirror'],['Гардеробная','Зеркало','@V23 dressing mirror'],['Санузел','Тумба с раковиной','cabinet:49;cabinet_top:50;sink:51']]
};
const chairs={'−1':[[57,58],[59,60],[61,62],[63,64],[65,66],[67,68]],'1':[[72,73],[74,75],[76,77],[91,92],[93,94],[95,96],[97,98]],'2':[[59,60],[89,90],[100,101]]};
const names={cabinet:'Шкаф',cabinet_top:'Столешница',seat:'Сиденье',back:'Спинка',coffee_table:'Журнальный стол',rug:'Ковёр',curtain:'Шторы',toilet:'Унитаз',cistern:'Инсталляция',shower:'Душ',shower_screen:'Душевая перегородка',sink:'Раковина',glass_partition:'Стеклянная перегородка',window:'Окно',wall:'Стена',lintel:'Перемычка',sill:'Подоконник',slab:'Пол',door_header:'Дверной проём',stair:'Ступень',winder:'Ступень',fixture:'Светильник',decor:'Декор',leg:'Ножка'};
const normal=n=>n.replace(/_/g,' ').toLowerCase();
export function describe(name,floor,center){
 const n=normal(name), m=name.match(/^(?:B1|F1|F2)_(.+?)_(\d+)(?:_|$)/),type=m?.[1],id=Number(m?.[2]);
 for(const [room,label,rule] of sets[floor]||[]){
  if(rule.startsWith('@')?n.startsWith(normal(rule.slice(1))):rule.split(';').some(s=>{const [t,ids]=s.split(':');return type===t&&ids.split(',').map(Number).includes(id)}))return {room,label,key:room+'/'+label};
 }
 const idx=(chairs[floor]||[]).findIndex(([s,b])=>type==='seat'&&id===s||type==='back'&&id===b);
 if(idx>=0){const room=floor==='−1'?'Столовая':floor==='1'?(idx<3?'Кухня':'Столовая'):['Главная спальня','Кабинет','Малая спальня'][idx];return {room,label:'Стул '+(idx+1),key:'chair/'+idx}}
 let room='Общие элементы',label=names[type]||'Деталь модели',key=m?type+'/'+id:name;
 if(/tv /.test(n)){room=floor==='2'?(n.includes('left')?'Главная спальня':'Малая спальня'):'Гостиная';label='Телевизор';key=room+'/tv'}
 else if(/door leaf/.test(n)){label='Дверь';key=name}
 else if(/stair|winder|v21 |v29 descent/.test(n)){label='Лестница';key='stairs'}
 else if(/ceiling/.test(n)){label='Потолок';key='ceiling'}
 else if(/fixture|light/.test(n)){label='Освещение';key='lights'}
 else if(/frame|window/.test(n)){label='Окна и рамы';key='windows'}
 else if(/curtain/.test(n)){label='Шторы';key='curtains'}
 else if(['toilet','cistern','shower','shower_screen','sink'].includes(type)){room='Санузел';key=type}
 else if(['cabinet','cabinet_top','coffee_table','rug'].includes(type)){room=floor==='1'?(center.x>7&&center.z<4.7?'Кухня':center.z>5.6&&center.x>6?'Прихожая':'Гостиная'):floor==='−1'?(center.z>5.8&&center.x<4.5?'Кухня':center.z<2?'Вспомогательные помещения':'Гостиная'):(center.x<3.3?'Главная спальня':center.x>7?(center.z<2.3?'Кабинет':'Малая спальня'):'Гардеробная');if(type==='cabinet_top'){label='Шкаф';key='cabinet/'+(id-1)}}
 if(m&& !['stairs','lights','windows','curtains','ceiling'].includes(key)&&!key.includes('/tv'))label+=' '+(type==='cabinet_top'?id-1:id);
 return {room,label,key:room+'/'+key};
}
export function partLabel(name,index){const n=normal(name);for(const [re,label] of [[/countertop|cabinet top|tabletop/,'Столешница'],[/handle/,'Ручка'],[/glass|screen/,'Стекло / экран'],[/door|front/,'Фасад'],[/cushion|pillow/,'Подушка'],[/mattress/,'Матрас'],[/headboard/,'Изголовье'],[/back/,'Спинка'],[/seat/,'Сиденье'],[/leg/,'Ножка'],[/body|carcass|base/,'Корпус'],[/horizontal|divider/,'Полка / перегородка']])if(re.test(n))return label+' · '+(index+1);return 'Деталь '+(index+1)}
