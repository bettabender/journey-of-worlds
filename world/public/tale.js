// ================= жители краёв, генералы Скукотеня и глава «Легенды» =================
// Данные общие для сервера и игры, ниже — то, что видно игроку.
// Дела: gather — собрать, dance — станцевать, light — зажечь и отстоять, camp — разогнать лагерь, mini — мини-босс, run — донести на время.
(root => {
  const TALES = {
    meadow: { n: 'Тётя Клава', ic: '🥛', c: [0xff8fa8, 0x4a6ad8, 0xffffff], hi: ['Ой, гости! Я Тётя Клава. Это мой луг. Был мой, пока Гусь не объявил его республикой.', 'Алтарь он усыпил и велел никого не пускать. Поможешь мне с тремя делами — и камень проснётся.'],
      st: [{ t: 'gather', n: 4, ic: '🪶', nm: 'Гусиное перо', go: 'Собери гусиные перья', ok: 'Перья что надо! На одном даже подписано: «моё».' }, { t: 'dance', n: 3, ic: '🌼', nm: 'Скучная ромашка', go: 'Станцуй у завядших ромашек', ok: 'Расцвели! Одна даже покраснела.' }, { t: 'camp', n: 4, go: 'Разгони зевак: они усыпляют коров', ok: 'Коровы проснулись. Требуют завтрак.' }],
      end: ['Луг снова гудит! Алтарь тебя слышит — подходи и начинай испытание.', 'А Зинаида моя куда-то ушла. Как раз первое дело для сыщика.'] },
    autumn: { n: 'Дед Жёлудь', ic: '🌰', c: [0xb8683a, 0x5a4632, 0x7a4a22], hi: ['Тихо! Слышишь? Вот и я не слышу. Лес молчит с тех пор, как пришла скука.', 'Пни раньше пели хором. Давай разбудим лес, а там и алтарь подтянется.'],
      st: [{ t: 'gather', n: 4, ic: '🌰', nm: 'Золотой жёлудь', go: 'Найди золотые жёлуди', ok: 'Звенят! Это камертоны. Дедовский способ.' }, { t: 'light', n: 3, ic: '🏮', nm: 'Старый фонарь', go: 'Зажги фонари и не дай их задуть', ok: 'Светло, как в детстве. То есть тускло, но приятно.' }, { t: 'mini', n: 1, boss: 'Зевала Листопад', go: 'Прогони Зевалу Листопада', ok: 'Ушёл. И листья за собой не убрал.' }],
      end: ['Слышишь? Распеваются! Алтарь готов, пни на месте. Не фальшивь.'] },
    snow: { n: 'Полярник Гоша', ic: '🧣', c: [0xff7a2a, 0x2a4a7a, 0xffffff], hi: ['Стой! Дыши медленно. Воздух тут дорогой, его везут издалека.', 'Йети выключил отопление. Во всём крае. Поможешь согреть перевал?'],
      st: [{ t: 'light', n: 3, ic: '🔥', nm: 'Сигнальный костёр', go: 'Разожги костры и отстой их', ok: 'Горят! Уже минус тридцать девять. Почти пляж.' }, { t: 'run', n: 1, ic: '🫖', nm: 'Горячий чай', to: 'Замёрзший метеоролог', go: 'Донеси чай, пока не остыл', ok: 'Он выпил и сказал прогноз: «Буль». Ждём оттепель.' }, { t: 'camp', n: 5, go: 'Разгони зевак у перевала', ok: 'Перевал свободен. Санки тоже.' }],
      end: ['Теперь колокол наверху услышит весь край. Лезь осторожно, внизу мягко.'] },
    desert: { n: 'Инна Песчаная', ic: '🏺', c: [0xd8b87a, 0x7a5a3a, 0xc8a05a], hi: ['Не наступите! Это восемнадцатый век. Или обед. Ещё выясняю.', 'Я археолог. Пирамиду нашла, вход нашла, смелость — нет. Предлагаю сотрудничество.'],
      st: [{ t: 'gather', n: 5, ic: '🏺', nm: 'Черепок', go: 'Собери черепки древней вазы', ok: 'Сложились! На вазе написано: «Не будить». Полезно.' }, { t: 'camp', n: 5, go: 'Прогони зевак с раскопа', ok: 'Они три дня копали не туда. Мне их почти жаль.' }, { t: 'mini', n: 1, boss: 'Зевала Сухой Закон', go: 'Победи Зевалу Сухого Закона', ok: 'Рассыпался. Подмету и внесу в каталог.' }],
      end: ['Вход открыт! Огонь в полу вспыхивает по очереди. Я проверила. Шляпой.'] },
    candy: { n: 'Кондитер Пончик', ic: '🍩', c: [0xffffff, 0xff8fc8, 0xffffff], hi: ['Не ешь дорогу! Все её едят, а мне потом заново глазировать.', 'Король Кариес отменил праздники. Вернём сладкую жизнь?'],
      st: [{ t: 'run', n: 1, ic: '🎂', nm: 'Торт на праздник', to: 'Именинник Ириска', go: 'Довези торт, пока не растаял', ok: 'Именинник плачет от счастья. Или от свечек. Их было триста.' }, { t: 'gather', n: 5, ic: '🍬', nm: 'Летучая карамелька', go: 'Поймай разлетевшиеся карамельки', ok: 'Все на месте. Одну кто-то надкусил, но я не смотрю.' }, { t: 'dance', n: 3, ic: '🍭', nm: 'Унылый леденец', go: 'Развесели леденцы танцем', ok: 'Закрутились! Теперь это карусель.' }],
      end: ['Трасса готова, ворота покрашены. Гонять можно. Облизывать ворота — нет.'] },
    sakura: { n: 'Садовница Юми', ic: '🌸', c: [0xffa8d4, 0x7a4a8a, 0xff8fb8], hi: ['Тише. Деревья спят уже второй месяц. Обычно весной они громче.', 'Скука дошла и до сада. Помоги мне, путник, и кот-самурай с тобой поговорит.'],
      st: [{ t: 'dance', n: 3, ic: '🌳', nm: 'Спящее дерево', go: 'Разбуди деревья танцем', ok: 'Проснулись! Одно спросило, который год.' }, { t: 'gather', n: 5, ic: '📜', nm: 'Свиток с хокку', go: 'Собери свитки с хокку', ok: '«Ветер. Лепесток. Кто-то наступил на кота». Классика.' }, { t: 'mini', n: 1, boss: 'Зевала Тихий Лепесток', go: 'Победи Зевалу Тихого Лепестка', ok: 'Красиво упал. Но всё равно упал.' }],
      end: ['Сад готов к танцу. Собери лепестки, пока ветер не передумал.'] },
    jungle: { n: 'Стажёр Маракуйя', ic: '🥥', c: [0x5ab86a, 0x3a3a4a, 0xffe08a], hi: ['Здравствуйте! Вы на собеседование? Нет? Счастливый человек.', 'Директор Петрович ввёл планёрки. По шесть в день. Помогите сорвать хотя бы одну!'],
      st: [{ t: 'gather', n: 5, ic: '📄', nm: 'Пропавший отчёт', go: 'Собери отчёты по кустам', ok: 'Тут всё про бананы. Сто сорок страниц.' }, { t: 'camp', n: 6, go: 'Разгони зевак на совещании', ok: 'Совещание окончено. Впервые вовремя!' }, { t: 'run', n: 1, ic: '📠', nm: 'Приказ об отпуске', to: 'Бухгалтер Лиана', go: 'Отнеси приказ, пока не передумали', ok: 'Подписала! Я в отпуске! Помашу вам с пальмы.' }],
      end: ['Алтарь снял табличку «Обед». Можно заходить. Без галстука.'] },
    volcano: { n: 'Кочегар Пепел', ic: '🔥', c: [0x4a4a52, 0x2a2a30, 0xffb02a], hi: ['О, живой! И не жареный. Редкость в наших краях.', 'Вулкан остывает от скуки. Ещё неделя — и откроют каток. Надо раскочегарить!'],
      st: [{ t: 'light', n: 4, ic: '🔥', nm: 'Жаровня', go: 'Разожги жаровни и отстой их', ok: 'Припекает! Вот теперь по-домашнему.' }, { t: 'mini', n: 1, boss: 'Зевала Тёплый Чай', go: 'Победи Зевалу Тёплого Чая', ok: 'Испарился. С бульканьем.' }, { t: 'gather', n: 5, ic: '🌶️', nm: 'Огненный перчик', go: 'Собери огненные перчики', ok: 'Шеф Магмыч оценит. Рыдать будет.' }],
      end: ['Вулкан рычит, шеф точит вилку. Алтарь ждёт. Уворачивайся.'] },
    mushroom: { n: 'Травница Опёнка', ic: '🍄', c: [0xd8c0a0, 0x8a5a3a, 0xe03a3a], hi: ['Здравствуй, высокий гриб! А, ты человек. Бывает.', 'Мои грибы перестали болтать. Тишина такая, что я слышу собственные мысли. Ужас!'],
      st: [{ t: 'gather', n: 6, ic: '🍄', nm: 'Говорящий гриб', go: 'Найди болтливые грибы', ok: 'Уже спорят! Как же хорошо.' }, { t: 'dance', n: 4, ic: '💫', nm: 'Ведьмин круг', go: 'Станцуй в грибных кругах', ok: 'Круги закружились. Я тоже. Сяду.' }, { t: 'camp', n: 6, go: 'Прогони зевак с поляны', ok: 'Ушли, зевая. Грибы хохочут вслед.' }],
      end: ['Шляпки снова пружинят! Прыгай за звёздами. Приземляйся мягко.'] },
    ice: { n: 'Рыбак Кузьмич', ic: '🎣', c: [0x3a5a8a, 0x4a4a42, 0x5a4632], hi: ['Тсс! Рыбу распугаешь. Хотя какая рыба, она от скуки сама на берег вышла.', 'Сэр Морж перекрыл дворец и требует рыбный налог. Подсобишь старику?'],
      st: [{ t: 'light', n: 3, ic: '🏮', nm: 'Лунка с фонарём', go: 'Зажги фонари у лунок и отстой', ok: 'Рыба пошла на свет. Очередь стоит, номера пишут.' }, { t: 'run', n: 1, ic: '🐟', nm: 'Живая рыба', to: 'Пингвин-сборщик', go: 'Отнеси рыбу, пока она не уснула', ok: 'Налог уплачен. Рыба передаёт привет.' }, { t: 'mini', n: 1, boss: 'Зевала Сугроб', go: 'Победи Зевалу Сугроба', ok: 'Растаял. Лужа, а не Зевала.' }],
      end: ['Дворец открыт. Там скользко, темно и дует. В общем, как дома.'] },
    crystal: { n: 'Геолог Друза', ic: '💎', c: [0x8a6ad8, 0x3a3a5a, 0xffd23a], hi: ['Осторожно, минерал! А вы кто? Тоже минерал? Нет? Жаль.', 'Кристаллы погасли. Без них Голем не проснётся, а без Голема алтарь — просто табуретка.'],
      st: [{ t: 'gather', n: 5, ic: '🔮', nm: 'Поющий осколок', go: 'Собери поющие осколки', ok: 'Ля-минор! Моя любимая порода.' }, { t: 'light', n: 4, ic: '💡', nm: 'Кристальный маяк', go: 'Зажги маяки и отстой их', ok: 'Сияет! Видно даже из космоса. Космос доволен.' }, { t: 'camp', n: 6, go: 'Прогони зевак из рощи', ok: 'Ушли. Один унёс камень. Ладно, у меня ещё миллион.' }],
      end: ['Роща поёт. Зажги гирлянду у алтаря — и держись, Гранёныч тяжёлый.'] },
    swamp: { n: 'Ведьма Тина', ic: '🧪', c: [0x4a7a4a, 0x3a2a4a, 0x2a1a3a], hi: ['Заходи, не бойся. Бойся не там, где ведьма, а там, где скучно.', 'Барон велел всем сидеть и молчать. Мой котёл обиделся и не кипит. Сварим веселье?'],
      st: [{ t: 'gather', n: 6, ic: '🥒', nm: 'Болотный огурец', go: 'Собери болотные огурцы', ok: 'Хрустят и ругаются. Самые свежие.' }, { t: 'mini', n: 1, boss: 'Зевала Кисель', go: 'Победи Зевалу Киселя', ok: 'В котёл его. Шучу. Хотя…' }, { t: 'dance', n: 3, ic: '🐸', nm: 'Грустная кочка', go: 'Развесели кочки танцем', ok: 'Квакают в ритм! Почти оркестр.' }],
      end: ['Огонёк вернулся! Иди за ним и не отставай, он обидчивый.'] },
    canyon: { n: 'Почтальон Лассо', ic: '🤠', c: [0xc8783a, 0x3a4a7a, 0x8a5a32], hi: ['Привет, незнакомец. Письмо не возьмёшь? А два? А мешок?', 'Дороги перекрыл Сонный Билл. Почта стоит, люди ждут, я потею.'],
      st: [{ t: 'run', n: 1, ic: '✉️', nm: 'Срочное письмо', to: 'Золотоискатель Джо', go: 'Доставь письмо, пока оно срочное', ok: 'Там было написано: «Не торопись». Ну, бывает.' }, { t: 'camp', n: 6, go: 'Разгони засаду зевак', ok: 'Дорога чистая. Перекати-поле вернулось на работу.' }, { t: 'mini', n: 1, boss: 'Зевала Сонный Билл', go: 'Победи Зевалу Сонного Билла', ok: 'Последний патрон был зевок. Наш город спасён.' }],
      end: ['Ралли объявляю открытым! Ворота стоят, шериф злой. Всё как надо.'] },
    savanna: { n: 'Гид Зебриков', ic: '🦓', c: [0xf4f4f4, 0x2a2a34, 0xd8b87a], hi: ['Посмотрите направо: саванна. Налево: тоже саванна. Экскурсия окончена.', 'Раньше было веселее! Профессор Лев устроил экзамены, и все сбежали. Кроме меня. Я не нашёл выход.'],
      st: [{ t: 'gather', n: 5, ic: '🎫', nm: 'Билет на экзамен', go: 'Собери разлетевшиеся билеты', ok: 'Билет номер семь — счастливый. Остальные как повезёт.' }, { t: 'run', n: 1, ic: '📝', nm: 'Шпаргалка', to: 'Отличник Сурикат', go: 'Передай шпаргалку до звонка', ok: 'Он и так всё знал. Но жест оценил.' }, { t: 'camp', n: 7, go: 'Прогони зевак с задних парт', ok: 'Галёрка свободна. Садись ближе к окну.' }],
      end: ['Экзамен начинается. Дыши ровно и отвечай с умным видом.'] },
    lavender: { n: 'Пасечница Мёдовна', ic: '🐝', c: [0xc79aff, 0xf4e8c0, 0xffe08a], hi: ['Не маши руками, дружок. Они и так расстроены.', 'Инспектор Шмель обложил мёд налогом, и улья уснули. Без мёда и вайб не липнет. Поможешь?'],
      st: [{ t: 'dance', n: 4, ic: '🍯', nm: 'Сонный улей', go: 'Разбуди ульи танцем', ok: 'Жужжат! Ты танцуешь почти как пчела.' }, { t: 'light', n: 4, ic: '💨', nm: 'Дымарь', go: 'Разожги дымари и отстой их', ok: 'Дымок пошёл. Зеваки кашляют, пчёлы хлопают.' }, { t: 'mini', n: 1, boss: 'Зевала Тихий Час', go: 'Победи Зевалу Тихого Часа', ok: 'Час прошёл. Теперь громкий час!' }],
      end: ['Пчёлы готовы к работе. Донеси их до алтаря бережно. Они с характером.'] },
  };
  // генералы Скукотеня: где в сюжете, как зовут, что говорят до боя и после
  const GENS = {
    1: { b: 'g1', v: 16, n: 'Тысячная Овца', who: 'Генерал Дрёма', ic: '🐑', c: '#cfe0ff', isle: 'Башня Сна', hi: ['Девятьсот девяносто восемь… девятьсот девяносто девять… О. Гости.', 'Я генерал Дрёма. Все считают овец, чтобы уснуть. До тысячи никто не доживал. Ложитесь поудобнее.'], win: ['Бе-е… Кажется, я сама уснула. Впервые за триста лет.', 'Дальние края открыты. Только шёпотом, прошу вас. Шучу. Шумите.'], vibe: 'Пять осколков! Но дорогу в дальние края стережёт генерал Дрёма. Её Башня Сна висит прямо в небе. Я подниму.' },
    2: { b: 'g2', v: 17, n: 'Телевизор-Всевидящий', who: 'Генерал Залипай', ic: '📺', c: '#9adfff', isle: 'Башня Экранов', hi: ['Не переключайтесь! Сразу после рекламы — ваше поражение.', 'Я генерал Залипай. Ещё одна серия, и ещё одна… И вот уже зима. Садитесь ближе.'], win: ['Нет сигна… Подождите. А что это за окном? Оно объёмное!', 'Последние пять краёв без помех. Отключаюсь. Добровольно.'], vibe: 'Десять осколков! А последние пять краёв прикрыл генерал Залипай. Башня Экранов, видишь, мигает? Главное — не смотри в неё долго.' },
    3: { b: 'g3', v: 18, n: 'Понедельник', who: 'Генерал Будильник', ic: '📅', c: '#ff9a8a', isle: 'Башня Будней', hi: ['Восемь ноль-ноль. Вы опоздали. Все опаздывают.', 'Я — Понедельник. Меня не любят, но я прихожу. Последняя дверь к Скукотеню — моя. Распишитесь.'], win: ['Так это… конец смены? А что делают после смены?', 'Проходите к начальнику. И передайте: я беру отпуск. Стану Пятницей.'], vibe: 'Все пятнадцать! Осталась одна дверь, и её держит Понедельник. Да, он настоящий. Поднимемся, пока он не начался сам.' },
  };
  const D = { TALES, GENS }; if (typeof module !== 'undefined' && module.exports) { module.exports = D; return; } Object.assign(root, D);
  // ---------- то, что видит и делает игрок ----------
  root.Tale = env => {
    const { THREE, scene, part, lam, glow, makeHuman, squash, textSprite, E, talk, last, toast, banner, sfx, burst, tr, sTip, xnet, L: SL, prizeBox, lootTxt, mobs, xRow } = env, { sin, cos, hypot, max, min, PI } = Math;
    let tw = null, tl = { l: [], td: [], g: {}, need: 0, run: null, lg: 0, leg: 0 }, folk = {}, pts = new Map(), tows = [], lit = {}, tags = [], runEnd = 0, wasNeed = -1;
    const land = b => String(b).split('~')[0]; for (const k of Object.keys(TALES)) for (const n of [2, 3]) if (!k.includes('~')) TALES[k + '~' + n] = TALES[k];
    const st = b => tl.l.find(q => q.b === b), T = b => TALES[b], step = q => q && q.i <= 3 ? TALES[q.b].st[q.i - 1] : null, done = b => { const s = env.st(); b = land(b); return tl.td.includes(b) || s && (s.sh.includes(b) || s.tr.includes(b)); };
    const rm = o => { scene.remove(o); o.traverse(q => { if (q.isSprite) { q.material.map.dispose(); q.material.dispose(); } }); }, tall = (x, z) => env.W().ground(x, z);

    // шляпы и мелочи, чтобы каждого узнавали издалека
    const HAT = {
      meadow: (h, b, m) => { part(h, new THREE.SphereGeometry(.4, 12, 9, 0, 6.3, 0, 1.5), m, 0, .06, -.04); part(h, new THREE.ConeGeometry(.16, .3, 6), m, 0, -.24, -.3).rotation.x = 2.4; part(b, new THREE.BoxGeometry(.5, .62, .06), lam(0xffffff), 0, .68, .37); },
      autumn: (h, b, m) => { part(h, new THREE.SphereGeometry(.42, 12, 8, 0, 6.3, 0, 1.4), m, 0, .12, 0).scale.y = .8; part(h, new THREE.CylinderGeometry(.03, .04, .2, 6), m, 0, .52, 0); beard(h, 0xd8c8a8); },
      snow: (h, b, m) => { fur(h, 0x6a4a3a); part(b, new THREE.TorusGeometry(.24, .09, 7, 16), lam(0xe04a4a), 0, 1.16, 0).rotation.x = PI / 2; part(b, new THREE.BoxGeometry(.15, .5, .07), lam(0xe04a4a), .16, .88, .36); },
      desert: (h, b, m) => { brim(h, m, .6); part(b, new THREE.BoxGeometry(.06, .8, .05), lam(0x7a5a3a), 0, .8, .37).rotation.z = .7; },
      candy: (h, b, m) => { part(h, new THREE.CylinderGeometry(.27, .27, .24, 12), m, 0, .38, 0); for (let i = 0; i < 5; i++) part(h, new THREE.SphereGeometry(.2, 9, 7), m, cos(i * 1.257) * .17, .58, sin(i * 1.257) * .17); part(h, new THREE.BoxGeometry(.32, .06, .06), lam(0x5a3a2a), 0, -.1, .33); },
      sakura: (h, b, m) => { part(h, new THREE.ConeGeometry(.58, .32, 16), lam(0xe0c88a), 0, .38, 0); part(b, new THREE.BoxGeometry(.72, .16, .62), m, 0, .72, 0); },
      jungle: (h, b, m) => { glass(h); part(b, new THREE.BoxGeometry(.12, .5, .05), m, 0, .86, .37); part(h, new THREE.SphereGeometry(.37, 12, 8, 0, 6.3, 0, 1.2), lam(0x3a2a20), 0, .08, -.03); },
      volcano: (h, b, m) => { part(h, new THREE.SphereGeometry(.42, 12, 8, 0, 6.3, 0, 1.45), m, 0, .1, 0); part(h, new THREE.CylinderGeometry(.48, .48, .04, 14), m, 0, .14, 0); beard(h, 0x2a2430); },
      mushroom: (h, b, m) => { part(h, new THREE.SphereGeometry(.62, 14, 8, 0, 6.3, 0, 1.57), m, 0, .2, 0).scale.y = .75; for (let i = 0; i < 6; i++) part(h, new THREE.SphereGeometry(.085, 7, 5), lam(0xffffff), cos(i * 1.05) * .44, .48, sin(i * 1.05) * .44); },
      ice: (h, b, m) => { fur(h, 0x5a4632); beard(h, 0xe8e2d8); },
      crystal: (h, b, m) => { part(h, new THREE.SphereGeometry(.42, 12, 8, 0, 6.3, 0, 1.45), m, 0, .1, 0); part(h, new THREE.CylinderGeometry(.09, .11, .1, 10), glow(0xfff6c0), 0, .3, .38).rotation.x = PI / 2; glass(h); },
      swamp: (h, b, m) => { part(h, new THREE.CylinderGeometry(.62, .62, .04, 16), m, 0, .26, 0); part(h, new THREE.ConeGeometry(.34, .9, 12), m, 0, .7, 0).rotation.z = .14; part(h, new THREE.TorusGeometry(.32, .04, 6, 16), lam(0x9aff6a), 0, .32, 0).rotation.x = PI / 2; },
      canyon: (h, b, m) => { brim(h, m, .62); part(b, new THREE.BoxGeometry(.42, .36, .16), lam(0x7a5230), .42, .62, .1); beard(h, 0x6a4022, .55); },
      savanna: (h, b, m) => { brim(h, m, .52); for (const y of [.6, .78, .96]) part(b, new THREE.TorusGeometry(.31, .03, 6, 18), lam(0x1a1a22), 0, y, 0).rotation.x = PI / 2; },
      lavender: (h, b, m) => { brim(h, m, .62); const v = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .28, depthWrite: false }), q = part(h, new THREE.CylinderGeometry(.5, .46, .62, 14, 1, true), v, 0, -.06, 0); q.castShadow = false; },
    };
    const beard = (h, c, k = 1) => { const q = part(h, new THREE.SphereGeometry(.24, 10, 8), lam(c), 0, -.2, .17); q.scale.set(1.05, 1.2 * k, .6); }, fur = (h, c) => { part(h, new THREE.SphereGeometry(.44, 12, 8, 0, 6.3, 0, 1.5), lam(c), 0, .1, 0); for (const u of [-1, 1]) part(h, new THREE.SphereGeometry(.17, 8, 6), lam(c), u * .36, -.04, 0).scale.y = 1.5; }, glass = h => { for (const u of [-.14, .14]) part(h, new THREE.TorusGeometry(.1, .022, 6, 14), lam(0x2a2230), u, .05, .35); };
    const brim = (h, m, r) => { part(h, new THREE.CylinderGeometry(r, r, .045, 16), m, 0, .24, 0); part(h, new THREE.CylinderGeometry(.27, .32, .28, 12), m, 0, .38, 0); };
    const person = (c, key, ex, name) => { const o = makeHuman([0xf2c8a0, 0xd8a078, 0xf4d4b4, 0xa87048][key.length % 4], c[0], c[1], 0x2a1240, ex); squash(o, key); const n = textSprite(name, { size: 26 }); n.position.y = 2.45; o.g.add(n); return o; };

    function clear() { for (const b in folk) rm(folk[b].g); folk = {}; for (const q of pts.values()) rm(q.g); pts.clear(); for (const g of tows.splice(0)) rm(g); }
    function build() {
      clear(); if (!tw || !env.W()) return;
      for (const b in tw.folk) { const [x, z] = tw.folk[b], D = TALES[b], o = person(D.c, 'tale_' + land(b), (h, t) => HAT[land(b)](h, t, lam(D.c[2])), D.ic + ' ' + tr(D.n)); o.g.position.set(x, tall(x, z), z); o.mark = textSprite('!', { size: 46, bg: 'rgba(255,193,60,.95)', fg: '#2a1240' }); o.mark.position.y = 3.05; o.g.add(o.mark); scene.add(o.g); folk[b] = o; }
      for (const k of tw.tow) tows.push(tower(k)); marks();
    }
    function tower(k) { // низ башни, облака, знак генерала и кольцо вниз
      const g = new THREE.Group(), G = GENS[k.n], rk = lam([0x6a7ab0, 0x34384a, 0x8a5a52][k.n - 1]), gl = glow(parseInt(G.c.slice(1), 16)); g.position.set(k.x, k.y, k.z);
      for (let i = 0; i < 18; i++) { const a = i * 2.4, r = Math.sqrt(i / 18) * 11.5, h = (14 - r) * (.8 + (i * 7 % 5) * .1), q = part(g, new THREE.ConeGeometry(3.3, h, 6), rk, cos(a) * r, -1.2 - h / 2, sin(a) * r); q.rotation.set(PI, i, 0); q.castShadow = false; }
      for (const [a, r, s] of [[.4, 15, 2.8], [2.1, 15.5, 3.2], [3.6, 15, 2.5], [5.2, 16, 3]]) { const c = part(g, new THREE.SphereGeometry(s, 10, 8), glow(k.n === 2 ? 0xbfd0e8 : 0xffffff), cos(a) * r, -2.8, sin(a) * r); c.scale.y = .5; c.castShadow = false; }
      const top = new THREE.Group(); top.position.set(0, 6.5, -13); g.add(top); g.top = top;
      if (k.n === 1) { const m = part(top, new THREE.TorusGeometry(1.7, .55, 10, 26, 4.1), gl, 0, 0, 0); m.rotation.z = 2.6; } if (k.n === 2) { part(top, new THREE.BoxGeometry(4.2, 2.6, .5), lam(0x20222c), 0, 0, 0); part(top, new THREE.BoxGeometry(3.7, 2.1, .1), gl, 0, 0, .25); part(top, new THREE.SphereGeometry(.7, 14, 10), lam(0x1a1a22), 0, 0, .3).scale.z = .2; }
      if (k.n === 3) { part(top, new THREE.CylinderGeometry(1.9, 1.9, .4, 24), lam(0xe04a4a), 0, 0, 0).rotation.x = PI / 2; part(top, new THREE.CylinderGeometry(1.6, 1.6, .1, 24), glow(0xfff4e0), 0, 0, .2).rotation.x = PI / 2; part(top, new THREE.BoxGeometry(.14, 1.2, .06), lam(0x2a2230), 0, .5, .3); part(top, new THREE.BoxGeometry(.9, .14, .06), lam(0x2a2230), -.4, 0, .3); }
      const p = part(g, new THREE.TorusGeometry(1.5, .16, 9, 30), glow(0x7af0ff), 0, 1.7, 13.4), t = textSprite(tr('Вниз, к костру'), { size: 26 }); p.castShadow = false; t.position.set(0, 3.9, 13.4); g.add(t); const s = textSprite(G.ic + ' ' + tr(G.isle), { size: 34 }); s.position.set(0, 9.6, -13); g.add(s); scene.add(g); return g;
    }
    // ---------- метки дел ----------
    const beamG = new THREE.CylinderGeometry(.16, .3, 10, 10, 1, true), beamM = new THREE.MeshBasicMaterial({ color: 0xffd86a, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending });
    function mark(q, D, j) {
      const g = new THREE.Group(), [x, z] = q.p[j], t = D.t; g.position.set(x, tall(x, z), z); const ring = (r, c) => { const m = part(g, new THREE.TorusGeometry(r, .06, 6, 40), glow(c), 0, .1, 0); m.rotation.x = PI / 2; m.castShadow = false; return m; };
      const icon = (ic, y, s = 62) => { const e = textSprite(ic, { size: s, bg: 'rgba(0,0,0,0)', pad: 8 }); e.position.y = y; g.add(e); g.ic = e; g.iy = y; };
      const bm = new THREE.Mesh(beamG, beamM); bm.position.y = 5; g.add(bm); g.beam = bm;
      if (t === 'gather') { icon(D.ic, 1.1, 74); ring(.55, 0xffe08a); }
      if (t === 'dance') { icon(D.ic, 1.5, 96); g.ring = ring(3.4, 0xff8fc8); }
      if (t === 'light') { part(g, new THREE.CylinderGeometry(.5, .34, .55, 10), lam(0x6a6470), 0, .5, 0); part(g, new THREE.CylinderGeometry(.14, .4, .3, 8), lam(0x4a4450), 0, .14, 0); const f = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = part(f, new THREE.ConeGeometry(.24 - i * .03, 1 + i * .15, 7), glow(i % 2 ? 0xffc93c : 0xff7a2a), cos(i * 1.6) * .16, .5, sin(i * 1.6) * .16); m.castShadow = false; } f.position.y = .75; f.visible = false; g.add(f); g.fire = f; ring(7, 0xffb04a); g.ring = null; icon(D.ic, 2.5); }
      if (t === 'camp' || t === 'mini') { part(g, new THREE.CylinderGeometry(.06, .06, 3.4, 7), lam(0x5a4632), 0, 1.7, 0); g.flag = part(g, new THREE.BoxGeometry(1.3, .8, .05), lam(t === 'mini' ? 0x5a4a7a : 0x8a8a96), .68, 2.9, 0); icon(t === 'mini' ? '😴' : '🥱', 4.1); }
      if (t === 'run') { if (!j) { part(g, new THREE.BoxGeometry(.8, .5, .6), lam(0xb8854a), 0, .25, 0); icon(D.ic, 1.2); ring(.8, 0xffe08a); } else { const o = person([0x6a9ad8, 0x4a4a5a], 'tale_to' + land(q.b), null, tr(D.to)); g.add(o.g); g.hum = o; const n = textSprite(D.ic, { size: 46, bg: 'rgba(255,193,60,.95)' }); n.position.y = 3.05; o.g.add(n); } }
      return g;
    }
    function marks() {
      if (!tw || !env.W()) return; const keep = new Set();
      for (const q of tl.l) { const D = step(q); if (!D) continue; q.p.forEach((p, j) => { if (q.d.includes(j)) return; const k = q.b + '|' + q.i + '|' + j; keep.add(k); if (!pts.has(k)) { const g = mark(q, D, j); scene.add(g); pts.set(k, { g, b: q.b, j, D, x: p[0], z: p[1] }); } }); }
      for (const [k, q] of pts) if (!keep.has(k)) { rm(q.g); pts.delete(k); }
      for (const b in folk) { const q = st(b), s = env.st(); folk[b].mark.visible = !!s && !done(b) && (!q || q.i > 3) && s.c >= (env.far(b) ? 3 : 2); }
    }
    function tick(dt, now) {
      if (!tw) return; const p = env.me().g.position;
      for (const b in folk) { const o = folk[b], g = o.g, dx = p.x - g.position.x, dz = p.z - g.position.z, d = hypot(dx, dz); g.visible = d < 110; if (d > 40) continue; const a = Math.atan2(dx, dz); if (d < 12) g.rotation.y += Math.atan2(sin(a - g.rotation.y), cos(a - g.rotation.y)) * min(1, dt * 5); const w = d < 12 && o.mark.visible; o.arms[1].rotation.x += ((w ? -2.6 + sin(now / 160) * .35 : sin(now / 900) * .1) - o.arms[1].rotation.x) * min(1, dt * 7); o.arms[1].rotation.z = w ? .3 : 0; o.head.rotation.x = sin(now / 1100) * .06; o.body.position.y = Math.abs(sin(now / 800)) * .03; o.mark.position.y = 3.05 + sin(now / 260) * .08; }
      for (const q of pts.values()) { const g = q.g, d = hypot(p.x - q.x, p.z - q.z); g.visible = d < 130; if (d > 130) continue; g.beam.visible = d > 5; if (g.ic) g.ic.position.y = g.iy + sin(now / 350 + q.j) * .14; if (g.ring) g.ring.scale.setScalar(1 + sin(now / 300) * .03); if (g.flag) g.flag.rotation.y = sin(now / 420) * .25; if (g.hum) { g.hum.g.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); g.hum.arms[1].rotation.x = -2.6 + sin(now / 160) * .35; } if (g.fire) { const u = lit[q.b + q.j]; g.fire.visible = u > 0; if (u > 0) g.fire.scale.set(.5 + u * .7, (.4 + u) * (1 + sin(now / 60) * .1), .5 + u * .7); } }
      for (const g of tows) { const d = hypot(p.x - g.position.x, p.z - g.position.z); g.visible = d < 260; g.top.position.y = 6.5 + sin(now / 1200) * .25; g.top.rotation.y = sin(now / 1700) * .15; }
      for (let i = tags.length - 1; i >= 0; i--) { const t = tags[i], o = mobs.get(t.id); if (!o) { if (now > t.t) tags.splice(i, 1); continue; } const n = textSprite('😴 ' + tr(t.n), { size: 30, bg: 'rgba(90,40,120,.85)' }); n.position.y = 3; o.g.add(n); tags.splice(i, 1); }
    }

    // ---------- сообщения сервера ----------
    const G = n => GENS[n];
    function msg(m) {
      if (m.k === 'tfolk') { tw = m; build(); return true; }
      if (m.k === 'tl') { tl = m; runEnd = m.run ? performance.now() + m.run.end : 0; marks(); if (wasNeed === 0 && m.need) setTimeout(() => toast(G(m.need).ic + ' ' + tr('Дальше путь закрыл генерал Скукотеня. Поговори с Дядей Вайбом')), 9000); wasNeed = m.need; env.redraw(); return true; }
      if (m.k === 'tsay') {
        const D = T(m.b), q = st(m.b); sfx('pop'); if (m.w === 'hi') return say(D, D.hi.concat(() => task(m.b, 1))); if (m.w === 'go') return say(D, [() => task(m.b, m.i)]);
        if (m.w === 'end') { sfx('fanfare'); return say(D, D.end.concat(() => [E('p', '', 'Держи за труды:'), E('p', 'tgoal', lootTxt(m.l) + ' · +3 ✦')])); }
        return say(D, [m.w === 'early' ? 'Рано тебе сюда, дружок. Алтарь пока и головы не поднимет. Дядя Вайб подскажет, с чего начать.' : 'Заходи ещё! Тебе тут всегда рады.']);
      }
      if (m.k === 'tok') { const D = T(m.b).st[m.i - 1]; burst(m.x, tall(m.x, m.z) + 1.2, m.z, { n: 22, sp: 3, up: 5 }); if (!m.full) { sfx('gem'); toast((D.ic || '🥱') + ' ' + tr(D.nm || D.go) + ': ' + m.n + ' / ' + m.m); return true; } sfx('fanfare'); banner(tr('Дело сделано!'), tr(D.ok)); return true; }
      if (m.k === 'trun') { const D = step(st(m.b)); sfx('fanfare'); if (D) banner(tr(D.nm), tr(D.go) + ' · ' + Math.round(m.ms / 1000) + ' ' + tr('с')); return true; }
      if (m.k === 'tfail') { sfx('dull'); toast('⏱ ' + tr('Не успел! Возьми посылку ещё раз')); return true; }
      if (m.k === 'tlit') { const k = m.b + m.j; if (m.u < 0) { lit[k] = 0; sfx('dull'); toast(tr('Погасло! Стой рядом, пока не разгорится')); return true; } if (!m.u) { sfx('whoosh'); banner(tr('Держи огонь!'), tr('Не отходи, пока пламя не разгорится')); } lit[k] = max(.05, m.u); return true; }
      if (m.k === 'tmini') { tags.push({ id: m.id, n: T(m.b).st[m.i - 1].boss, t: performance.now() + 6000 }); sfx('dull'); banner(tr(T(m.b).st[m.i - 1].boss), tr('Красный круг — отбегай')); return true; }
      if (m.k === 'tneed') { if (m.n) return talk('Алтарь', G(m.n).ic, [tr('Алтарь молчит: его глушит') + ' ' + tr(G(m.n).who) + '. ' + tr('Поговори с Дядей Вайбом у костра, он поднимет тебя на башню.')]), true; const D = T(m.b); sfx('dull'); return talk('Алтарь', D.ic, [tr('Камень спит. Его разбудит местный житель') + ': ' + tr(D.n) + '. ' + tr('Он стоит рядом, помоги ему с делами.')]), true; }
      if (m.k === 'tgen') { env.shut(); sfx('levelup'); if (m.n === 4) { banner(tr('Небесный остров'), tr('Последняя дверь «Легенд»')); setTimeout(() => talk('Скукотень', '🌫️', ['Опять вы. Я только начал учиться веселиться…', 'Ладно. Последний раз. Покажите, как это делается!'], null, true), 2200); return true; } const g = G(m.n); banner(tr(g.isle), tr(g.who)); if (!m.rush) setTimeout(() => { if (!env.left()) talk(g.who, g.ic, g.hi, null, true); }, 2200); return true; }
      if (m.k === 'tgwin') { const g = G(m.n), f = () => { sfx('fanfare'); if (m.rush) return banner(tr(g.who) + ' — ' + tr('повержен'), tr('Отдышись. Сейчас следующая дверь')); banner(tr('Генерал повержен!'), '+' + m.g + ' ✦'); setTimeout(() => talk(g.who, g.ic, g.win.concat(m.w ? () => [E('p', '', 'Трофей генерала:'), prizeBox(m.w)] : [])), 1500); }; setTimeout(f, env.left() + 250); return true; }
      if (m.k === 'tleg') { setTimeout(() => { sfx('fanfare'); banner(tr('Легенда!'), '+' + m.g + ' ✦'); setTimeout(() => talk('Дядя Вайб', '🧔', (m.first ? ['Три генерала и сам Скукотень. За один поход. Я триста лет смотрю за этим костром — такого не видел.', 'Знаешь, что самое странное? Они теперь ходят ко мне по средам. Овца считает гостей, Телевизор молчит, Понедельник приносит пироги.', 'Мир был серым, потому что никто не приходил. А теперь тут шумно, как и должно быть. Спасибо, легенда.'] : ['Снова всех? Ты их так скоро перевоспитаешь.']).concat(m.w ? () => [E('p', '', 'Награда этого месяца:'), prizeBox(m.w)] : [])), 1500); }, env.left() + 250); return true; }
      return false;
    }
    const say = (D, pages) => { talk(D.n, D.ic, pages); return true; };
    const HOW = { gather: 'Подойди и нажми E у каждой находки', dance: 'Встань в круг и танцуй (O)', light: 'Зажги (E) и стой рядом. Зеваки прибегут мешать', camp: 'Победи всех зевак в лагере', mini: 'Он большой и сонный. Уворачивайся от красного круга', run: 'Возьми посылку (E) и беги. Можно верхом или за рулём' };
    function task(b, i) { const D = T(b).st[i - 1]; return [E('p', '', tr('Дело') + ' ' + i + ' / 3'), E('p', 'tgoal', (D.ic || (D.t === 'mini' ? '😴' : '🥱')) + ' ' + tr(D.go)), E('p', 'xhint', sTip(HOW[D.t]))]; }

    // ---------- E, цель, карта, книга ----------
    function cands(add, p) {
      if (!tw) return; for (const b in tw.folk) { const [x, z] = tw.folk[b]; if (Math.abs(p.y - folk[b]?.g.position.y) < 4) add('folk', x, z, 3.2, tr(T(b).n), { b }); }
      for (const q of pts.values()) if ((q.D.t === 'gather' || q.D.t === 'light' && !(lit[q.b + q.j] > 0) || q.D.t === 'run' && !q.j && !tl.run) && Math.abs(p.y - q.g.position.y) < 4) add('tp', q.x, q.z, 3.2, tr(q.D.nm).toLowerCase(), { b: q.b, i: q.j });
      for (const k of tw.tow) if (Math.abs(p.y - k.y) < 6) add('down', k.x, k.z + 13.4, 3.4, tr('кольцо вниз'), { b: 'g' + k.n });
    }
    function use(o) { if (o.ty === 'folk') { xnet('tt', { b: o.b }); return true; } if (o.ty === 'tp') { xnet('ta', { b: o.b, i: o.i }); return true; } return false; }
    const near = (q, p) => q.p.map((c, j) => [hypot(c[0] - p.x, c[1] - p.z), c, j]).filter(c => !q.d.includes(c[2])).sort((a, b) => a[0] - b[0])[0];
    function urgent(p) { // посылка важнее всего, потом генерал
      if (tl.run) { const q = st(tl.run.b), D = step(q); if (D) return [tr(D.nm) + ' · ⏱ ' + max(0, Math.ceil((runEnd - performance.now()) / 1000)) + ' ' + tr('с'), tr('Кому') + ': ' + tr(D.to), q.p[1]]; }
      if (tw) for (const k of tw.tow) if (Math.abs(p.y - k.y) < 6 && hypot(p.x - k.x, p.z - k.z) < 18) return [tr(G(k.n).isle), 'Голубое кольцо вернёт к костру', [k.x, k.z + 13.4]];
      if (tl.need) return [tr(G(tl.need).who), 'Дядя Вайб поднимет на башню', env.npc()]; return null;
    }
    function active(p) { const l = tl.l.filter(q => !done(q.b)).map(q => { const s = env.site(q.b); return [s ? hypot(s.ax - p.x, s.az - p.z) : 1e9, q.b]; }).sort((a, b) => a[0] - b[0])[0]; return l && l[0] < 220 ? l[1] : null; }
    function goal(b, p) {
      if (!tw || !b || done(b)) return null; const q = st(b), D = T(b), f = tw.folk[b]; if (!q) return [tr('Найди жителя'), D.ic + ' ' + tr(D.n), f]; if (q.i > 3) return [tr('Все дела сделаны'), tr('Вернись') + ': ' + D.ic + ' ' + tr(D.n), f];
      const S = step(q), n = near(q, p), many = S.n > 1 && S.t !== 'camp'; if (!n) return null; const u = lit[b + n[2]], how = S.t === 'light' && u > 0 ? tr('Держись рядом') + ' · ' + Math.round(u * 100) + '%' : n[0] < 16 ? sTip(HOW[S.t]) : tr('Дело') + ' ' + q.i + ' / 3 · ' + tr(D.n);
      return [tr(S.go) + (many ? ' · ' + q.d.length + ' / ' + S.n : ''), how, S.t === 'run' ? q.p[0] : n[1]];
    }
    function map(g, toPx, d) {
      if (!tw) return; const s = env.st(); g.font = 11 * d + 'px system-ui'; for (const q of pts.values()) { const [x, y] = toPx(q.x, q.z); g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(x, y, 5 * d, 0, 7); g.fill(); g.fillStyle = '#2a1240'; g.font = 'bold ' + 8 * d + 'px system-ui'; g.fillText('!', x, y + d * .5); }
      g.font = 12 * d + 'px system-ui'; g.fillStyle = '#fff'; for (const b in tw.folk) if (folk[b]?.mark.visible) { const [x, y] = toPx(...tw.folk[b]); g.fillText(T(b).ic, x + 11 * d, y - 9 * d); } if (s && s.c >= 3) for (const k of tw.tow) if (tl.need === k.n || tl.g[k.n]) { const [x, y] = toPx(k.x, k.z); g.fillText(G(k.n).ic, x, y); }
    }
    const info = b => { const q = tl.l.find(q => land(q.b) === land(b)), D = T(b); return tr('Житель') + ': ' + D.ic + ' ' + tr(D.n) + ' · ' + (done(b) ? tr('дела сделаны') : q ? tr('дела') + ': ' + (q.i - 1) + ' / 3' : tr('ждёт помощи')); };
    const genRow = n => { const g = G(n); return xRow(g.ic, tr(g.who) + ' — ' + tr(g.n), tl.g[n] ? tl.g[n] === 2 ? 'Повержен. Можно вызвать снова у Дяди Вайба' : 'Путь открыт. Но сразиться можно: Дядя Вайб поднимет' : tl.need === n ? 'Ждёт на башне. Поговори с Дядей Вайбом' : ['', 'Откроется, когда соберёшь пять осколков', 'Откроется, когда соберёшь десять осколков', 'Откроется, когда соберёшь все осколки'][n]); };
    const legRow = () => xRow('👑', 'Глава «Легенды»', tl.lg ? 'Пройдена! Раз в месяц награда за неё обновляется' : tl.leg >= 5 ? 'Открыта: три генерала и Скукотень подряд. Начни у Дяди Вайба' : tr('Победи хранителей в усложнённом бою') + ': ' + tl.leg + ' / 5');
    function vibe(d) { // разговор с Дядей Вайбом: true, если всё сказано здесь
      if (/^gen\d$/.test(d)) { const n = +d[3], g = G(n); talk('Дядя Вайб', '🧔', [g.vibe, () => [E('p', '', 'Готов? Возьми лучшее оружие и поесть. Кто стоит рядом с тобой, поднимется тоже.'), E('p', 'tgoal', g.ic + ' ' + tr(g.who) + ' — ' + tr(g.n))]]); last([['primary', 'Подняться', () => xnet('tg', { n })], ['ghost', 'Не сейчас', () => {}]]); return true; } return false;
    }
    function menu() { const l = [1, 2, 3].filter(n => tl.g[n]).map(n => ['primary', G(n).ic + ' ' + tr(G(n).n), () => xnet('tg', { n })]); if (tl.leg >= 5) l.push(['primary', '👑 ' + tr('Легенды: все подряд'), () => xnet('tg', { n: 1, rush: 1 })]); l.push(['ghost', 'Не сейчас', () => {}]); talk('Дядя Вайб', '🧔', ['Генералы? Скучают. Им это даже полезно.', tl.leg >= 5 ? 'А можешь пройти всех подряд: овца, телевизор, понедельник и сам Скукотень. Между боями я тебя подлечу.' : 'К кому поднять?']); last(l); }
    const more = () => Object.keys(tl.g).length ? [['primary', 'К генералам', () => setTimeout(menu, 60)]] : [];
    return { msg, clear, build, marks, step: tick, cands, use, urgent, active, goal, map, info, genRow, legRow, vibe, more, get need() { return tl.need; }, get legend() { return tl.lg ? 0 : tl.leg; }, get tl() { return tl; }, get folk() { return folk; } };
  };
})(typeof window === 'undefined' ? globalThis : window);
