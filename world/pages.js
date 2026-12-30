// Страницы сайта по темам: друзья, стройка, транспорт, питомцы, боссы, телефон и дневник обновлений.
// Новая страница — ещё одна запись здесь: адрес, меню, карта сайта и ссылки с других страниц появятся сами (site.js).
// nav — имя в ссылках, img — картинка шапки (land-<img>.webp), faq — вопросы внизу (они же уходят в разметку для поиска).
const { VEH } = require('./public/shared.js');
module.exports = ({ pic, keys }) => {
  const two = (h, text, img, flip) => `<section class="two${flip ? ' flip' : ''}"><div><h2>${h}</h2>${text}</div>${img}</section>`;
  const list = L => `<dl class="facts">${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  // места считаем из данных игры, чтобы таблица не устарела
  const CARS = [
    [26, '«Жук»', 'Beetle', 'Дороги и луга', 'Roads and meadows', 'Самая простая машина, хороша для начала', 'The simplest car and a good first one'],
    [28, 'Гоночный болид', 'Race car', 'Дороги', 'Roads', 'Shift включает нитро', 'Shift fires the nitro'],
    [27, 'Грузовик', 'Truck', 'Дороги и поля', 'Roads and fields', 'Берёт 600 единиц груза, друзья едут в кузове', 'Carries 600 units of cargo, friends ride in the back'],
    [29, 'Монстр-трак', 'Monster truck', 'Камни и холмы', 'Rocks and hills', 'Прыгает и переезжает валуны', 'Jumps and climbs over boulders'],
    [30, 'Амфибия', 'Amphibian', 'Суша и вода', 'Land and water', 'Съезжает с берега и плывёт дальше', 'Drives off the shore and keeps going'],
    [31, 'Диско-кар', 'Disco car', 'Дороги', 'Roads', 'Музыка, огни и танцующие пассажиры', 'Music, lights and dancing passengers'],
    [25, 'Велосипед', 'Bicycle', 'Дороги и тропы', 'Roads and paths', 'Бензин не нужен', 'Needs no fuel'],
    [24, 'Тележка', 'Cart', 'Дороги и поля', 'Roads and fields', 'Бензин не нужен, есть место для груза', 'Needs no fuel and has room for cargo'],
    [35, 'Лодка', 'Boat', 'Вода', 'Water', 'Строится из одного дерева', 'Made of nothing but wood'],
    [41, 'Плот', 'Raft', 'Вода', 'Water', 'Медленный, зато на всю компанию', 'Slow, but the whole group fits'],
    [36, 'Парусный корабль', 'Sailing ship', 'Море', 'Open sea', 'С пушкой, пригодится против пиратов и кракена', 'Has a cannon for pirates and the kraken'],
    [37, 'Самолёт', 'Plane', 'Воздух', 'Air', 'Садится и на землю, и на воду', 'Lands on the ground and on water'],
    [38, 'Воздушный шар', 'Hot-air balloon', 'Воздух', 'Air', 'Летит тихо и высоко', 'Flies quietly and high'],
    [39, 'Сани Деда Мороза', 'Santa’s sleigh', 'Воздух', 'Air', 'Бензин не нужен', 'Needs no fuel'],
  ];
  const cars = l => { const r = l === 'ru', H = r ? ['Транспорт', 'Мест', 'Где едет', 'Чем хорош'] : ['Vehicle', 'Seats', 'Where', 'Why take it'];
    return `<div class="tab"><table><thead><tr>${H.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${CARS.map(c => `<tr><th scope="row">${r ? c[1] : c[2]}</th><td data-n="${H[1]}">${1 + (VEH[c[0]].seats || 0)}</td><td>${r ? c[3] : c[4]}</td><td>${r ? c[5] : c[6]}</td></tr>`).join('')}</tbody></table></div>`; };
  const day = (iso, d, items) => `<section class="day"><h2><time datetime="${iso}">${d}</time></h2><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul></section>`;

  return {
    friends: {
      ru: {
        nav: 'Игра с друзьями', img: 'candy', h1: 'Игра с друзьями прямо в браузере',
        title: 'Игра с друзьями в браузере: онлайн-песочница без скачивания — Journey of Worlds',
        desc: 'Во что поиграть с друзьями онлайн без установки. В Journey of Worlds все встречаются в одном мире: общий дом, поездки на одной машине, боссы, футбол, прятки и гонки. Бесплатно.',
        lead: 'Отправь друзьям ссылку, и через минуту вы стоите на одной площади. Скачивать ничего не нужно, сервер настраивать тоже.',
        body: () => `
<section><h2>Как собраться вместе</h2><ol><li>Каждый открывает сайт, придумывает логин и пароль. Почта не нужна.</li><li>Новички появляются в городе, на площади у костра. Там и встречайтесь.</li><li>Потерялись? Нажми <kbd>M</kbd>: игроки видны на карте.</li><li>Хотите мир только для своей компании? Открой «Миры» клавишей <kbd>J</kbd>, создай новый и скопируй ссылку. По ней друзья попадут туда же.</li></ol></section>
${two('Общий дом', '<p>Стройте вдвоём, втроём или всем кланом. Участок закрывается на замок: чужие ничего не сломают, а друзей ты добавишь в список сам.</p><p>Клан получает свой флаг, общий сундук и чат.</p>', pic('town', 'Друзья встретились у колодца в деревне, вечером при свете фонарей'))}
${two('Одна машина на всех', '<p>В грузовик помещаются пятеро, на корабль — шестеро. Пока один рулит, остальные смотрят по сторонам, переключают музыку в диско-каре или стреляют из корабельной пушки.</p>', pic('kraken', 'Друзья отбиваются от кракена на парусном корабле'), 1)}
<section><h2>Чем заняться компанией</h2>${list([
          ['Боссы и испытания', 'Хранителей земель можно бить вместе. Осколки у каждого свои, поэтому делить добычу не придётся.'],
          ['Мини-игры', 'Футбол, прятки, захват флага, гонки, арена и «Пол — это лава».'],
          ['Торговля', 'Меняйтесь вещами из рук в руки или откройте свой магазин.'],
          ['Перевозки', 'Один ведёт грузовик в другой город, второй отгоняет чудищ.'],
        ])}</section>`,
        faq: [
          ['Сколько стоит игра с друзьями?', 'Нисколько. Игра бесплатная для всех.'],
          ['Нужно ли всем играть на компьютере?', 'Нет. Один может зайти с компьютера, другой с телефона: мир у них общий.'],
          ['Друг начал позже. Мы сможем играть вместе?', 'Да. Сюжет у каждого свой, но испытания и боссов можно проходить вместе в любой момент.'],
        ],
      },
      en: {
        nav: 'Playing with friends', img: 'candy', h1: 'Play with friends right in the browser',
        title: 'Browser game to play with friends, no download — Journey of Worlds',
        desc: 'A free online sandbox to play with friends without installing anything. Everyone meets in one world: a shared house, rides in one car, bosses, football, hide-and-seek and races.',
        lead: 'Send your friends a link and a minute later you are standing on the same square. There is nothing to download and no server to set up.',
        body: () => `
<section><h2>How to get together</h2><ol><li>Everyone opens the site and picks a login and a password. No email needed.</li><li>Newcomers appear in town, on the square by the campfire. Meet there.</li><li>Lost each other? Press <kbd>M</kbd>: players are shown on the map.</li><li>Want a world just for your group? Open “Worlds” with <kbd>J</kbd>, create a new one and copy the link. It brings your friends to the same place.</li></ol></section>
${two('A house you share', '<p>Build as a pair, a trio or a whole clan. A plot can be locked: strangers cannot break anything, and you choose which friends to add.</p><p>A clan gets its own flag, a shared chest and a chat.</p>', pic('town', 'Friends by the village well in the evening, under the street lamps'))}
${two('One ride for everyone', '<p>A truck takes five people and a ship takes six. While one steers, the rest enjoy the view, switch songs in the disco car or fire the ship’s cannon.</p>', pic('kraken', 'Friends fighting off a kraken from a sailing ship'), 1)}
<section><h2>Things to do as a group</h2>${list([
          ['Bosses and trials', 'You can fight the guardians of the lands together. Shards are personal, so there is nothing to argue about.'],
          ['Mini-games', 'Football, hide-and-seek, capture the flag, races, an arena and The Floor Is Lava.'],
          ['Trading', 'Swap things hand to hand or open a shop of your own.'],
          ['Hauling', 'One drives the truck to another town, the other keeps the monsters away.'],
        ])}</section>`,
        faq: [
          ['How much does it cost to play with friends?', 'Nothing. The game is free for everyone.'],
          ['Does everyone need a computer?', 'No. One of you can join from a computer and another from a phone: the world is the same.'],
          ['My friend started later. Can we still play together?', 'Yes. Everyone has their own story progress, but you can take on trials and bosses together at any time.'],
        ],
      },
    },
    build: {
      ru: {
        nav: 'Стройка', img: 'mushroom', h1: 'Построй дом, башню или целый город',
        title: 'Игра про строительство из блоков онлайн, бесплатно в браузере — Journey of Worlds',
        desc: 'Строительная песочница онлайн: больше ста видов блоков, мебель, лестницы, окна, электричество и механизмы. Постройкам нужна опора, участок можно закрыть на замок. Без скачивания.',
        lead: 'Больше ста видов блоков, от брёвен до мрамора. Есть мебель, свет, провода и автоматические двери. И настоящая сила тяжести: без опоры крыша упадёт.',
        body: () => `
${two('Дом за первый вечер', '<p>Наруби дерева, нажми <kbd>X</kbd> и ставь блоки. Окна, двери, угловые лестницы, черепица и забор помогут сделать домик, а не коробку.</p><p>Внутри пригодятся кровать, шкаф, плита и холодильник.</p>', pic('build', 'Деревянный домик с черепичной крышей, фонарём и забором на лугу'))}
<section><h2>Опора важнее красоты</h2><p>Блоки держатся друг за друга. Убери нижний ряд стены, и всё, что стояло сверху, обвалится. Поэтому башне нужен крепкий низ, а длинному мосту — столбы.</p></section>
<section><h2>Электричество и механизмы</h2><p>Провод соединяет то, что даёт ток, с тем, что его тратит. Из этих деталей игроки собирают лифты, ловушки, сигнализации и автоматические фермы.</p>${list([
          ['Откуда ток', 'Солнечная панель, генератор и аккумулятор.'],
          ['Чем управлять', 'Рычаг, кнопка, нажимная плита, лазерный луч, таймер, датчики движения, ночи и дождя.'],
          ['Что включать', 'Лампы, автодвери, лифт, вентилятор, раздатчик, поливалку, электробур, музыкальный блок и катушку Теслы.'],
          ['Для хитрых схем', 'Задержка, счётчик, защёлка, «И» и перевёртыш сигнала.'],
        ])}</section>
<section><h2>Материалы со всех земель</h2><p>У каждой земли есть свой строительный блок: янтарная плитка с лугов, вечный лёд, карамель, обсидиан, нефрит, сакуровые доски. Чтобы собрать все пятнадцать, придётся попутешествовать.</p></section>
<section><h2>Клавиши строителя</h2>${keys([['X', 'начать и закончить стройку'], ['B', 'выбрать блок'], ['ЛКМ', 'поставить, держи — целый ряд'], ['ПКМ', 'убрать'], ['Shift + колесо', 'камера ближе или дальше'], ['E', 'открыть дверь, нажать кнопку, сесть']])}</section>`,
        faq: [
          ['Мою постройку могут сломать?', 'Поставь «Замок участка». После этого строить и ломать на участке сможешь только ты и друзья из твоего списка.'],
          ['Постройки сохраняются?', 'Да. Мир живёт на сервере, и твой дом останется на месте, когда ты выйдешь.'],
          ['Можно построить свой город?', 'Да. Поставь ратушу и дома с кроватями: в них начнут заселяться жители.'],
        ],
      },
      en: {
        nav: 'Building', img: 'mushroom', h1: 'Build a house, a tower or a whole town',
        title: 'Online block building game, free in your browser — Journey of Worlds',
        desc: 'An online building sandbox: over a hundred kinds of blocks, furniture, stairs, windows, electricity and machines. Buildings need support, and you can lock your plot. No download.',
        lead: 'Over a hundred kinds of blocks, from logs to marble. There is furniture, light, wiring and automatic doors. Gravity is real too: a roof without support comes down.',
        body: () => `
${two('A house on your first evening', '<p>Chop some wood, press <kbd>X</kbd> and place blocks. Windows, doors, corner stairs, roof tiles and fences turn a box into a cottage.</p><p>A bed, a wardrobe, a stove and a fridge go inside.</p>', pic('build', 'A wooden cottage with a tiled roof, a lantern and a fence in a meadow'))}
<section><h2>Support comes before beauty</h2><p>Blocks hold on to each other. Remove the bottom row of a wall and everything above it collapses. A tower needs a solid base, and a long bridge needs pillars.</p></section>
<section><h2>Electricity and machines</h2><p>Wire connects whatever makes power to whatever uses it. Players make lifts, traps, alarms and automatic farms out of these parts.</p>${list([
          ['Power', 'Solar panel, generator and battery.'],
          ['Controls', 'Lever, button, pressure plate, laser beam, timer, and sensors for motion, night and rain.'],
          ['Things to switch on', 'Lamps, automatic doors, a lift, a fan, a dispenser, a sprinkler, an electric drill, a music block and a Tesla coil.'],
          ['For clever circuits', 'Delay, counter, latch, AND and inverter.'],
        ])}</section>
<section><h2>Materials from every land</h2><p>Each land has a building block of its own: amber tiles from the meadows, everlasting ice, caramel, obsidian, jade, sakura planks. You will have to travel to collect all fifteen.</p></section>
<section><h2>Builder’s keys</h2>${keys([['X', 'start and stop building'], ['B', 'choose a block'], ['Left click', 'place, hold for a whole row'], ['Right click', 'remove'], ['Shift + wheel', 'camera closer or farther'], ['E', 'open a door, press a button, sit down']])}</section>`,
        faq: [
          ['Can somebody break my house?', 'Place a plot lock. After that only you and the friends on your list can build or break anything there.'],
          ['Are buildings saved?', 'Yes. The world lives on the server, and your house stays where it is when you leave.'],
          ['Can I build my own town?', 'Yes. Place a town hall and houses with beds, and villagers will start moving in.'],
        ],
      },
    },
    cars: {
      ru: {
        nav: 'Машины и самолёты', img: 'autumn', h1: 'Машины, корабли и самолёты',
        title: 'Игра с машинами и самолётами онлайн в открытом мире, без скачивания — Journey of Worlds',
        desc: 'Собери машину сам и поезжай куда хочешь: гоночный болид, монстр-трак, грузовик, амфибия, корабль с пушкой, самолёт и воздушный шар. Открытый мир в браузере, бесплатно.',
        lead: 'Собери транспорт на верстаке, залей бензин и поезжай. Мир большой и без загрузочных экранов между землями.',
        body: () => `
${two('Собери машину сам', '<p>Нужны колёса, мотор и материалы. Мотор и колёса мастерят отдельно, а потом из них собирают то, что нравится.</p><p>Машина твоя: её можно запереть, загрузить припасами и дать прокатиться другу.</p>', pic('cars', 'Гоночный болид, монстр-трак и «Жук» на опушке леса'))}
<section><h2>На чём можно ехать</h2>${cars('ru')}</section>
${two('Полёт', '<p>Разгонись на <kbd>W</kbd> и жми пробел, чтобы взлететь. <kbd>Shift</kbd> опускает самолёт вниз. Садиться можно на поле, на дорогу и даже на озеро.</p><p>Рядом есть место для друга.</p>', pic('plane', 'Красный биплан летит над озером и осенними берегами'), 1)}
<section><h2>Бензин, ремонт и тюнинг</h2><ul><li>Моторам нужен бензин. Заправляйся на бензоколонке или вози с собой канистру.</li><li>От ударов машина портится. На дороге её можно подлатать железом, а целиком чинят у верстака.</li><li>У шести машин меняются мотор, шины, спойлер, неон и номер.</li><li>В гараже у верстака машину можно переделать целиком: бамперы, юбки, крыша, фары, диски, узоры, наклейки и форма кузова.</li></ul></section>
<section><h2>Или садись верхом</h2><p>Ездить можно на лошади, корове, олене, медведе, верблюде и даже на свинье. С быком сложнее: он устраивает родео.</p></section>`,
        faq: [
          ['Как сесть за руль?', 'Подойди к машине и нажми E. W и S — газ и тормоз, A и D — руль.'],
          ['Есть ли гонки?', 'Да. Есть «Небесная гонка» на парящей трассе, а в мире время от времени объявляют обычные гонки.'],
          ['Можно ли водить с телефона?', 'Да, на экране появятся кнопки. С геймпадом тоже удобно.'],
        ],
      },
      en: {
        nav: 'Cars and planes', img: 'autumn', h1: 'Cars, ships and planes',
        title: 'Online open-world driving and flying game, no download — Journey of Worlds',
        desc: 'Build your own car and go anywhere: a race car, a monster truck, a truck, an amphibian, a ship with a cannon, a plane and a balloon. A free open world in your browser.',
        lead: 'Put a vehicle together at a workbench, fill it up and go. The world is large, and there are no loading screens between lands.',
        body: () => `
${two('Build it yourself', '<p>You need wheels, an engine and materials. Wheels and engines are made separately, then put together into whatever you like.</p><p>The car is yours: lock it, load it with supplies, or let a friend take it for a spin.</p>', pic('cars', 'A race car, a monster truck and a Beetle at the edge of a forest'))}
<section><h2>What you can drive</h2>${cars('en')}</section>
${two('Flying', '<p>Speed up with <kbd>W</kbd> and press Space to take off. <kbd>Shift</kbd> brings the plane down. You can land on a field, on a road and even on a lake.</p><p>There is a seat for a friend.</p>', pic('plane', 'A red biplane flying over a lake with autumn shores'), 1)}
<section><h2>Fuel, repairs and tuning</h2><ul><li>Engines need fuel. Fill up at a petrol pump or carry a canister.</li><li>Crashes damage the car. You can patch it up with iron on the road and repair it fully at a workbench.</li><li>Six of the cars can get a new engine, tyres, a spoiler, neon lights and a number plate.</li><li>In the garage by a workbench you can rebuild the whole car: bumpers, skirts, roof, headlights, rims, patterns, stickers and the body shape.</li></ul></section>
<section><h2>Or ride an animal</h2><p>You can ride a horse, a cow, a deer, a bear, a camel and even a pig. A bull is harder: it turns into a rodeo.</p></section>`,
        faq: [
          ['How do I get behind the wheel?', 'Walk up to a car and press E. W and S are gas and brake, A and D steer.'],
          ['Are there races?', 'Yes. There is a Sky Race on a floating track, and ordinary races are announced in the world from time to time.'],
          ['Can I drive on a phone?', 'Yes, buttons appear on the screen. A gamepad works well too.'],
        ],
      },
    },
    pets: {
      ru: {
        nav: 'Питомцы', img: 'sakura', h1: 'Приручи зверя и подружись с ним',
        title: 'Игра про питомцев и животных онлайн: приручай, корми, воспитывай — Journey of Worlds',
        desc: 'Кошки, собаки, лисы, медведи, пингвины и другие звери. Приручи до трёх питомцев, дай имя, следи за настроением и воспитай характер. Бесплатная онлайн-игра в браузере.',
        lead: 'Накорми зверя три раза, и он пойдёт за тобой. Дальше всё как в жизни: его кормят, хвалят, иногда ругают, и он вырастает со своим характером.',
        body: () => `
${two('Кого можно приручить', '<p>Кошку, собаку, лису, зайца, медведя, пингвина, лягушку, верблюда, обезьянку, оленя, лошадь, корову, овцу и других.</p><p>С собой берут до трёх питомцев сразу. Каждому можно дать имя, а если решишь расстаться — отпустить на волю.</p>', pic('pets', 'Лиса, собака, заяц, кот, пингвин, медведь, олень и другие звери вокруг героя на лугу'))}
<section><h2>У каждого своё дело</h2>${list([
          ['Нюхачи', 'Собака и свинья находят руду.'],
          ['Травники', 'Овца, олень и заяц приносят растения.'],
          ['Рыболовы', 'Кошка, пингвин, лягушка и утка ловят рыбу.'],
          ['Носильщики', 'Лошадь, корова и верблюд сберегут половину припасов, если ты потеряешь силы.'],
          ['Сторожа', 'Медведь и бык защищают: враги рядом с ними бьют слабее.'],
          ['Контрабандисты', 'Лиса и обезьянка таскают растения из чужих краёв.'],
          ['Несушка', 'Курица несёт яйца. Их можно съесть.'],
        ])}</section>
<section><h2>Настроение</h2><p>Питомцу нужны еда, ласка и отдых. Довольный зверь лучше помогает и сильнее кусает врагов, обиженный работает спустя рукава.</p></section>
<section><h2>Воспитание</h2><p>Когда зверь что-нибудь натворит, игра спросит: похвалить или пожурить? Из твоих ответов складывается характер.</p>${list([
          ['Храбрый', 'Сильнее кусает врагов.'], ['Хитрый', 'Чаще находит вещи.'], ['Нежный', 'Понемногу лечит тебя.'], ['Озорной', 'Иногда приносит втрое больше, но может стащить еду.'],
        ])}</section>
<section><h2>Возьми зверя с собой</h2><p>Питомцы ездят в машине рядом с тобой и дерутся на твоей стороне. На больших зверей можно сесть верхом.</p></section>`,
        faq: [
          ['Чем кормить животных?', 'Яблоками, конфетами, морковкой и другой едой из кармана. Подойди к зверю и нажми E.'],
          ['Питомец может погибнуть?', 'Нет. Если его побьют, он ненадолго выбьется из сил, а потом поправится.'],
          ['Что делать, если питомец отстал?', 'Открой умение «Зов» в ветке «Друг зверей». После этого питомцы прибегут по клавише 9.'],
        ],
      },
      en: {
        nav: 'Pets', img: 'sakura', h1: 'Tame an animal and make a friend',
        title: 'Online pet and animal game: tame, feed and raise them — Journey of Worlds',
        desc: 'Cats, dogs, foxes, bears, penguins and more. Tame up to three pets, name them, look after their mood and shape their character. A free online game in your browser.',
        lead: 'Feed an animal three times and it will follow you. Then it is like real life: you feed it, praise it, sometimes scold it, and it grows a character of its own.',
        body: () => `
${two('Who you can tame', '<p>A cat, a dog, a fox, a hare, a bear, a penguin, a frog, a camel, a monkey, a deer, a horse, a cow, a sheep and others.</p><p>Up to three pets can travel with you. Each can have a name, and if you decide to part, you can set it free.</p>', pic('pets', 'A fox, a dog, a hare, a cat, a penguin, a bear, a deer and other animals around a hero in a meadow'))}
<section><h2>Every pet has a job</h2>${list([
          ['Sniffers', 'Dogs and pigs find ore.'],
          ['Herbalists', 'Sheep, deer and hares bring plants.'],
          ['Anglers', 'Cats, penguins, frogs and ducks catch fish.'],
          ['Porters', 'Horses, cows and camels save half of your supplies if you run out of health.'],
          ['Watchers', 'Bears and bulls protect you: enemies near them hit weaker.'],
          ['Smugglers', 'Foxes and monkeys bring plants from other lands.'],
          ['Layers', 'Hens lay eggs. You can eat them.'],
        ])}</section>
<section><h2>Mood</h2><p>A pet needs food, affection and rest. A happy one helps more and bites enemies harder, an offended one does not try very hard.</p></section>
<section><h2>Upbringing</h2><p>When a pet does something, the game asks you: praise or scold? Its character grows out of your answers.</p>${list([
          ['Brave', 'Bites enemies harder.'], ['Sly', 'Finds things more often.'], ['Gentle', 'Heals you little by little.'], ['Naughty', 'Sometimes brings three times as much, but may steal your food.'],
        ])}</section>
<section><h2>Take it with you</h2><p>Pets ride in the car next to you and fight on your side. You can ride the big ones.</p></section>`,
        faq: [
          ['What do animals eat?', 'Apples, sweets, carrots and other food from your pocket. Walk up to an animal and press E.'],
          ['Can a pet die?', 'No. If it gets beaten, it is out of action for a while and then recovers.'],
          ['What if my pet falls behind?', 'Learn “Call” in the “Friend of Animals” branch. After that, pressing 9 brings your pets running.'],
        ],
      },
    },
    bosses: {
      ru: {
        nav: 'Боссы и сюжет', img: 'jungle', h1: 'Боссы, которые шутят и больно бьют',
        title: 'Приключенческая игра с боссами онлайн в браузере — Journey of Worlds',
        desc: 'Пятнадцать хранителей земель, кракен, пираты и финальный босс Скукотень. Блоки, уклонения, серии ударов, доспехи и сюжет с четырьмя концовками. Одному или с друзьями, бесплатно.',
        lead: 'Сердце миров раскололось на пятнадцать осколков. Каждый стережёт хранитель, и у каждого хранителя скверный характер.',
        body: () => `
${two('Знакомься: Гусь Беспредельщик', '<p>Он хранит луга и считает их своими. Дальше тебя ждут Йети Холодрыга, Король Кариес, Шеф Магмыч, Жабий Барон, Инспектор Шмель и другие.</p><p>Каждый бой проходит в три этапа. Чем меньше у хранителя сил, тем злее он дерётся.</p>', pic('boss', 'Гусь Беспредельщик, хранитель лугов, нападает на героя'))}
<section><h2>Как драться</h2><ul><li>Перед сильным ударом босс замахивается, а на земле загорается красная зона. Выбегай из неё.</li><li>С мечом или щитом в руке <kbd>Q</kbd> ставит блок.</li><li>Быстро нажми клавишу движения два раза, чтобы увернуться.</li><li>Удары подряд складываются в серию. Если подержать <kbd>F</kbd>, получится тяжёлый удар.</li></ul></section>
<section><h2>Испытания</h2><p>До хранителя ещё нужно добраться. В одной земле ты ищешь пропавшую корову, в другой проходишь лабиринт, в третьей обгоняешь соперника или ловишь болотные огоньки. Всего испытаний пятнадцать, по одному на землю.</p></section>
${two('Опасности в пути', '<p>В море на корабль нападают пираты и кракен, в горах бродит снежный великан. В пещерах и древних городах стоят ловушки, а рядом с ними лежат сундуки.</p><p>Иногда в мир приходит кто-нибудь огромный, например Король Диван. Такого бьют всем миром.</p>', pic('kraken', 'Кракен нападает на парусный корабль'), 1)}
<section><h2>Подготовься</h2><p>В кузнице делают инструменты и оружие семи ступеней, на ткацком станке — доспехи пятнадцати земель. Они спасают ещё и от жары, холода и ядовитого воздуха. В лаборатории варят зелья и накладывают руны.</p></section>
<section><h2>Финал</h2><p>Собери все осколки, победи трёх генералов и встреться со Скукотенем. Концовок четыре. После финала открывается глава «Легенды».</p></section>`,
        faq: [
          ['Можно победить боссов одному?', 'Да, весь сюжет проходится в одиночку. С друзьями просто быстрее и веселее.'],
          ['Что будет, если проиграть?', 'Вещи останутся лежать там, где ты потерял силы. Стрелка покажет дорогу, и можно попробовать снова.'],
          ['Игра страшная?', 'Нет. Ночью приходят зомби и скелеты, но они мультяшные, а боссы больше шутят, чем пугают.'],
        ],
      },
      en: {
        nav: 'Bosses and story', img: 'jungle', h1: 'Bosses that joke and hit hard',
        title: 'Online adventure game with boss fights in your browser — Journey of Worlds',
        desc: 'Fifteen guardians, a kraken, pirates and the final boss Dullshade. Blocks, dodges, combos, armour and a story with four endings. Play solo or with friends, free.',
        lead: 'The Heart of Worlds broke into fifteen shards. A guardian watches over each one, and every guardian has a terrible temper.',
        body: () => `
${two('Meet Goose the Lawless', '<p>He guards the meadows and believes he owns them. Further on you will meet Yeti Brrr, King Cavity, Chef Magma, Baron Toad, Inspector Bumblebee and others.</p><p>Every fight has three stages. The weaker the guardian gets, the angrier it fights.</p>', pic('boss', 'Goose the Lawless, guardian of the meadows, attacking a hero'))}
<section><h2>How to fight</h2><ul><li>Before a strong attack the boss winds up and a red zone lights up on the ground. Run out of it.</li><li>With a sword or a shield in hand, <kbd>Q</kbd> blocks.</li><li>Double-tap a movement key to dodge.</li><li>Quick hits add up to a combo. Hold <kbd>F</kbd> for a heavy blow.</li></ul></section>
<section><h2>Trials</h2><p>First you have to reach the guardian. In one land you look for a missing cow, in another you walk a maze, in a third you outrun a rival or catch swamp lights. There are fifteen trials, one for each land.</p></section>
${two('Dangers on the way', '<p>Pirates and a kraken attack ships at sea, and a snow giant wanders in the mountains. Caves and ancient cities are full of traps, with chests waiting next to them.</p><p>Sometimes something huge comes into the world, like King Couch. Everyone fights it together.</p>', pic('kraken', 'A kraken attacking a sailing ship'), 1)}
<section><h2>Get ready</h2><p>The forge makes tools and weapons of seven tiers, and the loom makes armour from fifteen lands. It also protects you from heat, cold and poisonous air. In the laboratory you brew potions and add runes.</p></section>
<section><h2>The finale</h2><p>Collect every shard, beat three generals and face Dullshade. There are four endings. After the finale a chapter called “Legends” opens.</p></section>`,
        faq: [
          ['Can I beat the bosses alone?', 'Yes, the whole story can be finished solo. With friends it is just faster and more fun.'],
          ['What happens if I lose?', 'Your things stay where you fell. An arrow shows the way back, and you can try again.'],
          ['Is the game scary?', 'No. Zombies and skeletons come out at night, but they are cartoonish, and the bosses joke more than they frighten.'],
        ],
      },
    },
    phone: {
      ru: {
        nav: 'Игра с телефона', img: 'crystal', h1: 'Играй с телефона, ничего не скачивая',
        title: 'Онлайн-игра с друзьями на телефоне в браузере, без установки — Journey of Worlds',
        desc: 'Journey of Worlds открывается в браузере телефона: кнопки на экране, тот же мир, что и на компьютере, и настройки для слабых устройств. Без установки и бесплатно.',
        lead: 'Открой сайт в браузере телефона и играй в том же мире, что и друзья за компьютером. Приложение ставить не нужно.',
        body: () => `
${two('Управление на экране', '<p>Левая половина экрана — ходить, правая — смотреть вокруг. Справа внизу большие кнопки прыжка, удара и действия. Кнопка действия сама понимает, что рядом: дерево, дверь или машина.</p><p>Удобнее всего держать телефон горизонтально.</p>', pic('phone', 'Игра на экране телефона: герой, лошадь и собака на лугу, кнопки прыжка, удара и действия'))}
<section><h2>Если телефон слабый</h2><ol><li>Открой настройки кнопкой с ползунками вверху справа.</li><li>Выбери качество пониже.</li><li>Сдвинь «Чёткость картинки» левее: это помогает сильнее всего.</li><li>Уменьши дальность теней и прорисовки зверей.</li><li>Закрой другие вкладки.</li></ol></section>
<section><h2>Добавь на главный экран</h2><p>В меню браузера выбери «Добавить на главный экран». Появится значок, а игра будет открываться без адресной строки, как обычное приложение.</p></section>
<section><h2>Геймпад тоже подойдёт</h2><p>Подключи геймпад к телефону по Bluetooth и нажми на нём любую кнопку. Подсказки в игре сменятся сами.</p></section>`,
        faq: [
          ['Работает ли игра на iPhone?', 'Она идёт в современных браузерах с поддержкой WebGL, в том числе в Safari.'],
          ['Сохранится ли прогресс, если я пересяду за компьютер?', 'Да. Войди под тем же логином и продолжай с того же места.'],
          ['Нужен ли постоянный интернет?', 'Да. Мир общий и живёт на сервере, поэтому без связи играть не получится.'],
        ],
      },
      en: {
        nav: 'Playing on a phone', img: 'crystal', h1: 'Play on your phone with nothing to install',
        title: 'Mobile browser game to play online with friends, no install — Journey of Worlds',
        desc: 'Journey of Worlds opens in your phone’s browser: on-screen buttons, the same world as on a computer and settings for slower devices. Free, nothing to install.',
        lead: 'Open the site in your phone’s browser and play in the same world as your friends on computers. There is no app to install.',
        body: () => `
${two('On-screen controls', '<p>The left half of the screen walks, the right half looks around. Big jump, hit and action buttons sit at the bottom right. The action button knows what is next to you: a tree, a door or a car.</p><p>It is most comfortable with the phone held sideways.</p>', pic('phone-en', 'The game on a phone screen: a hero, a horse and a dog in a meadow, with jump, hit and action buttons'))}
<section><h2>If your phone is slow</h2><ol><li>Open the settings with the sliders button at the top right.</li><li>Choose a lower quality.</li><li>Move “Picture sharpness” to the left: this helps the most.</li><li>Shorten the shadow distance and the distance at which animals are drawn.</li><li>Close other tabs.</li></ol></section>
<section><h2>Add it to your home screen</h2><p>Choose “Add to Home Screen” in the browser menu. You get an icon, and the game opens without the address bar, like an ordinary app.</p></section>
<section><h2>A gamepad works too</h2><p>Connect a gamepad to the phone over Bluetooth and press any button on it. The hints in the game change by themselves.</p></section>`,
        faq: [
          ['Does it work on an iPhone?', 'It runs in modern browsers with WebGL, Safari included.'],
          ['Will I keep my progress if I switch to a computer?', 'Yes. Sign in with the same login and carry on from the same place.'],
          ['Do I need a constant connection?', 'Yes. The world is shared and lives on the server, so you cannot play offline.'],
        ],
      },
    },
    updates: {
      ru: {
        nav: 'Обновления', img: 'mushroom', h1: 'Что нового в игре',
        title: 'Обновления Journey of Worlds: что нового в игре',
        desc: 'Дневник обновлений Journey of Worlds: новые земли и ресурсы, бои с боссами, питомцы, доспехи, мастерская обликов, карта и исправления.',
        lead: 'Игра часто меняется. Здесь записано самое заметное.',
        body: () => `
${day('2026-12-30', '30 декабря 2026', ['Звери, игроки и машины вблизи рисуются одним куском, а не по деталям: так в людных местах остаётся больше запаса скорости. Выглядит всё так же.', 'Исправлено: игра замирала, когда достаёшь или убираешь предмет, а у героя пропадали руки.', 'Блики фар и ламп больше не светят сквозь зверей, машины и предметы.', 'Предметы, взятые впервые, больше не останавливают игру: их краски готовятся в фоне.', 'Первый заход на сайт стал плавным: меню больше не подвисает, пока видеокарта готовит краски мира.', 'На карте и мини-карте виден весь твой транспорт, даже если он далеко. К нему можно проложить путь.', 'Велосипед в повороте наклоняется вместе с колёсами и больше не застревает у деревьев, на крутых подъёмах и в воде.', 'Дрифт снова держится, пока зажат ручник с газом и рулём. На телефоне для него есть кнопка «Дрифт».', 'Новая камера стройки: вид из-за плеча, прицел по центру, можно смотреть вверх. Мышь сразу крутит обзор, а на телефоне рамка идёт за камерой. Прежний способ остался в настройках.'])}
${day('2026-12-29', '29 декабря 2026', ['Возле больших построек игра меньше считает, а тени зверей за спиной больше не рисуются зря. Замер скорости показывает, когда процессор телефона сбавил частоту. Кнопки больше не наезжают на нижнюю панель, когда рядом питомцы.', 'Игра быстрее загружается и меньше тратит интернет, особенно мобильный. Далёкие звери рисуются проще, а стройка ночью и быстрая езда идут ровнее.', 'В настройках графики появились предел FPS, плавающая чёткость (выключена, пока сам не включишь) и «Замер скорости»: он за 20 секунд показывает, что тормозит игру на твоём устройстве.', 'Игра стала легче: кадр считается заметно быстрее, рывков на ходу меньше. Землю и лес впереди готовит отдельный поток, а далёкие деревья, дома и машины рисуются упрощёнными. Обновлён графический движок.', 'Новая физика машин: вес переносится на колёса, занос начинается с ручника и держится газом, шины по-разному цепляются за дорогу, траву и снег.', 'Машины твёрдые: сквозь них не пройти ни людям, ни зверям, на крыше можно стоять и ехать. Машины толкают друг друга.', 'Машина сбивает людей и зверей: они отлетают, катятся и встают сами. Совсем вывести из игры так нельзя.', 'Фары, фонарики и уличные фонари дают блики, когда светят в камеру. Выключаются в настройках графики.', 'Детали тюнинга больше не пересекаются и не прячутся в кузове.', 'Гараж: большой тюнинг шести машин. Бамперы, юбки, арки, капоты, крыши, спойлеры, выхлоп, фары, диски, украшения на крышу, своя краска с узорами и наклейками, форма кузова ползунками. Машину можно крутить и примерять всё бесплатно.', 'Земля сама выравнивается под постройками: слегка приподнимается или прогибается, а рядом плавно сходит на нет. Старые дома тоже встали ровно.', 'Снег идёт только в снежных горах и в ледяном краю.'])}
${day('2026-12-28', '28 декабря 2026', ['Мир стал просторнее: осколки лежат дальше от города, а сутки длятся 24 минуты.', 'У всех пятнадцати земель появились свои ресурсы, кузница, доспехи и погода, к которой нужно готовиться.', 'Восемь веток умений: шахтёр, боец, путешественник, фермер и повар, механик, строитель, друг зверей, рыбак.', 'Питомцы получили настроение, характер и свои обязанности.', 'Бои с хранителями теперь идут в три этапа и начинаются со сцены.', 'Новые места: большие пещеры, древние города, затонувшие корабли и небесные острова.', 'Лаборатория с зельями и рунами, теплица, перевозка грузов и обмен из рук в руки.', 'Звери ходят по-настоящему: сгибают ноги, наступают на ступени и наклоняются в повороте.', 'Новые звуки природы и городов.'])}
<section class="solo">${pic('boss', 'Бой с Гусём Беспредельщиком, хранителем лугов')}</section>
${day('2026-12-24', '24 декабря 2026', ['Новые бои: серии ударов, блоки, уклонения и тяжёлые удары.', 'Мастерская обликов: придумай скин или одежду и продавай другим игрокам.', 'Карта на весь экран с поиском и списком мест.', 'Новые модели героев и двенадцать новых обликов.', 'Высокие деревья, которые красиво падают, и десятки эмоций.', 'Трейлер игры.'])}
${day('2026-12-23', '23 декабря 2026', ['Исходный код игры открыт на <a href="https://github.com/bettabender/journey-of-worlds">GitHub</a>.'])}`,
      },
      en: {
        nav: 'Updates', img: 'mushroom', h1: 'What’s new in the game',
        title: 'Journey of Worlds updates: what’s new in the game',
        desc: 'The Journey of Worlds update log: new resources and lands, boss fights, pets, armour, the look workshop, the map and fixes.',
        lead: 'The game changes often. These are the changes you will notice most.',
        body: () => `
${day('2026-12-30', '30 December 2026', ['Nearby animals, players and vehicles are now drawn in one piece instead of part by part, which leaves more headroom in crowded places. Everything looks the same.', 'Fixed: the game froze when you took out or put away an item, and the hero lost their hands.', 'Glare from headlights and lamps no longer shines through animals, vehicles and objects.', 'Taking out an item for the first time no longer stops the game: its colours are prepared in the background.', 'The first visit is smooth now: the menu no longer freezes while the graphics card prepares the colours of the world.', 'The map and mini-map show all your vehicles, even far away, and can guide you to them.', 'The bicycle now leans into turns together with its wheels and no longer gets stuck by trees, on steep hills or in water.', 'Drifting lasts again for as long as you hold the handbrake with gas and steering. Phones now have a Drift button.', 'New building camera: a view over the shoulder with the aim in the centre, and you can look up. The mouse turns the view at once, and on phones the frame follows the camera. The old way is still in the settings.'])}
${day('2026-12-29', '29 December 2026', ['Near large builds the game does less work, and shadows of animals behind you are no longer drawn for nothing. The speed test shows when the phone has slowed its processor down. Buttons no longer overlap the bottom panel when you have pets with you.', 'The game loads faster and uses less data, which helps most on mobile. Distant animals are drawn more simply, and building at night and fast driving run more evenly.', 'Graphics settings now have an FPS limit, floating sharpness (off until you turn it on) and a Speed test: in 20 seconds it shows what slows the game down on your device.', 'The game runs lighter: frames are computed noticeably faster and there are fewer hitches on the move. Land and forest ahead are prepared in a separate thread, and distant trees, houses and cars are drawn simplified. The graphics library is updated.', 'New car physics: weight shifts between the wheels, a drift starts with the handbrake and is held with the throttle, tyres grip road, grass and snow differently.', 'Cars are solid: neither people nor animals can walk through them, and you can stand and ride on the roof. Cars push each other.', 'A car knocks people and animals over: they fly, roll and get up on their own. It never finishes a player off.', 'Headlights, flashlights and street lamps cause lens glare when they shine into the camera. You can turn it off in the graphics settings.', 'Tuning parts no longer clip into each other or hide inside the body.', 'The garage: deep tuning for six cars. Bumpers, skirts, arches, hoods, roofs, spoilers, exhausts, headlights, rims, roof ornaments, your own paint with patterns and stickers, and sliders for the body shape. Turn the car around and try everything on for free.', 'The ground levels itself under buildings: it rises or sinks a little and blends smoothly into the land around. Existing houses now sit flat too.', 'Snow only falls in the snowy mountains and the ice land.'])}
${day('2026-12-28', '28 December 2026', ['A roomier world: shards lie further from town, and a day lasts 24 minutes.', 'All fifteen lands have resources of their own, a forge, armour and weather to prepare for.', 'Eight skill branches: miner, fighter, traveller, farmer and cook, mechanic, builder, friend of animals, fisher.', 'Pets have moods, characters and jobs.', 'Fights with guardians now have three stages and open with a scene.', 'New places: large caves, ancient cities, sunken ships and sky islands.', 'A laboratory with potions and runes, a greenhouse, cargo runs and hand-to-hand trading.', 'Animals walk properly: they bend their legs, step on stairs and lean into turns.', 'New sounds of nature and towns.'])}
<section class="solo">${pic('boss', 'A fight with Goose the Lawless, guardian of the meadows')}</section>
${day('2026-12-24', '24 December 2026', ['New combat: combos, blocks, dodges and heavy blows.', 'The look workshop: design a skin or an outfit and sell it to other players.', 'A full-screen map with search and a list of places.', 'New hero models and twelve new looks.', 'Tall trees that fall beautifully, and dozens of emotes.', 'A game trailer.'])}
${day('2026-12-23', '23 December 2026', ['The source code is open on <a href="https://github.com/bettabender/journey-of-worlds">GitHub</a>.'])}`,
      },
    },
  };
};
