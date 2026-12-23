// Новый год, задания дня, достижения, кланы и магазины игроков.
// Подключается к комнате мира снаружи: оборачивает её методы и добавляет сообщения {t:'x', a:...}.
module.exports = (Room, D) => {
  const { BLOCKS, BS, ITEMS, ITEM_NAMES, HOST, ACH, num, int, clean, censor, hasBad, r2, readJSON, writeJSON, profiles, accounts, markProf, collide, wrap } = D;
  const R = Room.prototype, NM = k => ITEM_NAMES[k] || k;
  const TREE = 54, GARLAND = 55, SNOWMAN = 56, GIFT = 57, SHOP = 58, FLAG = 59, CCHEST = 60, SPECIAL = new Set([GIFT, SHOP, FLAG, CCHEST]);
  const FLAG_R = 12;
  // московское время: по нему сменяется день заданий и наступает Новый год
  const msk = (t = Date.now()) => new Date(t + 3 * 3600e3), dayKey = t => msk(t).toISOString().slice(0, 10);
  const season = () => { const d = msk(), m = d.getUTCMonth(), n = d.getUTCDate(); return process.env.NY === '0' ? false : process.env.NY === '1' || (m === 11 && n >= 15) || (m === 0 && n <= 14); };
  const pick = l => l[Math.random() * l.length | 0];

  // ---------- задания дня и достижения ----------
  const TASKS = { wood: [[15, 30], 3], stone: [[15, 30], 3], kill: [[4, 8], 4], fish: [[3, 6], 4], gem: [[2, 3], 5], harvest: [[5, 10], 4], place: [[25, 50], 3], drive: [[600, 1500], 4], quest: [[1, 2], 4], cook: [[2, 4], 4], pet: [[4, 8], 3], game: [[1, 2], 5], drift: [[60, 180], 4], raid: [[1, 1], 8] };
  const ACH_GEMS = [5, 15, 40];
  // Из каких действий ресурс считается добытым (а не купленным, вынутым из сундука или возвращённым)
  const MINED = new Set(['chop', 'shake', 'mine', 'ore', 'dig', 'harvest', 'grass', 'house', 'fish', 'bush', 'bushcut']);
  const PETS = new Set(['pet', 'brush', 'feed', 'milk', 'shear', 'egg', 'feedgrass']);
  R.xDay = function (p) {
    const d = dayKey(); let q = p.prof.day;
    if (q && q.d === d) return q;
    const y = dayKey(Date.now() - 864e5), streak = q && q.d === y && q.all ? q.s | 0 : 0, pool = Object.keys(TASKS), t = [];
    while (t.length < 3) { const k = pool.splice(Math.random() * pool.length | 0, 1)[0], [[lo, hi], g] = TASKS[k], step = k === 'drive' ? 100 : 1; t.push({ k, n: Math.round((lo + Math.random() * (hi - lo)) / step) * step, h: 0, g }); }
    q = p.prof.day = { d, t, s: streak, all: 0, gifts: 0 }; markProf(); return q;
  };
  R.xSendDay = function (p) { const q = this.xDay(p); this.sendTo(p, { t: 'x', k: 'day', q, st: p.prof.st || {}, left: 864e5 - (Date.now() + 3 * 3600e3) % 864e5 }); };
  R.xTrack = function (p, k, n = 1) {
    if (!p || !p.prof || !(n > 0)) return;
    const st = p.prof.st || (p.prof.st = {}), was = st[k] || 0, now = st[k] = Math.round((was + n) * 10) / 10; markProf();
    const lv = v => (ACH[k] || []).filter(a => v >= a).length;
    if (lv(now) > lv(was)) { const l = lv(now), g = ACH_GEMS.slice(lv(was), l).reduce((a, b) => a + b, 0); this.xGive(p, g); this.sendTo(p, { t: 'x', k: 'ach', a: k, l, g }); this.xPts(p); }
    const q = this.xDay(p);
    for (const t of q.t) if (t.k === k && t.h < t.n) {
      t.h = Math.min(t.n, Math.round((t.h + n) * 10) / 10);
      if (t.h >= t.n) {
        this.xGive(p, t.g); this.sendTo(p, { t: 'x', k: 'task', a: t.k, g: t.g });
        if (!q.all && q.t.every(z => z.h >= z.n)) { q.all = 1; q.s = (q.s | 0) + 1; const b = 5 + Math.min(10, q.s); this.xGive(p, b); this.sendTo(p, { t: 'x', k: 'all', g: b, s: q.s }); this.xTrack(p, 'day'); }
      }
      this.xDirty = this.xDirty || new Set(); this.xDirty.add(p.id);
    }
  };
  R.xGive = function (p, n) { const c = this.curAct; this.curAct = ''; this.setGems(p, p.gems + n); this.curAct = c; };
  R.xPts = p => Object.keys(ACH).reduce((s, k) => s + ACH[k].filter(a => ((p.prof.st || {})[k] || 0) >= a).length, 0);
  let topAt = 0, topC = null;
  const top = () => {
    if (Date.now() - topAt < 15000) return topC;
    topAt = Date.now(); const l = [];
    for (const a of Object.values(accounts)) { const f = profiles[a.token]; if (f) l.push([a.login, f.xp | 0, R.xPts({ prof: f }), f.gems | 0]); }
    const by = i => l.filter(x => x[i] > 0).sort((a, b) => b[i] - a[i]).slice(0, 10).map(x => [x[0], x[i]]);
    return topC = { xp: by(1), ach: by(2), gems: by(3) };
  };

  // ---------- кланы ----------
  const clans = readJSON('clans.json', {}), byUid = new Map(); let cDirty = false;
  for (const [id, c] of Object.entries(clans)) for (const u of Object.keys(c.mem)) byUid.set(u, id);
  const cTouch = () => { cDirty = true; };
  setInterval(() => { if (cDirty) { cDirty = false; writeJSON('clans.json', clans); } }, 5000).unref();
  const flush = () => { if (cDirty) { cDirty = false; try { require('fs').writeFileSync(D.dataPath('clans.json'), JSON.stringify(clans)); } catch {} } };
  const clanOf = p => clans[byUid.get(p.uid)] || null, clanId = p => byUid.get(p.uid) || '';
  const cpubOf = p => { const c = clanOf(p); return c ? [c.n, c.c] : 0; };
  const cUsed = c => Object.values(c.box).reduce((a, b) => a + b, 0), C_CAP = 3000, C_MAX = 20;
  Room.clan = { clans, clanOf, clanId, touch: cTouch, used: cUsed, cap: C_CAP, get say() { return cSay; } };
  const allRooms = () => [...D.rooms().values()], online = u => { for (const r of allRooms()) for (const p of r.players.values()) if (p.uid === u) return p; return null; };
  const cAnnounce = u => { const p = online(u); if (p) { p.clan = cpubOf(p); p.room.broadcast({ t: 'x', k: 'cp', id: p.id, c: p.clan }); p.room.xClan(p); } };
  const cSay = (id, text) => { const c = clans[id]; if (c) for (const u of Object.keys(c.mem)) { const p = online(u); if (p) p.room.sendTo(p, { t: 'chat', id: 0, name: '', text: `[${c.n}] ${text}` }); } };
  R.xClan = function (p) {
    const c = clanOf(p), id = clanId(p);
    this.sendTo(p, { t: 'x', k: 'clan', c: c ? { n: c.n, c: c.c, own: c.own === p.uid ? 1 : 0, mem: Object.entries(c.mem).map(([u, n]) => [u, n, online(u) ? 1 : 0, u === c.own ? 1 : 0]), box: c.box, cap: C_CAP, used: cUsed(c), max: C_MAX } : null,
      inv: p.cinv && clans[p.cinv] ? [p.cinv, clans[p.cinv].n] : 0, on: c && c.own === p.uid ? [...this.players.values()].filter(q => q !== p && !clanOf(q)).map(q => [q.id, q.name]) : [], near: c && this.xNear(p, CCHEST, 5, b => b.s && b.s.cl === id) ? 1 : 0 });
  };
  R.xNear = function (p, k, r, f) { for (const b of this.xsp || []) if (b.k === k && Math.hypot((b.x + .5) * BS - p.x, (b.z + .5) * BS - p.z) < r && Math.abs(b.y * BS - p.y) < 4 && (!f || f(b))) return b; return null; };

  // ---------- обёртки методов комнаты ----------
  const o = {}; for (const k of ['handle', 'addItem', 'setGems', 'damageMob', 'add', 'everySecond', 'setBlock', 'canEdit', 'bpub', 'cookLater', 'remove']) o[k] = R[k];
  R.handle = function (ws, me, m, now) {
    const act = m.t === 'act' ? m.a : m.t, busy = me.sleep || me.cuffedBy || me.jailUntil > now;
    this.curAct = typeof act === 'string' ? act : '';
    try {
      if (m.t === 'x') { if (!me.sleep && typeof m.a === 'string') this.xMsg(me, m, now, busy); return; }
      if (m.t === 'chat' && typeof m.text === 'string' && m.text[0] === '#' && clanOf(me)) {
        const text = censor(clean(m.text.slice(1), 120)); if (!text || now - (me.cd.chat || 0) < 700) return; me.cd.chat = now; return cSay(clanId(me), `${me.name}: ${text}`);
      }
      if (m.t === 'place' && m.k >= TREE && !this.xMayPlace(me, m)) return;
      let old = null;
      if (m.t === 'unplace') {
        old = this.blocks.get(this.bkey(m.x, m.y, m.z));
        if (old && SPECIAL.has(old.k) && old.o !== me.uid && !((old.k === FLAG || old.k === CCHEST) && !clans[old.s?.cl])) { if (now - (me.cd.xno || 0) > 1500) { me.cd.xno = now; this.toast(me, 'Это поставил другой игрок — убрать может только он'); } return; }
      }
      const car = me.riding && m.t === 'move' ? this.mobs.get(me.riding) : null, cx = car && car.x, cz = car && car.z;
      o.handle.call(this, ws, me, m, now);
      if (car && D.isVeh(car.kind)) { const d = Math.hypot(car.x - cx, car.z - cz); if (d > .01 && d < 20) { me.xdr = (me.xdr || 0) + d; if (me.xdr >= 20) { this.xTrack(me, D.VEH[car.kind].air ? 'fly' : 'drive', me.xdr); me.xdr = 0; } } }
      if (old && old.k === SHOP && !this.blocks.has(this.bkey(m.x, m.y, m.z)) && old.s) { this.curAct = ''; for (const l of old.s.l || []) this.addItem(me, l.it, l.st * l.n); if (old.s.till) this.setGems(me, me.gems + old.s.till); this.toast(me, 'Товар и выручка вернулись к тебе'); }
      if (m.t === 'act' && PETS.has(m.a) && m.k === 'm' && now - (me.cd.xpet || 0) > 1500) { const mob = this.mobs.get(m.id); if (mob && !HOST.has(mob.kind) && Math.hypot(mob.x - me.x, mob.z - me.z) < 3.6) { me.cd.xpet = now; this.xTrack(me, 'pet'); } }
    } finally { this.curAct = ''; }
  };
  R.addItem = function (p, k, n) {
    o.addItem.call(this, p, k, n);
    if (!(n > 0) || !this.curAct) return;
    const a = this.curAct;
    if ((k === 'wood' || k === 'stone') && MINED.has(a)) this.xTrack(p, k, n);
    if (k === 'fish' && a === 'fish') this.xTrack(p, 'fish', n);
    if (a === 'harvest' && k !== 'seeds' && k !== 'wood' && k !== 'sapling') this.xTrack(p, 'harvest', n);
  };
  R.setGems = function (p, n) {
    const up = n > p.gems; o.setGems.call(this, p, n);
    if (up && (this.curAct === 'pick' || this.curAct === 'gemhit' || this.curAct === 'ore')) this.xTrack(p, 'gem'); else if (up && this.curAct === 'quest') this.xTrack(p, 'quest');
  };
  R.damageMob = function (m, dmg, by, dx, dz) {
    const had = this.mobs.has(m.id) && HOST.has(m.kind); o.damageMob.call(this, m, dmg, by, dx, dz);
    if (!had || this.mobs.has(m.id)) return;
    if (D.BOSS.has(m.kind)) { for (const id of m.hitters) { const p = this.byId(id); if (p) this.xTrack(p, 'boss'); } if (m.kind === 32) this.xSnowLoot(m); if (this.xSeaLoot) this.xSeaLoot(m); }
    else if (by) this.xTrack(by, 'kill');
  };
  R.cookLater = function (me, s, label, give) { o.cookLater.call(this, me, s, label, () => { give(); this.xTrack(me, 'cook'); }); };
  R.setBlock = function (x, y, z, b) {
    const old = this.blocks.get(this.bkey(x, y, z)), sp = this.xsp || (this.xsp = new Set());
    if (old) sp.delete(old);
    if (b && b.k === FLAG && !b.s) b.s = { cl: '' };
    if (b && this.curAct === 'place' && this.curMe) { if (b.k === FLAG || b.k === CCHEST) b.s = { cl: clanId(this.curMe) }; if (b.k === SHOP) b.s = { l: [], till: 0, on: this.curMe.name }; if (b.k !== 36) this.xTrack(this.curMe, 'place'); }
    o.setBlock.call(this, x, y, z, b);
    if (b && SPECIAL.has(b.k)) sp.add(b);
    if (this.xEl) this.xEl(x, y, z, b, old);
  };
  R.canEdit = function (p, x, z, door) {
    if (!o.canEdit.call(this, p, x, z, door)) return false;
    if (!door) for (const b of this.xsp || []) if (b.k === FLAG && b.o !== p.uid && b.s && clans[b.s.cl] && b.s.cl !== clanId(p) && Math.hypot((b.x + .5) * BS - x, (b.z + .5) * BS - z) < FLAG_R) return false;
    return true;
  };
  const lotTxt = l => `${NM(l.it)} ×${l.n} — ${l.p} ✦`;
  R.bpub = function (b) {
    const v = o.bpub.call(this, b);
    if (b.k === SHOP) { const l = (b.s?.l || []).filter(q => q.st > 0); v[6] = JSON.stringify([b.s?.on || '', l.slice(0, 3).map(q => [q.it, q.n, q.p])]); }
    if (b.k === FLAG || b.k === CCHEST) { const c = clans[b.s?.cl]; v[6] = c ? JSON.stringify([c.n, c.c]) : ''; }
    return v;
  };
  R.xMayPlace = function (me, m) {
    const no = t => { this.toast(me, t); return false; };
    if ((m.k >= TREE && m.k <= GIFT) && !season()) return no('Это новогодняя вещь — она продаётся с 15 декабря по 14 января');
    if (m.k === FLAG || m.k === CCHEST) {
      const c = clanOf(me), id = clanId(me); if (!c) return no('Сначала создай клан или вступи в него: Меню → Задания и клан (N)');
      if (m.k === FLAG) {
        if (c.own !== me.uid) return no('Флаг ставит глава клана');
        for (const b of this.xsp || []) if (b.k === FLAG && b.s?.cl === id) return no('Флаг клана уже стоит. Сначала убери старый');
        const x = (m.x + .5) * BS, z = (m.z + .5) * BS;
        for (const b of this.blocks.values()) if ((b.k === 19 && b.o !== me.uid && Math.hypot((b.x + .5) * BS - x, (b.z + .5) * BS - z) < FLAG_R + D.plotS(b).r) || (b.k === FLAG && clans[b.s?.cl] && Math.hypot((b.x + .5) * BS - x, (b.z + .5) * BS - z) < FLAG_R * 2)) return no('Слишком близко к чужому участку');
      }
    }
    if (m.k === SHOP && [...(this.xsp || [])].filter(b => b.k === SHOP && b.o === me.uid).length >= 4) return no('У тебя уже 4 прилавка — это максимум');
    return true;
  };
  R.add = function (ws, me) {
    me.clan = cpubOf(me); o.add.call(this, ws, me);
    const t = this.xTree(); this.sendTo(me, { t: 'x', k: 'init', ny: season() ? 1 : 0, tree: t, left: this.xNYleft(), gift: me.prof.nyg === dayKey() ? 0 : 1 });
    this.xSendDay(me); this.xClan(me);
    for (const b of this.xsp || []) if (b.k === SHOP && b.o === me.uid && b.s?.till) { this.toast(me, `В твоём магазине выручка: ${b.s.till} ✦`); break; }
  };

  // ---------- Новый год ----------
  o.blockObs = R.blockObs; let seaT = 0, seaV = false;
  R.blockObs = function (x, z) {
    const out = o.blockObs.call(this, x, z); if (Date.now() - seaT > 30000) { seaT = Date.now(); seaV = season(); }
    if (seaV && this.nyT && Math.abs(this.nyT[0] - x) < 32 && Math.abs(this.nyT[1] - z) < 32) out.push(this.nyO || (this.nyO = { x: this.nyT[0], z: this.nyT[1], r: .9, top: this.W.height(...this.nyT) + 8 }));
    return out;
  };
  R.xNYleft = () => { const d = msk(), y = d.getUTCFullYear() + (d.getUTCMonth() === 0 && d.getUTCDate() < 15 ? 0 : 1); return Date.UTC(y, 0, 1) - d.getTime(); };
  R.xTree = function () {
    if (this.nyT) return this.nyT; const W = this.W;
    for (const r of [8.5, 9.5, 10.5, 11.5, 12.5]) for (let i = 0; i < 24; i++) {
      const a = i / 24 * 6.283 + .4, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (W.inField(x, z, 3) || W.inZone(x, z, W.station.zone, 3) || Math.hypot(x - W.portal.x, z - W.portal.z) < 5 || Math.abs(W.height(x, z) - W.height(0, 0)) > .5) continue;
      if (collide(x, z, 2.4, 0, W.obsNear(x, z).map(q => ({ ...q, top: 99, bot: undefined }))).hit) continue;
      return this.nyT = [r2(x), r2(z)];
    }
    return this.nyT = [9, 0];
  };
  const LOOT = [['candy', 5], ['cake', 1], ['cookie', 4], ['snow', 20], ['wool', 5], ['iron', 3], ['copper', 3], ['coal', 6], ['honey', 2], ['pie', 2], ['fuel', 1], ['wheel', 1], ['gold', 2]].filter(([k]) => ITEMS.includes(k));
  R.xLoot = function (p, n) { const got = []; for (let i = 0; i < n; i++) { const [k, q] = pick(LOOT); this.addItem(p, k, q); got.push(`${NM(k)} ×${q}`); } return got.join(', '); };
  R.xSnowLoot = function (m) { for (const id of m.hitters) { const p = this.byId(id); if (p) this.toast(p, 'В снежном великане был подарок: ' + this.xLoot(p, 2)); } };
  const BOSS_T = () => 1500 + Math.random() * 1200;
  R.everySecond = function (now) {
    o.everySecond.call(this, now);
    if (this.xDirty && this.xDirty.size) { for (const id of this.xDirty) { const p = this.byId(id); if (p) this.xSendDay(p); } this.xDirty.clear(); }
    const list = [...this.players.values()]; if (this.xSecond2) this.xSecond2(now, list);
    if (!list.length || !season()) return;
    const left = this.xNYleft();
    if (left < 600e3 && left > 0) for (const s of [600, 300, 60, 30, 10, 5, 4, 3, 2, 1]) if (Math.floor(left / 1000) === s) this.sys(s >= 60 ? `До Нового года ${s / 60} мин! Собираемся у ёлки на площади` : `До Нового года ${s}…`);
    const d = msk(), y = d.getUTCFullYear();
    if (d.getUTCMonth() === 0 && d.getUTCDate() === 1 && d.getUTCHours() === 0 && d.getUTCMinutes() < 2 && this.nyY !== y) {
      this.nyY = y; this.sys(`С Новым ${y} годом! 🎄 Всем в игре +20 кристаллов`);
      for (const p of list) { this.setGems(p, p.gems + 20); this.xLoot(p, 2); } this.nyFire = now + 90000;
    }
    if (this.nyFire > now) { const [x, z] = this.xTree(); this.broadcast({ t: 'fw', x: r2(x + (Math.random() - .5) * 26), y: r2(this.W.height(x, z) + 1), z: r2(z + (Math.random() - .5) * 26), c: Math.random() * 5 | 0 }); }
    // снежный великан: раз в 25–45 минут игры, рядом с кем-то из игроков, но не на площади
    const boss = [...this.mobs.values()].find(m => m.kind === 32);
    if (!boss) { this.nyB = (this.nyB ?? 600) - 1; if (this.nyB <= 0) { this.nyB = BOSS_T(); this.xSnowBoss(pick(list)); } }
    else {
      if (now > boss.xEnd) { this.mobs.delete(boss.id); this.broadcast({ t: 'mdie', id: boss.id, x: r2(boss.x), z: r2(boss.z), k: 32 }); this.sys('Снежный великан растаял. Ещё вернётся!'); return; }
      let t = null, td = 20; for (const p of list) { const q = Math.hypot(p.x - boss.x, p.z - boss.z); if (q < td && q > 3 && !this.safe(p.x, p.z)) { td = q; t = p; } }
      if (t && now > (boss.xThrow || 0)) {
        boss.xThrow = now + 2600; this.broadcast({ t: 'matk', id: boss.id });
        for (const s of [-.16, 0, .16]) { const a = Math.atan2(t.x - boss.x, t.z - boss.z) + s, pr = { pid: this.projId++, o: 0, bone: 1, x: boss.x + Math.sin(a) * 2, y: boss.y + 3, z: boss.z + Math.cos(a) * 2, vx: Math.sin(a) * 14, vy: td * .35, vz: Math.cos(a) * 14, t: 0, why: 'snowball' }; this.proj.push(pr); this.broadcast({ t: 'proj', pid: pr.pid, o: 0, x: pr.x, y: pr.y, z: pr.z, vx: pr.vx, vy: pr.vy, vz: pr.vz }); }
      }
    }
  };
  R.xSnowBoss = function (p) {
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = 32 + Math.random() * 14, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (this.W.height(x, z) < .6 || this.safe(x, z) || this.W.houseAt(x, z)) continue;
      const m = this.spawnMob(32, x, z); m.xEnd = Date.now() + 480000; this.sys(`Снежный великан вышел из метели рядом с игроком ${p.name}! Победим его вместе — внутри подарки`); return m; }
  };

  // ---------- сообщения ----------
  R.xMsg = function (me, m, now, busy) {
    const a = m.a, toast = t => this.toast(me, t), cool = (k, ms) => { if (now - (me.cd['x' + k] || 0) < ms) return false; me.cd['x' + k] = now; return true; };
    if (this.xMsg2 && this.xMsg2(me, m, now, busy, cool, toast)) return;
    const blk = k => { const x = int(m.x, -40000, 40000), y = int(m.y, -10, 100), z = int(m.z, -40000, 40000), b = x === null || y === null || z === null ? null : this.blocks.get(this.bkey(x, y, z)); return b && b.k === k && Math.hypot((x + .5) * BS - me.x, (z + .5) * BS - me.z) < 5.5 ? b : null; };
    if (a === 'day') { if (cool('day', 400)) this.xSendDay(me); return; }
    if (a === 'top') { if (cool('top', 1000)) this.sendTo(me, { t: 'x', k: 'top', ...top() }); return; }
    if (a === 'clan') { if (cool('clan', 300)) this.xClan(me); return; }
    if (busy) return;
    if (a === 'nygift') {
      const [x, z] = this.xTree(); if (!season() || Math.hypot(x - me.x, z - me.z) > 5 || !cool('nyg', 800)) return;
      if (me.prof.nyg === dayKey()) return toast('Сегодня подарок уже получен. Приходи завтра!');
      me.prof.nyg = dayKey(); markProf(); const d = msk(), big = (d.getUTCMonth() === 11 && d.getUTCDate() === 31) || (d.getUTCMonth() === 0 && d.getUTCDate() === 1), g = big ? 25 : 5 + (Math.random() * 6 | 0);
      this.curAct = ''; this.setGems(me, me.gems + g); const got = this.xLoot(me, big ? 5 : 3); this.xTrack(me, 'gift');
      toast(`🎁 Подарок под ёлкой: ${g} ✦, ${got}`); this.broadcast({ t: 'fx', k: 'poof', x: r2(me.x), y: r2(me.y + 1.5), z: r2(me.z) }); return this.sendTo(me, { t: 'x', k: 'nyg' });
    }
    if (a === 'gift') {
      const b = blk(GIFT); if (!b || !cool('gift', 500)) return; if (b.o === me.uid) return toast('Свой подарок открыть нельзя — он для друзей');
      const q = this.xDay(me); if ((q.gifts | 0) >= 5) return toast('На сегодня хватит подарков: уже открыто 5'); q.gifts = (q.gifts | 0) + 1;
      this.setBlock(b.x, b.y, b.z, null); this.broadcast({ t: 'blk', b: [b.x, b.y, b.z, -1] }); this.curAct = '';
      const g = Math.random() < .4 ? 3 : 0; if (g) this.setGems(me, me.gems + g); toast(`🎁 В подарке: ${g ? g + ' ✦, ' : ''}${this.xLoot(me, 1)}`); this.xTrack(me, 'gift');
      this.broadcast({ t: 'fx', k: 'poof', x: r2((b.x + .5) * BS), y: r2(b.y * BS + .8), z: r2((b.z + .5) * BS) }); const w = online(b.o); if (w) w.room.toast(w, `${me.name} открывает твой подарок!`); return;
    }
    // кланы
    const c = clanOf(me), id = clanId(me);
    if (a === 'cnew') {
      if (c || !cool('cnew', 1500)) return; const n = clean(m.n, 12).replace(/[<>\[\]"]/g, '');
      if (n.length < 2) return toast('Название клана: от 2 до 12 знаков'); if (hasBad(n)) return toast('Такое название нельзя'); if (Object.values(clans).some(q => q.n.toLowerCase() === n.toLowerCase())) return toast('Клан с таким названием уже есть');
      if (me.gems < 20) return toast('Создать клан стоит 20 ✦'); this.curAct = ''; this.setGems(me, me.gems - 20);
      let k; do k = Math.random().toString(36).slice(2, 10); while (clans[k]); clans[k] = { n, c: int(m.c, 0, 7) || 0, own: me.uid, mem: { [me.uid]: me.name }, box: {} }; byUid.set(me.uid, k); me.cinv = ''; cTouch(); cAnnounce(me.uid); return this.sys(`${me.name} создаёт клан «${n}»!`);
    }
    if (a === 'cinv') { if (!c || c.own !== me.uid || !cool('cinv', 700)) return; const p = this.byId(m.id); if (!p || clanOf(p)) return; if (Object.keys(c.mem).length >= C_MAX) return toast('В клане нет места'); p.cinv = id; toast('Приглашение отправлено: ' + p.name); this.toast(p, `${me.name} зовёт тебя в клан «${c.n}». Открой Меню → Задания и клан (N)`); return this.xClan(p); }
    if (a === 'cyes') { const q = clans[me.cinv]; if (c || !q) return; if (Object.keys(q.mem).length >= C_MAX) return toast('В клане нет места'); q.mem[me.uid] = me.name; byUid.set(me.uid, me.cinv); const k = me.cinv; me.cinv = ''; cTouch(); cSay(k, `${me.name} теперь в клане!`); for (const u of Object.keys(q.mem)) cAnnounce(u); return; }
    if (a === 'cno') { me.cinv = ''; return this.xClan(me); }
    if (a === 'cleave' || a === 'ckick') {
      if (!c) return; const u = a === 'ckick' ? String(m.u || '') : me.uid; if (!Object.hasOwn(c.mem, u)) return; if (a === 'ckick' && (c.own !== me.uid || u === me.uid)) return;
      const nm = c.mem[u]; delete c.mem[u]; byUid.delete(u); cTouch(); const rest = Object.keys(c.mem);
      if (!rest.length) { this.curAct = ''; for (const [k, v] of Object.entries(c.box)) this.addItem(me, k, v); delete clans[id]; } else { if (c.own === u) c.own = rest[0]; cSay(id, `${nm} больше не в клане`); }
      cAnnounce(u); for (const q of rest) cAnnounce(q); return;
    }
    if (a === 'cput' || a === 'ctake') {
      if (!c || !cool('cbox', 120)) return; const it = ITEMS.includes(m.it) ? m.it : null, n = int(m.n, 1, 1000); if (!it || !n) return;
      if (!this.xNear(me, CCHEST, 5, b => b.s && b.s.cl === id)) return toast('Подойди к сундуку клана'); this.curAct = '';
      const q = a === 'cput' ? Math.min(n, me.inv[it] | 0, C_CAP - cUsed(c)) : Math.min(n, c.box[it] | 0); if (q <= 0) return toast(a === 'cput' ? 'Нечего положить или сундук полон' : 'Этого в сундуке нет');
      if (a === 'cput') { o.addItem.call(this, me, it, -q); c.box[it] = (c.box[it] | 0) + q; } else { c.box[it] -= q; if (!c.box[it]) delete c.box[it]; me.inv[it] = (me.inv[it] | 0) + q; markProf(); this.sendTo(me, { t: 'inv', inv: me.inv }); }
      cTouch(); for (const u of Object.keys(c.mem)) { const p = online(u); if (p) p.room.xClan(p); } return;
    }
    // магазин
    if (a.startsWith('shop')) {
      const b = blk(SHOP); if (!b) return; const own = b.o === me.uid, s = b.s || (b.s = { l: [], till: 0, on: '' });
      const show = () => this.sendTo(me, { t: 'x', k: 'shop', x: b.x, y: b.y, z: b.z, own: own ? 1 : 0, on: s.on, l: s.l, till: own ? s.till : 0 });
      const upd = () => { this.blocksDirty = true; this.broadcast({ t: 'blk', b: this.bpub(b) }); show(); };
      if (a === 'shop') return show(); if (!cool('shop', 200)) return; this.curAct = '';
      if (a === 'shopadd' && own) {
        const it = ITEMS.includes(m.it) ? m.it : null, n = int(m.n, 1, 500), p = int(m.p, 1, 9999), q = int(m.q, 1, 500); if (!it || !n || !p || !q) return toast('Проверь товар, количество и цену'); if (s.l.length >= 8) return toast('На прилавке уже 8 товаров');
        if ((me.inv[it] | 0) < n * q) return toast(`Не хватает: ${NM(it)} (нужно ${n * q}, есть ${me.inv[it] | 0})`); this.addItem(me, it, -n * q); s.l.push({ it, n, p, st: q }); return upd();
      }
      const l = s.l[int(m.i, 0, 7) ?? -1];
      if (a === 'shoptake' && own && l) { s.l.splice(s.l.indexOf(l), 1); const q = l.n * l.st; if (q) { me.inv[l.it] = (me.inv[l.it] | 0) + q; markProf(); this.sendTo(me, { t: 'inv', inv: me.inv }); } return upd(); }
      if (a === 'shopcash' && own) { if (!s.till) return toast('Выручки пока нет'); const g = s.till; s.till = 0; this.setGems(me, me.gems + g); toast(`Выручка: +${g} ✦`); return upd(); }
      if (a === 'shopbuy' && !own) {
        if (!l || l.st < 1 || l.it !== m.it || l.p !== m.p || l.n !== m.n) { toast('Товар изменился или закончился'); return show(); } if (me.gems < l.p) return toast(`Не хватает кристаллов: нужно ${l.p}`);
        this.setGems(me, me.gems - l.p); l.st--; s.till = (s.till | 0) + l.p; this.addItem(me, l.it, l.n); toast('Куплено: ' + lotTxt(l)); this.xTrack(me, 'buy');
        const w = online(b.o); if (w) { w.room.toast(w, `${me.name} покупает у тебя: ${lotTxt(l)}`); w.room.xTrack(w, 'sale'); } else { const f = Object.values(accounts).find(q => q.token.slice(0, 12) === b.o), pf = f && profiles[f.token]; if (pf) { (pf.st || (pf.st = {})).sale = (pf.st.sale || 0) + 1; markProf(); } }
        return upd();
      }
    }
  };
  // кто сейчас действует: нужно, чтобы новый блок знал своего игрока
  { const h = R.handle; R.handle = function (ws, me, m, now) { this.curMe = me; try { return h.call(this, ws, me, m, now); } finally { this.curMe = null; } }; }
  return { season, flush, SHOP, FLAG, CCHEST, GIFT };
};
