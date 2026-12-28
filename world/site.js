// Всё, что видят поисковики и соцсети: описания страниц, карта сайта, страницы «Об игре» и «Как играть», картинки.
// Русская версия живёт на ru.journeyofworlds.com, английская — на journeyofworlds.com; каждая страница знает свою пару.
const fs = require('fs'), path = require('path');
const EN = 'https://journeyofworlds.com', RU = 'https://ru.journeyofworlds.com', HOME = { ru: RU, en: EN };
const GIT = 'https://github.com/bettabender/journey-of-worlds', SIB = 'https://sibrel.net/@jow';
const KEY = '7c1f0b8e52d94a6fb3a9e4d1c86f2075'; // открытый ключ IndexNow: подтверждает поисковикам, что адреса прислал владелец сайта
const YA = '98627eeb3456e145'; // подтверждение прав в Яндекс Вебмастере
const PUB = path.join(__dirname, 'public'), DAY = new Date(Math.max(...['site.js', 'pages.js', 'public/index.html'].map(f => fs.statSync(path.join(__dirname, f)).mtimeMs))).toISOString().slice(0, 10);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const GH = '<svg viewBox="0 0 16 16" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

const T = {
  ru: {
    title: 'Journey of Worlds — браузерная 3D-песочница онлайн с друзьями',
    desc: 'Бесплатная онлайн-игра прямо в браузере: большой общий мир, стройка из блоков, машины, корабли и самолёты, 15 земель, боссы и сюжет. Без скачивания, на ПК и телефоне.',
    play: 'Играть', about: 'Об игре', guide: 'Как играть', updates: 'Обновления', more: 'Узнай больше об игре', asks: 'Частые вопросы', site: 'Разделы сайта', other: 'English', code: 'Исходный код на GitHub', chat: 'Сообщество в Sibrel',
  },
  en: {
    title: 'Journey of Worlds — free 3D browser sandbox to play with friends',
    desc: 'A free multiplayer sandbox that runs in your browser: one big shared world, block building, cars, ships and planes, 15 lands, bosses and a story. No download, on PC and phone.',
    play: 'Play', about: 'About', guide: 'How to play', updates: 'Updates', more: 'More about the game', asks: 'Questions people ask', site: 'Site sections', other: 'Русский', code: 'Source code on GitHub', chat: 'Community on Sibrel',
  },
};
const LANDS = {
  ru: [['Луга', 'Осенний лес', 'Снежные горы', 'Пустыня', 'Конфетный край'], ['Джунгли', 'Вулканы', 'Грибной лес', 'Ледяной край', 'Сакуровая роща', 'Кристальная долина', 'Болото', 'Красный каньон', 'Саванна', 'Лавандовые поля']],
  en: [['Meadows', 'Autumn forest', 'Snowy mountains', 'Desert', 'Candy land'], ['Jungle', 'Volcanoes', 'Mushroom forest', 'Ice land', 'Sakura grove', 'Crystal valley', 'Swamp', 'Red canyon', 'Savanna', 'Lavender fields']],
};
const FAQ = {
  ru: [
    ['Игра бесплатная?', 'Да. Открываешь сайт, придумываешь логин и пароль и играешь.'],
    ['Нужно что-нибудь скачивать?', 'Нет. Игра идёт прямо в браузере с поддержкой WebGL: Chrome, Edge, Firefox, Safari и других.'],
    ['Можно играть с телефона?', 'Да, есть кнопки для сенсорного экрана. Если телефон слабый, в настройках можно снизить качество и чёткость картинки. Геймпады тоже поддерживаются.'],
    ['Как играть вместе с друзьями?', 'Все заходят в один общий мир. Скажи друзьям адрес сайта, и вы встретитесь в городе. Строить, проходить испытания и ездить на одной машине можно вместе.'],
    ['Можно пройти игру одному?', 'Да. Сюжет «Сердце миров» проходится и в одиночку, и компанией.'],
    ['Нужна почта для регистрации?', 'Нет, хватит логина и пароля. Но пароль запомни: без почты его нельзя восстановить.'],
    ['Код игры открыт?', 'Да, он лежит на GitHub под лицензией AGPL-3.0.'],
  ],
  en: [
    ['Is the game free?', 'Yes. Open the site, pick a login and a password, and play.'],
    ['Do I need to download anything?', 'No. It runs in any browser with WebGL: Chrome, Edge, Firefox, Safari and others.'],
    ['Can I play on a phone?', 'Yes, there are touch controls. On a slower phone you can lower the quality and sharpness in the settings. Gamepads work too.'],
    ['How do I play with friends?', 'Everyone joins the same shared world. Send your friends the address and meet in town. You can build, take on trials and ride in one car together.'],
    ['Can I finish it alone?', 'Yes. The story, “Heart of Worlds”, can be completed solo or as a group.'],
    ['Do I need an email to sign up?', 'No, just a login and a password. Remember the password: without an email it cannot be recovered.'],
    ['Is the code open?', 'Yes, it is on GitHub under the AGPL-3.0 licence.'],
  ],
};
const lands = l => LANDS[l].map(g => `<ul class="lands">${g.map(n => `<li>${n}</li>`).join('')}</ul>`);
const faq = l => FAQ[l].map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('');
const pic = (n, alt) => `<img src="/img/play-${n}.webp?2" alt="${esc(alt)}" width="1280" height="720" loading="lazy">`;
// галерея: листается пальцем и без скрипта (scroll-snap), скрипт добавляет стрелки, счётчик и просмотр на весь экран
const SHOTS = [['land-mushroom', 'Грибной лес', 'Mushroom Forest'], ['play-cars', 'Машины', 'Cars'], ['land-sakura', 'Сакуровая роща', 'Sakura Grove'], ['play-kraken', 'Кракен', 'The kraken'], ['land-jungle', 'Джунгли', 'Jungle'], ['play-town', 'Вечер в деревне', 'Evening in the village'], ['land-autumn', 'Осенний лес', 'Autumn Forest'], ['play-plane', 'Полёт на биплане', 'Flying a biplane'], ['land-crystal', 'Кристальная долина', 'Crystal Valley'], ['play-heroes', 'Герои', 'Heroes'], ['land-candy', 'Конфетный край', 'Candy Land']];
const shots = l => { const t = l === 'ru' ? ['Скриншоты', 'Предыдущий скриншот', 'Следующий скриншот', 'Закрыть'] : ['Screenshots', 'Previous screenshot', 'Next screenshot', 'Close'];
  const item = ([f, ru, en], i) => { const n = l === 'ru' ? ru : en, land = f.startsWith('land'), src = `/img/${f}.webp?2`; return `<li><figure><a href="${src}"><img src="${land ? `/img/${f}-s.webp?2` : src}" alt="${n}" width="${land ? 960 : 1280}" height="${land ? 540 : 720}"${i ? ' loading="lazy"' : ''}></a><figcaption>${n}</figcaption></figure></li>`; };
  const nav = `<button type="button" class="nav prev" aria-label="${t[1]}">${ARR('M15 5l-7 7 7 7')}</button><button type="button" class="nav next" aria-label="${t[2]}">${ARR('M9 5l7 7-7 7')}</button><span class="num" aria-live="polite"></span>`;
  return `<section class="shots"><h2>${t[0]}</h2><div class="car"><ul class="strip" tabindex="0" aria-label="${t[0]}">${SHOTS.map(item).join('')}</ul>${nav}</div><dialog aria-label="${t[0]}"><div class="car"><ul class="strip" tabindex="0" aria-label="${t[0]}"></ul>${nav}<button type="button" class="nav x" aria-label="${t[3]}">${ARR('M6 6l12 12M18 6L6 18')}</button></div></dialog></section>`; };
