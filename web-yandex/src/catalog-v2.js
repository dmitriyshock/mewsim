export const NEEDS = ['food','water','health','mood','beauty','sleep','toilet'];
export const COLORS = ['ginger','cream','slate','ink','pink','mint'];
export const ROOMS = ['living','bedroom','kitchen','bath','garden'];
export const GAMES = ['match','flight','memory'];
export const MILESTONES = [4,8,12,16,20];
export const CATEGORIES = ['food','drink','treat','medicine','care','toy','furniture','renovation','yard'];
export const PRIZES = {
 match:['scratch','belt','owl','catnip','piratebed'],
 flight:['bow','candles','boombox','helicopter','ufo'],
 memory:['cookie','doll','mirror','birdhouse','sparklers']
};
export const ROOM_ITEMS = {
 living:[['photo','🖼'],['tablet','▤'],['sofa','▰'],['scratch','≋']],
 bedroom:[['bed','☾'],['wardrobe','▥'],['toybox','◈'],['mirror','◇']],
 kitchen:[['fridge','▥'],['food','◒'],['water','◉'],['awards','✦']],
 bath:[['bath','♨'],['litter','▧'],['wc','◉'],['cabinet','▣']],
 garden:[['mail','✉'],['pond','≈'],['berries','❋'],['cage','▥']]
};
const arr=[];
function add(category,currency,defs){
 for(const [id,ru,en,icon,price,fx=[],requirements={}] of defs)
   arr.push({id,ru,en,icon,category,currency,price,fx,...requirements});
}
add('food','coins',[
 ['kibble','Сухой корм','Kibble','◒',6,['food',21]],['oats','Каша','Oatmeal','◒',8,['food',22]],
 ['egg','Яичница','Egg','◒',10,['food',27]],['steak','Стейк','Steak','◒',25,['food',55]],
 ['cheese','Сыр','Cheese','◒',17,['food',30]],['chicken','Курица','Chicken','◒',21,['food',47]],
 ['fish','Рыба','Fish','◒',18,['food',42]],['sandwich','Бутерброд','Sandwich','◒',9,['food',24]],
 ['sausage','Сосиски','Sausages','◒',11,['food',28]],['canned','Консервы','Canned food','◒',10,['food',33]]
]);
add('drink','coins',[
 ['water','Вода','Water','◉',0,['water',40]],['tea','Зелёный чай','Green tea','◉',7,['water',32]],
 ['milk','Молоко','Milk','◉',9,['water',35,'food',6]],['punch','Фруктовый пунш','Fruit punch','◉',13,['water',35,'mood',4]],
 ['cocoa','Какао','Cocoa','◉',10,['water',27,'mood',5]],['soup','Бульон','Soup','◉',11,['water',25,'food',15],{prize:true}],
 ['compote','Вишнёвый компот','Cherry compote','◉',10,['water',36]],['smoothie','Смузи','Smoothie','◉',11,['water',32,'health',6]],
 ['soda','Газировка','Soda','◉',8,['water',24,'health',-6]],['coffee','Кофе','Coffee','◉',10,['water',20,'sleep',10,'health',-3]]
]);
add('treat','coins',[
 ['ice','Мороженое','Ice cream','❋',11,['mood',15,'food',5]],['candy','Леденец','Lollipop','❋',6,['mood',8]],
 ['chocolate','Шоколад','Chocolate','❋',8,['mood',10,'health',-7]],['donut','Пончик','Doughnut','❋',10,['mood',12,'food',7]],
 ['popsicle','Эскимо','Popsicle','❋',11,['mood',13]],['cupcake','Капкейк','Cupcake','❋',12,['mood',15]],
 ['cane','Карамельная трость','Candy cane','❋',9,['mood',11]],['jawbreaker','Драже','Jawbreaker','❋',9,['mood',11]],
 ['cake','Вишнёвое пирожное','Cherry cake','❋',18,['mood',22,'food',8]],['eclair','Эклер','Éclair','❋',15,['mood',17]],
 ['cookie','Печенье','Cookie','❋',8,['food',8,'mood',11],{prize:true}]
]);
add('medicine','coins',[
 ['catnip','Кошачья мята','Catnip','✚',10,['mood',35],{prize:true}],
 ['vitamins','Витамины','Vitamins','✚',15,['health',22]],['tablets','Таблетки','Tablets','✚',25,['health',49]],
 ['pills','Капсулы','Capsules','✚',29,['health',55]],['panacea','Неотложная помощь','Emergency kit','✚',48,['health',80]],
]);
add('care','coins',[
 ['shampoo','Шампунь','Shampoo','≈',10,['beauty',38],{charges:30}],['brush','Расчёска','Brush','≋',24,['beauty',14],{durable:true}],
 ['spray','Спрей от блох','Flea spray','✳',16,['beauty',19,'health',7],{charges:10}],['scratch','Когтеточка','Scratching post','≋',32,[],{durable:true,prize:true}],
 ['litterfill','Наполнитель','Litter','▧',8,[],{charges:10}],['paper','Туалетная бумага','Toilet paper','▧',9,[],{prize:true}],
 ['colorlitter','Цветной лоток','Color litter box','▧',27,[],{prize:true,durable:true}],['belt','Карате-пояс','Karate belt','✦',28,[],{prize:true,durable:true}],
 ['catLitter','Улучшенный наполнитель','Premium litter','▧',13,[],{charges:10}]
]);
add('toy','coins',[
 ['mouse','Мышка','Toy mouse','◇',12,['mood',18],{durable:true}],['bear','Мишка','Teddy','◇',14,['mood',18],{durable:true}],
 ['pinkball','Розовый мяч','Pink ball','◇',13,['mood',17],{durable:true}],['ball','Мяч','Ball','◇',15,['mood',20],{durable:true}],
 ['specialball','Прыгающий мяч','Bouncy ball','◇',19,['mood',22],{durable:true}],['wool','Клубок','Yarn ball','◇',17,['mood',23],{prize:true,durable:true}],
 ['pig','Поросёнок','Piglet','◇',16,['mood',18],{durable:true}],['bunny','Кролик','Bunny','◇',17,['mood',20],{durable:true}],
 ['helicopter','Вертолётик','Helicopter','✦',35,['mood',28],{prize:true,durable:true}],['ufo','НЛО','UFO','✦',55,['mood',34],{prize:true,durable:true}],
 ['tank','Танк','Toy tank','◇',21,['mood',24],{durable:true}],['jeep','Джип','Toy jeep','◇',19,['mood',21],{durable:true}],
 ['ladybug','Божья коровка','Ladybug','◇',16,['mood',19],{durable:true}],['bow','Бантик на нитке','Ribbon toy','✦',16,['mood',23],{prize:true,durable:true}],
 ['doll','Кукла','Doll','◇',24,['mood',23],{prize:true,durable:true}],['sparklers','Бенгальский огонь','Sparklers','✧',23,['mood',29],{prize:true,durable:true}],
 ['penguin','Пингвин','Penguin','◇',25,['mood',25],{durable:true}],['owl','Сова','Owl','◇',25,['mood',25],{durable:true,prize:true}],['hamster','Хомяк','Hamster','◇',35,['mood',28],{durable:true}],['milktoy','Бутылочка молока','Milk bottle toy','◇',19,['mood',21],{durable:true}]
]);
add('furniture','coins',[
 ['lamp','Настольная лампа','Table lamp','✧',28,['mood',5],{room:'bedroom'}],['flower','Горшок с цветком','Potted flower','❋',25,[],{room:'living'}],
 ['books','Книги','Books','▤',31,[],{room:'living'}],['statue','Статуэтка кота','Cat statue','◇',42,[],{room:'living'}],
 ['clock','Будильник','Alarm clock','◴',23,[],{room:'bedroom'}],['candles','Свеча','Candle','✧',21,[],{room:'living',prize:true}],
 ['glasses','Очки','Sunglasses','◇',32,[],{room:'bedroom'}],['vase','Ваза','Vase','◇',30,[],{room:'living'}],
 ['boombox','Магнитофон','Boombox','♫',42,['mood',12],{room:'living',prize:true}],['wallclock','Настенные часы','Wall clock','◴',33,[],{room:'kitchen'}],
 ['mirror','Зеркало','Mirror','◇',30,['beauty',9],{room:'bedroom',prize:true}],['bed1','Лежанка','Simple bed','☾',26,['sleep',8],{room:'bedroom',slot:'bed'}],
 ['bed2','Мягкая кроватка','Soft bed','☾',38,['sleep',13],{room:'bedroom',slot:'bed'}],['bed3','Розовая кроватка','Pink bed','☾',48,['sleep',17],{room:'bedroom',slot:'bed'}],
 ['bed4','Золотая кроватка','Gold bed','☾',65,['sleep',21],{room:'bedroom',slot:'bed'}],
 ['bed5','Кровать-сердце','Heart bed','☾',54,['sleep',20],{room:'bedroom',slot:'bed'}],
 ['piratebed','Пиратская кровать','Pirate bed','☾',72,['sleep',25],{room:'bedroom',slot:'bed',prize:true}],
 ['pendulum','Часы с маятником','Pendulum clock','◴',39,[],{room:'living'}],['fishbowl','Аквариум','Fishbowl','◉',45,[],{room:'living'}],['tv','Телевизор','Television','▣',31,[],{room:'living'}],['cage','Попугай и клетка','Parrot and cage','◈',55,['mood',9],{room:'garden',slot:'bird'}]
]);
const walls=[['rose','Персик','Peach'],['sage','Шалфей','Sage'],['indigo','Черника','Indigo']];
const floors=[['honey','Мёд','Honey'],['ash','Ясень','Ash'],['slate','Сланец','Slate']];
for(const room of ROOMS.slice(0,4)) for(const [slot,options] of [['wall',walls],['floor',floors]]) for(const [id,ru,en] of options){
 add('renovation','coins',[[room+'_'+slot+'_'+id,(slot==='wall'?'Стены: ':'Пол: ')+ru,(slot==='wall'?'Walls: ':'Floor: ')+en,slot==='wall'?'▥':'▧',24,[],{room,slot,paint:id}]]);
}
for(const [id,ru,en] of [['sun','Солнечные шторы','Sunny curtains'],['stars','Звёздные шторы','Star curtains'],['silk','Шёлковые шторы','Silk curtains']])
 add('renovation','coins',[[id+'Curtain',ru,en,'▥',28,[],{room:'living',slot:'curtain',paint:id}]]);
add('yard','coins',[
 ['ship','Кораблик','Model ship','◇',32,[],{room:'garden'}],['gnome','Гном','Garden gnome','◇',28,[],{room:'garden'}],
 ['flamingo','Фламинго','Flamingo','❋',33,[],{room:'garden'}],['parasol','Зонт','Parasol','☂',37,[],{room:'garden'}],
 ['windmill','Мельница','Windmill','✧',42,[],{room:'garden'}],['birdhouse','Скворечник','Birdhouse','◇',39,[],{room:'garden',prize:true}],
 ['fishpost','Когтеточка-рыба','Fish scratching post','≋',33,[],{room:'garden'}],['mushrooms','Грибы','Mushrooms','❋',25,[],{room:'garden'}],
 ['herbs','Травы','Herbs','❋',18,[],{room:'garden'}],['berrybush','Ягодный куст','Berry bush','❋',25,[],{room:'garden'}],
 ['bench','Садовая скамья','Garden bench','▰',31,[],{room:'garden'}],['fountain','Фонтан','Fountain','≈',54,[],{room:'garden'}],
 ['owlgarden','Садовая сова','Garden owl','◇',37,[],{room:'garden'}],['gardenlamp','Садовый фонарь','Garden light','✧',34,[],{room:'garden'}]
]);
add('toy','gems',[
 ['goldball','Золотой мяч','Golden ball','✧',3,['mood',39],{durable:true}],
 ['starship','Космолёт','Starship','✧',5,['mood',45],{durable:true}]
]);
export const CATALOG = Object.freeze(arr);
export const ITEMS = Object.freeze(Object.fromEntries(arr.map(item=>[item.id,item])));
export const itemName=(id,lang='ru')=>ITEMS[id]?.[lang]??id;