const ARR = d => `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// трейлер: до нажатия «Смотреть» грузится только картинка
const FILM = '/video/trailer.mp4?2';
const film = l => { const t = l === 'ru' ? ['Трейлер', 'Смотреть', 'две минуты со звуком', 'Музыка: Хаски — «Ветром Снегом Зноем»'] : ['Trailer', 'Watch', 'two minutes, with sound', 'Music: Хаски (Husky) — “Ветром Снегом Зноем”'];
  return `<section class="film" id="video"><h2>${t[0]}</h2><a href="${FILM}"><img src="/img/trailer.webp?1" alt="" width="1280" height="720"><span class="play">${t[1]}</span><small>${t[2]}</small></a><p class="track">${t[3]}</p></section>`; };
const FILMJS = `(()=>{const s=document.querySelector('.film'),a=s&&s.querySelector('a');if(!a)return;a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();const v=document.createElement('video');v.controls=true;v.playsInline=true;v.width=1280;v.height=720;v.poster=a.querySelector('img').src;v.src=a.href;a.replaceWith(v);v.focus();v.play().catch(()=>{})})})();`;
const SHOTJS = `(()=>{const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,root=document.querySelector('.shots');if(!root)return;
const car=el=>{const s=el.querySelector('.strip'),num=el.querySelector('.num'),N=()=>s.children.length,at=()=>Math.round(s.scrollLeft/(s.clientWidth||1));let want=-1,tm=0;
const show=()=>{num.textContent=(at()+1)+' / '+N()};
const go=(i,now)=>{i=(i+N())%N();want=i;clearTimeout(tm);tm=setTimeout(()=>{want=-1},700);for(const k of [i,i+1])s.children[k%N()].querySelector('img').loading='eager';s.scrollTo({left:i*s.clientWidth,behavior:now||calm?'auto':'smooth'})};
const step=d=>go((want<0?at():want)+d);el.querySelector('.prev').onclick=()=>step(-1);el.querySelector('.next').onclick=()=>step(1);
s.addEventListener('scroll',show,{passive:true});el.addEventListener('keydown',e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();step(d)}});return{s,at,go,show}};
root.classList.add('js');const d=root.querySelector('dialog'),A=car(root.querySelector('.car')),B=car(d.querySelector('.car'));A.show();
A.s.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||!d.showModal||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();
if(!B.s.children.length)for(const li of A.s.children){const c=li.cloneNode(true),b=c.querySelector('a'),m=c.querySelector('img');m.src=b.getAttribute('href');m.loading='lazy';b.replaceWith(m);B.s.append(c)}
d.showModal();document.documentElement.style.overflow='hidden';B.go([...A.s.children].indexOf(a.closest('li')),1);B.show();B.s.focus()});
d.querySelector('.x').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target.matches('dialog,figure,li'))d.close()});
d.addEventListener('close',()=>{document.documentElement.style.overflow='';A.go(B.last,1);A.s.focus({preventScroll:true})});B.s.addEventListener('scroll',()=>{if(d.open)B.last=B.at()},{passive:true});B.last=0;
let i=0;addEventListener('resize',()=>{clearTimeout(i);i=setTimeout(()=>{A.show();if(d.open)B.go(B.last,1)},120)})})()`;
const keys = L => `<dl class="keys">${L.map(([k, v]) => `<div><dt>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join(' ')}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

const PAGES = {
  about: {
    ru: {
      title: 'Journey of Worlds: онлайн-песочница в браузере, где строят, ездят и исследуют', img: 'sakura', h1: 'Большой мир, который открывается в браузере',
      desc: 'Что такое Journey of Worlds: бесплатная многопользовательская 3D-игра в браузере. Стройка из блоков, 15 земель, машины, корабли, самолёты, питомцы, боссы и мини-игры.',
      lead: 'Journey of Worlds — бесплатная многопользовательская игра-песочница. Все игроки живут в одном мире: строят, ездят, торгуют, спасаются от ночных зомби и ищут осколки Сердца миров.',
      body: () => `
<section class="two"><div><h2>Строй что угодно</h2><p>Стены, окна, двери, лестницы, мебель, свет и электричество. Из блоков собирают дома, башни и механизмы. Постройки без опоры падают, так что архитектору придётся подумать.</p><p>Участок можно закрыть от чужих и пустить туда только друзей.</p></div>${pic('town', 'Друзья встретились у колодца в деревне, вечером при свете фонарей')}</section>
<section class="two flip"><div><h2>Езди, плавай, летай</h2><p>Маленький «Жук», грузовик, гоночный болид, монстр-трак, амфибия и диско-кар с музыкой. Велосипеды, лодки, парусные корабли, самолёты, воздушные шары и сани Деда Мороза.</p><p>В машину можно посадить друзей и своих питомцев.</p></div>${pic('cars', 'Гоночный болид, монстр-трак и «Жук» на опушке леса')}</section>
<section><h2>15 земель, и у каждой свой характер</h2><p>Рядом с городом лежат пять знакомых краёв:</p>${lands('ru')[0]}<p>Чем дальше, тем страннее:</p>${lands('ru')[1]}</section>
<section class="two"><div><h2>Сражайся и ищи приключения</h2><p>В море ждут кракен и пираты, в снегах — снежный великан, а у каждой земли есть свой хранитель с дурным чувством юмора. Ночью из-под земли лезут зомби и скелеты.</p><p>Сюжет «Сердце миров» ведёт через испытания всех земель к одной из нескольких концовок.</p></div>${pic('kraken', 'Кракен нападает на парусный корабль')}</section>
<section class="two flip"><div><h2>Или просто отдыхай</h2><p>Футбол, прятки, гонки, арена и полоса препятствий, которая меняется каждый день. Рыбалка, огород, коровы, кошки и собаки. Десятки образов и гора одежды. А в мастерской можно придумать свой скин или наряд и продавать его другим игрокам.</p></div>${pic('plane', 'Красный биплан летит над озером и осенними берегами')}</section>
<section class="two"><div><h2>Будь кем хочешь</h2><p>Робот, ниндзя, аксолотль, самурай, клоун или лисёнок: в игре десятки героев, а сверху можно надеть шляпу, очки, мантию или крылья.</p><p>Герои умеют махать рукой, танцевать, хлопать и играть на гитаре.</p></div>${pic('heroes', 'Клоун, ниндзя, аксолотль и волк машут на лесной поляне')}</section>
<section><h2>Частые вопросы</h2><dl class="faq">${faq('ru')}</dl></section>`,
    },
    en: {
      title: 'Journey of Worlds: an online browser sandbox to build, drive and explore', img: 'sakura', h1: 'A big world that opens in your browser',
      desc: 'What Journey of Worlds is: a free multiplayer 3D game in your browser. Block building, 15 lands, cars, ships, planes, pets, bosses and mini-games.',
      lead: 'Journey of Worlds is a free multiplayer sandbox. Everyone lives in the same world: building, driving, trading, hiding from the zombies at night and looking for shards of the Heart of Worlds.',
      body: () => `
<section class="two"><div><h2>Build anything</h2><p>Walls, windows, doors, stairs, furniture, lights and electricity. People make houses, towers and machines out of blocks. Buildings without support fall down, so architects have to think.</p><p>You can lock your plot and let in only your friends.</p></div>${pic('town', 'Friends by the village well in the evening, under the street lamps')}</section>
<section class="two flip"><div><h2>Drive, sail, fly</h2><p>A little Beetle, a truck, a race car, a monster truck, an amphibian and a disco car with music. Bicycles, boats, sailing ships, planes, hot-air balloons and Santa’s sleigh.</p><p>Your friends and your pets can ride along.</p></div>${pic('cars', 'A race car, a monster truck and a Beetle at the edge of a forest')}</section>
<section><h2>15 lands, each with its own character</h2><p>Five familiar ones lie close to town:</p>${lands('en')[0]}<p>The further you go, the stranger it gets:</p>${lands('en')[1]}</section>
<section class="two"><div><h2>Fight and go on adventures</h2><p>A kraken and pirates wait at sea, a snow giant in the snow, and every land has a guardian with a bad sense of humour. At night zombies and skeletons climb out of the ground.</p><p>The story, “Heart of Worlds”, leads through the trials of every land to one of several endings.</p></div>${pic('kraken', 'A kraken attacking a sailing ship')}</section>
<section class="two flip"><div><h2>Or just relax</h2><p>Football, hide-and-seek, races, an arena and an obstacle course that changes every day. Fishing, a garden, cows, cats and dogs. Dozens of skins and piles of clothes. In the workshop you can design your own skin or outfit and sell it to other players.</p></div>${pic('plane', 'A red biplane flying over a lake with autumn shores')}</section>
<section class="two"><div><h2>Be whoever you like</h2><p>A robot, a ninja, an axolotl, a samurai, a clown or a fox: there are dozens of heroes, and you can add a hat, glasses, a royal mantle or wings.</p><p>Heroes can wave, dance, clap and play the guitar.</p></div>${pic('heroes', 'A clown, a ninja, an axolotl and a wolf waving in a forest clearing')}</section>
<section><h2>Questions people ask</h2><dl class="faq">${faq('en')}</dl></section>`,
    },
  },
  guide: {
    ru: {
      title: 'Как играть в Journey of Worlds: управление, первые шаги и советы', img: 'autumn', h1: 'Как играть',
      desc: 'Управление на клавиатуре, телефоне и геймпаде, первый час в Journey of Worlds, стройка, еда, ночь и транспорт. Короткое руководство для новичков.',
      lead: 'Игра сама ведёт за руку в первой главе. Здесь то же самое коротко, если хочется разобраться заранее.',
      body: () => `
<section><h2>Первый час</h2><ol><li><b>Поговори с Дядей Вайбом.</b> Он сидит у костра на площади и даёт первые задания.</li><li><b>Собери дерево и камень.</b> Подойди к дереву или валуну и нажми <kbd>E</kbd>.</li><li><b>Сделай инструмент.</b> С топором и киркой ресурсы идут быстрее, а лопатой можно копать землю.</li><li><b>Поставь первый дом.</b> Кнопка <kbd>X</kbd> включает стройку, <kbd>B</kbd> открывает все блоки.</li><li><b>Приготовь еду</b> на костре и поешь, пока шкала голода не опустела.</li><li><b>Встреть ночь у огня.</b> Зомби и скелеты появляются в темноте.</li><li><b>Сядь за руль.</b> Подойди к машине и нажми <kbd>E</kbd>.</li></ol></section>
<section><h2>Клавиатура и мышь</h2>${keys([['W A S D', 'ходить'], ['Shift', 'бежать'], ['Пробел', 'прыгать'], ['E', 'действия с тем, что рядом'], ['F', 'удар'], ['C', 'вид от первого лица'], ['X', 'стройка'], ['B', 'все блоки во время стройки'], ['Q', 'убрать блок во время стройки'], ['M', 'карта'], ['I', 'карман с вещами'], ['Y', 'поесть'], ['U', 'образы'], [',', 'настройки'], ['Enter', 'чат']])}</section>
<section><h2>Телефон</h2><p>Левая половина экрана — ходить, правая — смотреть вокруг. Справа внизу кнопки прыжка, удара и действия. Если картинка идёт рывками, открой настройки и сдвинь «Чёткость картинки» левее или выбери качество ниже.</p></section>
<section><h2>Геймпад</h2><p>Подключи контроллер и нажми на нём любую кнопку. Подсказки в игре сразу сменятся на кнопки геймпада.</p></section>
<section><h2>Полезно знать</h2><ul><li>Если ты потерял все силы, вещи останутся лежать на том же месте. Стрелка покажет, куда идти.</li><li>Стене и крыше нужна опора, иначе они упадут.</li><li>Быстро путешествовать можно между телепортами, которые построишь сам.</li><li>Осколки у каждого свои: друг не заберёт твой, но пройти испытание поможет.</li></ul></section>`,
    },
    en: {
      title: 'How to play Journey of Worlds: controls, first steps and tips', img: 'autumn', h1: 'How to play',
      desc: 'Keyboard, phone and gamepad controls, your first hour in Journey of Worlds, building, food, nights and vehicles. A short guide for beginners.',
      lead: 'The first chapter teaches you as you go. Here is the same thing in short, if you like to know in advance.',
      body: () => `
<section><h2>Your first hour</h2><ol><li><b>Talk to Uncle Vibe.</b> He sits by the campfire on the square and gives you the first tasks.</li><li><b>Gather wood and stone.</b> Walk up to a tree or a boulder and press <kbd>E</kbd>.</li><li><b>Make a tool.</b> An axe and a pickaxe gather faster, and a shovel digs the ground.</li><li><b>Build your first house.</b> <kbd>X</kbd> turns building on, <kbd>B</kbd> opens all blocks.</li><li><b>Cook some food</b> on a campfire and eat before the hunger bar runs out.</li><li><b>Spend the night by a fire.</b> Zombies and skeletons come out in the dark.</li><li><b>Get behind the wheel.</b> Walk up to a car and press <kbd>E</kbd>.</li></ol></section>
<section><h2>Keyboard and mouse</h2>${keys([['W A S D', 'walk'], ['Shift', 'run'], ['Space', 'jump'], ['E', 'use whatever is nearby'], ['F', 'hit'], ['C', 'first-person view'], ['X', 'build'], ['B', 'all blocks while building'], ['Q', 'remove a block while building'], ['M', 'map'], ['I', 'pocket'], ['Y', 'eat'], ['U', 'skins'], [',', 'settings'], ['Enter', 'chat']])}</section>
<section><h2>Phone</h2><p>The left half of the screen walks, the right half looks around. Jump, hit and action buttons are at the bottom right. If the picture stutters, open the settings and move “Picture sharpness” to the left or pick a lower quality.</p></section>
<section><h2>Gamepad</h2><p>Connect a controller and press any button on it. The hints in the game switch to gamepad buttons right away.</p></section>
<section><h2>Good to know</h2><ul><li>If you run out of health, your things stay where you fell. An arrow shows the way back.</li><li>Walls and roofs need support, otherwise they fall.</li><li>Fast travel works between teleports you build yourself.</li><li>Shards are personal: a friend cannot take yours, but can help you with a trial.</li></ul></section>`,
    },
  },
  ...require('./pages.js')({ pic, keys }), // страницы по темам
};
const KEYS = Object.keys(PAGES), navOf = (l, p) => PAGES[p][l].nav || T[l][p];

const urls = p => ({ ru: RU + (p ? '/ru/' + p : '/'), en: EN + (p ? '/en/' + p : '/') });
function head(l, p, title, desc) {
  const u = urls(p), game = {
    '@context': 'https://schema.org', '@type': ['VideoGame', 'WebApplication'], name: 'Journey of Worlds', url: p ? urls('')[l] : u[l], description: desc, image: HOME[l] + '/img/og.jpg?2', inLanguage: ['ru', 'en'], applicationCategory: 'GameApplication',
    operatingSystem: 'Any', browserRequirements: 'WebGL', gamePlatform: ['Web browser', 'PC', 'Mobile'], genre: l === 'ru' ? ['Песочница', 'Приключение'] : ['Sandbox', 'Adventure'], playMode: ['MultiPlayer', 'SinglePlayer', 'CoOp'],
    isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, sameAs: [GIT, SIB],
  };
  const ld = [game], qa = p === 'about' ? FAQ[l] : p && PAGES[p][l].faq;
  if (p) ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Journey of Worlds', item: HOME[l] + '/' }, { '@type': 'ListItem', position: 2, name: navOf(l, p), item: u[l] }] });
  if (qa) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  if (p === 'about') ld.push({ '@context': 'https://schema.org', '@type': 'VideoObject', name: l === 'ru' ? 'Journey of Worlds: трейлер игры' : 'Journey of Worlds: game trailer', description: desc, thumbnailUrl: HOME[l] + '/img/trailer.webp?1', contentUrl: HOME[l] + FILM, uploadDate: '2026-12-24T04:00:00+03:00', duration: 'PT2M1S' });
  return `<title>${esc(title)}</title>
<meta name="yandex-verification" content="${YA}">
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${u[l]}">
<link rel="alternate" hreflang="ru" href="${u.ru}">
<link rel="alternate" hreflang="en" href="${u.en}">
<link rel="alternate" hreflang="x-default" href="${u.en}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Journey of Worlds"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${u[l]}"><meta property="og:image" content="${HOME[l]}/img/og.jpg?2"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${l === 'ru' ? 'ru_RU' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/svg+xml" href="/icon.svg"><link rel="apple-touch-icon" href="/img/icon-180.png"><link rel="manifest" href="/manifest.webmanifest">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
}

const CSS = `:root{color-scheme:dark;--sun:#ffd166;--aqua:#69efd4;--ink:#38250b}*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#0a2630;color:#e8f3f4;font:17px/1.6 system-ui,"Segoe UI",Roboto,sans-serif}
a{color:var(--aqua)}a:focus-visible{outline:3px solid #fff;outline-offset:2px;border-radius:6px}img{display:block;max-width:100%;height:auto}
header{position:relative;isolation:isolate;padding:18px clamp(16px,5vw,64px) clamp(40px,7vw,84px)}header>picture,header::after{position:absolute;inset:0;z-index:-1}header>picture img{width:100%;height:100%;object-fit:cover}header::after{content:"";background:linear-gradient(90deg,#04161fe0,#04161f99 50%,#04161f33),linear-gradient(0deg,#0a2630,transparent 30%)}
.top{display:flex;align-items:center;gap:4px 18px;flex-wrap:wrap}.top .logo{margin-right:auto}.top a:not(.logo){color:#fff;font-weight:600;font-size:15px;text-decoration:none;padding:10px 4px}.top a:hover{text-decoration:underline}
.hero{max-width:660px;padding-top:clamp(48px,10vw,120px)}h1{margin:0 0 16px;font-size:clamp(34px,5.4vw,58px);line-height:1.08;font-weight:800;letter-spacing:-.02em;color:#fff;text-wrap:balance}.hero p{margin:0 0 26px;font-size:clamp(17px,2vw,20px);line-height:1.5;color:#f1f8f8}
.play{display:inline-block;padding:14px 34px;border-radius:12px;background:var(--sun);color:var(--ink);font-weight:800;font-size:18px;text-decoration:none;box-shadow:0 4px #a76b2c}.play:hover{filter:brightness(1.06)}.play:active{transform:translateY(3px);box-shadow:0 1px #a76b2c}
main{max-width:1080px;margin:auto;padding:12px clamp(16px,5vw,40px) 40px}section{padding:clamp(18px,2.6vw,30px) 0}h2{margin:0 0 12px;font-size:clamp(24px,3vw,33px);line-height:1.18;color:#fff;text-wrap:balance}p,li,dd{max-width:66ch;text-wrap:pretty}section p{margin:0 0 12px}
.two{display:grid;grid-template-columns:1fr 1.25fr;gap:clamp(20px,4vw,52px);align-items:center}.two img{border-radius:14px}.flip{grid-template-columns:1.25fr 1fr}.flip>div{order:2}
.lands{list-style:none;margin:4px 0 22px;padding:0;display:flex;flex-wrap:wrap;gap:8px}.lands li{padding:6px 14px;border-radius:9px;background:#16404c;color:#dff3f3}
.car{position:relative}.car .strip{list-style:none;margin:0;padding:0;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;scrollbar-width:none;border-radius:16px}.car .strip::-webkit-scrollbar{display:none}.car .strip:focus-visible{outline:3px solid #fff;outline-offset:3px}
.car .strip li{flex:0 0 100%;max-width:none;margin:0;scroll-snap-align:start;scroll-snap-stop:always}.car figure{margin:0;position:relative}.car a{display:block;cursor:zoom-in}.car img{width:100%;aspect-ratio:16/9;object-fit:cover}
.car figcaption{position:absolute;left:0;bottom:0;padding:34px 20px 14px;right:0;color:#fff;font-weight:700;font-size:clamp(16px,2vw,21px);background:linear-gradient(0deg,#04161fcc,transparent);pointer-events:none}
.nav,.num{display:none}.js .nav{position:absolute;top:50%;translate:0 -50%;display:grid;place-items:center;width:52px;height:52px;padding:0;border:0;border-radius:14px;background:#0a2630d9;color:#fff;cursor:pointer}.js .nav:hover{background:var(--sun);color:var(--ink)}.nav:focus-visible{outline:3px solid #fff;outline-offset:2px}.prev{left:12px}.next{right:12px}
.js .num{display:block;position:absolute;right:16px;bottom:12px;padding:2px 12px;border-radius:9px;background:#0a2630d9;color:#fff;font-weight:700;font-size:15px;font-variant-numeric:tabular-nums}
dialog{width:100vw;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#04121a;color:#fff}dialog .car,dialog .strip,dialog .strip li,dialog figure{height:100%}dialog .car .strip{border-radius:0;outline:0}dialog .car .strip:focus-visible{outline:0}dialog .car img{height:100%;aspect-ratio:auto;object-fit:contain}.js .x{top:12px;right:12px;translate:none}
.film a{position:relative;display:grid;place-items:center;border-radius:16px;overflow:hidden;color:#fff;text-decoration:none}.film a>*{grid-area:1/1}.film img{width:100%}.film a::after{content:"";grid-area:1/1;place-self:stretch;background:#04161f4d}.film .play,.film small{z-index:1}.film small{align-self:end;margin-bottom:18px;font-size:16px;font-weight:600;text-shadow:0 1px 6px #04161f}.film a:hover .play{filter:brightness(1.06)}.film .track{margin:12px 0 0;color:#cfe2e5}.film video{display:block;width:100%;height:auto;aspect-ratio:16/9;border-radius:16px;background:#000}
.faq{margin:0}.faq dt{font-weight:700;color:#fff;margin-top:18px}.faq dd{margin:4px 0 0;color:#cfe2e5}
kbd{display:inline-block;min-width:30px;padding:2px 8px;border-radius:7px;background:#16404c;border-bottom:3px solid #071c25;color:var(--sun);font:700 15px/1.5 inherit;font-family:inherit;text-align:center}
.keys{margin:0;columns:2 300px;column-gap:48px}.keys div{display:grid;grid-template-columns:150px 1fr;align-items:center;padding:5px 0;break-inside:avoid}.keys dd{margin:0}ol,ul:not(.lands){padding-left:1.3em;margin:0}ol li,ul:not(.lands) li{margin:8px 0}
.facts{margin:0;display:grid;gap:10px 36px;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))}.facts dt{font-weight:700;color:var(--sun)}.facts dd{margin:2px 0 0}section p+.facts{margin-top:18px}
.tab{position:relative;overflow-x:auto;border-radius:14px;background:#0f323d}table{border-collapse:collapse;width:100%;min-width:560px;font-size:16px;line-height:1.4}th,td{padding:10px 16px;text-align:left;vertical-align:top}thead th{color:#cfe2e5;font-size:14px}tbody th{color:#fff}tbody tr{border-top:1px solid #ffffff14}td:nth-child(2){font-variant-numeric:tabular-nums}
.solo img{border-radius:14px}.more ul{list-style:none;padding:0;display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr))}.more ul:not(.lands) li{margin:0}.more li a{display:block;padding:14px 18px;border-radius:12px;background:#16404c;color:#fff;font-weight:700;text-decoration:none}.more li a:hover{background:#1f5463}
.end{text-align:center;padding-top:10px}footer{display:flex;align-items:center;justify-content:center;gap:10px;padding:20px 16px 34px;border-top:1px solid #ffffff1a}footer a{display:grid;place-items:center;min-height:44px;padding:0 12px;color:#e8f3f4;border-radius:8px}footer a:hover{background:#ffffff1a}
@media (max-width:760px){.two,.flip{grid-template-columns:1fr}.flip>div{order:0}.top{gap:4px 14px}.top a:not(.logo){padding:10px 0}.top .logo{flex-basis:100%}table{min-width:0}thead{position:absolute;clip-path:inset(50%)}.tab tbody tr{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:12px 16px}.tab tbody :is(th,td){padding:0}.tab td:nth-child(2)::before{content:attr(data-n) ': ';color:#cfe2e5}.tab td:nth-child(3){grid-row:2;grid-column:1/-1;color:#cfe2e5}.tab td:nth-child(4){grid-row:3;grid-column:1/-1}header::after{background:linear-gradient(0deg,#0a2630,#04161f99 40%,#04161f99)}}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`;

function page(l, p) {
  const P = PAGES[p][l], t = T[l], o = l === 'ru' ? 'en' : 'ru';
  return `<!DOCTYPE html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#0a2630">
${head(l, p, P.title, P.desc)}
<style>${CSS}</style>
</head>
<body>
<header><picture><img src="/img/land-${P.img}.webp?2" srcset="/img/land-${P.img}-s.webp?2 960w,/img/land-${P.img}.webp?2 1920w" sizes="max(100vw,150vh)" alt="" width="1920" height="1080" fetchpriority="high"></picture>
<nav class="top"><a class="logo" href="/"><img src="/logo.svg" alt="Journey of Worlds" width="188" height="70"></a><a href="/${l}/about">${t.about}</a><a href="/${l}/guide">${t.guide}</a><a href="/${l}/updates">${t.updates}</a><a href="/${o}/${p}" hreflang="${o}" lang="${o}">${t.other}</a></nav>
<div class="hero"><h1>${P.h1}</h1><p>${P.lead}</p><a class="play" href="/">${t.play}</a></div></header>
<main>${p === 'about' ? film(l) + shots(l) : ''}${P.body()}${P.faq ? `\n<section><h2>${t.asks}</h2><dl class="faq">${P.faq.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl></section>` : ''}
<nav class="more" aria-label="${t.site}"><section><h2>${t.more}</h2><ul>${KEYS.filter(k => k !== p).map(k => `<li><a href="/${l}/${k}">${navOf(l, k)}</a></li>`).join('')}</ul></section></nav>
<section class="end"><a class="play" href="/">${t.play}</a></section></main>
<footer><a href="${GIT}" aria-label="${t.code}" title="${t.code}">${GH}</a><a href="${SIB}" aria-label="${t.chat}" title="${t.chat}"><img src="/img/sibrel.svg" alt="Sibrel" width="63" height="20"></a></footer>${p === 'about' ? `\n<script>${FILMJS}${SHOTJS}</script>` : ''}
</body>
</html>`;
}

const LOCS = ['', ...KEYS], ROUTE = new RegExp(`^/(ru|en)/(${KEYS.join('|')})/?$`);
const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${LOCS.flatMap(p => ['en', 'ru'].map(l => { const u = urls(p); return `<url><loc>${u[l]}</loc><lastmod>${DAY}</lastmod>${['ru', 'en'].map(x => `<xhtml:link rel="alternate" hreflang="${x}" href="${u[x]}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${u.en}"/></url>`; })).join('\n')}
</urlset>`;
const manifest = l => JSON.stringify({ name: 'Journey of Worlds', short_name: 'Journey', description: T[l].desc, lang: l, start_url: '/', display: 'fullscreen', background_color: '#0a2630', theme_color: '#0a2630', categories: ['games'],
  icons: [{ src: '/img/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/img/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/img/icon-mask-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] });

const IMG = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const pics = new Map(fs.readdirSync(path.join(PUB, 'img')).filter(f => IMG[path.extname(f)]).map(f => ['/img/' + f, f])); pics.set('/favicon.ico', 'favicon.ico');
// зеркало для России приходит напрямую по Tailscale (100.64.0.0/10), остальные — через Caddy на этой же машине
const mirror = req => /^(::ffff:)?100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(req.socket.remoteAddress || '');
const langOf = req => mirror(req) || /^\s*ru\b/i.test(req.headers['accept-language'] || '') ? 'ru' : 'en';

// главная: описание на языке гостя и короткий текст для тех, у кого нет скриптов
function home(req, html) {
  const l = langOf(req), t = T[l], P = PAGES.about[l];
  return html.replace(/<html lang="\w+">/, () => `<html lang="${l}">`).replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, () => head(l, '', t.title, t.desc))
    .replace('<!--noscript-->', () => `<noscript class="raw"><h2>${P.h1}</h2><p>${P.lead}</p><p>${KEYS.map(k => `<a href="/${l}/${k}">${navOf(l, k)}</a>`).join(' · ')}</p></noscript>`);
}
// видео лежит вне кода (на сервере — /opt/journey-media): в репозиторий и в выкладку игры не входит. Отдаём кусками, иначе Safari не играет и нельзя мотать
const MEDIA = process.env.JOURNEY_MEDIA || path.join(__dirname, '..', 'journey-media');
function video(req, res, name) {
  const f = path.join(MEDIA, name);
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end(); }
    const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=604800' }, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let a = 0, b = st.size - 1, code = 200;
    if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, st.size - +m[2]); if (a > b) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); } code = 206; h['Content-Range'] = `bytes ${a}-${b}/${st.size}`; }
    h['Content-Length'] = b - a + 1; res.writeHead(code, h); if (req.method === 'HEAD') return res.end();
    const s = fs.createReadStream(f, { start: a, end: b }); s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
  });
  return true;
}
// true — запрос обработан здесь
function serve(req, res) {
  const u = req.url.split('?')[0], out = (type, body, age = 3600, more) => { res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=' + age, ...more }); res.end(req.method === 'HEAD' ? undefined : body); return true; };
  if (pics.has(u)) { const f = path.join(PUB, 'img', pics.get(u)); fs.readFile(f, (e, d) => { if (e) { res.writeHead(500); res.end(); } else out(IMG[path.extname(f)], d, 604800); }); return true; }
  if (u === '/video/trailer.mp4') return video(req, res, 'trailer.mp4');
  const m = ROUTE.exec(u); if (m) return out('text/html; charset=utf-8', page(m[1], m[2]), 600);
  if (u === '/robots.txt') return out('text/plain; charset=utf-8', `User-agent: *\nAllow: /\nDisallow: /car-sound/\nDisallow: /online\n\nSitemap: ${mirror(req) ? RU : EN}/sitemap.xml\n`);
  if (u === '/sitemap.xml') return out('application/xml; charset=utf-8', sitemap());
  if (u === '/manifest.webmanifest') return out('application/manifest+json; charset=utf-8', manifest(langOf(req)), 3600, { Vary: 'Accept-Language' });
  if (u === `/yandex_${YA}.html`) return out('text/html; charset=utf-8', `<html><head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8"></head><body>Verification: ${YA}</body></html>`);
  if (u === '/' + KEY + '.txt') return out('text/plain; charset=utf-8', KEY);
  return false;
}
module.exports = { serve, home, KEY, all: LOCS.flatMap(p => Object.values(urls(p))) };
