// Эпичные бои с хранителями: выход на сцену, три фазы, коронные приёмы, новые удары и добивание.
// Подключается после fight.js. Зона — фигуры на земле, которые вспыхнут все разом через заданное время.
module.exports = (Room, D) => {
  const { r2, markProf } = D, R = Room.prototype, KIND = 40, hyp = Math.hypot, TAU = Math.PI * 2, pick = l => l[Math.random() * l.length | 0];
  const o = {}; for (const k of ['stepGuard', 'damageMob', 'sBoss', 'hurt', 'tick', 'fCombo', 'fStun', 'xMsg']) o[k] = R[k];
  const INTRO = 6400, PHASE = 2700, FALL = 2700, main = m => m.kind === KIND && !!m.sKey && !m.min && !m.mega;
  const people = (room, r) => [...r.by].map(id => room.byId(id)).filter(Boolean);

  // коронные приёмы: [узор, имя] для второй и третьей фазы
  const ULT = {
    meadow: [['lanes', 'Гусиный налёт'], ['cross', 'Га-га-геддон']], autumn: [['stars', 'Жёлудепад'], ['rings', 'Годовые кольца']], snow: [['lanes', 'Лавина'], ['safe', 'Минус сорок']],
    desert: [['cross', 'Большая размотка'], ['safe', 'Песчаная буря']], candy: [['stars', 'Сахарный град'], ['rings', 'Карамельные круги']], sakura: [['cross', 'Тысяча взмахов'], ['lanes', 'Путь клинка']],
    jungle: [['stars', 'Банановая повестка'], ['lanes', 'Сокращение штата']], volcano: [['rings', 'Полная прожарка'], ['safe', 'Угли повсюду']], mushroom: [['cross', 'Грибной хоровод'], ['safe', 'Облако спор']],
    ice: [['lanes', 'Ледоход'], ['safe', 'Полярная ночь']], crystal: [['cross', 'Преломление'], ['rings', 'Резонанс']], swamp: [['stars', 'Квакопад'], ['safe', 'Трясина']],
    canyon: [['lanes', 'Перестрелка'], ['stars', 'Ровно в полдень']], savanna: [['rings', 'Большой рык'], ['lanes', 'Прайд идёт']], lavender: [['cross', 'Роевой вальс'], ['stars', 'Медовый аудит']],
    g1: [['stars', 'Овцепад'], ['safe', 'Тихий час']], g2: [['lanes', 'Помехи'], ['cross', 'Прайм-тайм']], g3: [['rings', 'Дедлайн'], ['lanes', 'Рабочая неделя']],
    final: [['safe', 'Великая зевота'], ['dream', 'Сон всего мира']],
  };
  R.EULT = ULT;
  const arena = (s, key) => s.arena || (key === 'final' ? 10.5 : s.room ? 4.7 : 13);

  // ---------- выход на сцену ----------
  R.sBoss = function (s, r) {
    o.sBoss.call(this, s, r); const m = this.mobs.get(r.mob); if (!m) return; const now = Date.now();
    m.epic = 1; m.ph = 1; m.cin = now + INTRO; m.nextA = m.cin + 1200; r.end += 5 * 60e3; this.eGuard(r, INTRO + 700); this.sSay(r, { k: 'cin', a: 'in', id: m.id, b: s.key, v: m.v, ms: INTRO, x: r2(m.x), y: r2(m.y), z: r2(m.z), hd: r.hd ? 1 : 0 });
  };
  R.eGuard = function (r, ms) { const t = Date.now() + ms; for (const p of people(this, r)) { p.iT = Math.max(p.iT || 0, t); p.cinT = t; } }; // во время сцены героев не бьют
  R.ePhase = function (m, r, n) {
    const now = Date.now(), U = (ULT[String(m.sKey).split('~')[0]] || ULT.meadow)[n - 2]; m.ph = n; m.tele = m.wu = null; m.stun = 0; m.chain = 0; m.cin = now + PHASE; m.ult = { u: U[0], i: 0, at: m.cin + 150, x: m.x, z: m.z }; m.nextA = now + 20e3; if (n === 3) m.rage = 1;
    this.eClear(m); this.eGuard(r, PHASE + 300); for (const p of people(this, r)) if (!p.sleep && p.hp > 0) { p.hp = Math.min(100, p.hp + 20); this.sendHp(p); }
    this.sSay(r, { k: 'cin', a: 'ph', id: m.id, b: m.sKey, v: m.v, n, u: U[1], ms: PHASE }); if (n === 3) this.broadcast({ t: 'x', k: 'srage', id: m.id });
  };
  R.eClear = function (m) { if (this.eZ) this.eZ = this.eZ.filter(z => z.m !== m); if (this.eW) this.eW = this.eW.filter(z => z.m !== m); m.spin = null; this.broadcast({ t: 'x', k: 'eclr', id: m.id }); };

  // ---------- зоны ----------
  // фигуры: ['c', x, z, r] круг, ['l', x, z, угол, ширина, длина] полоса, ['a', x, z, r0, r1] кольцо, ['s', x, z, r, угол, половина] сектор
  const inside = (q, x, z) => {
    const dx = x - q[1], dz = z - q[2]; if (q[0] === 'c') return hyp(dx, dz) < q[3]; if (q[0] === 'a') { const d = hyp(dx, dz); return d > q[3] && d < q[4]; }
    if (q[0] === 'l') { const s = Math.sin(q[3]), c = Math.cos(q[3]); return Math.abs(dx * s + dz * c) < q[5] / 2 && Math.abs(dx * c - dz * s) < q[4] / 2; }
    const d = hyp(dx, dz); return d < q[3] && Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - q[4]), Math.cos(Math.atan2(dx, dz) - q[4]))) < q[5];
  };
  // inv — наоборот: опасно всё, кроме этих фигур
  R.eZone = function (m, S, ms, dmg, inv = 0, A = 13) {
    S = S.map(q => q.map((v, i) => i ? r2(v) : v)); (this.eZ = this.eZ || []).push({ m, S, inv, A, x: m.ult ? m.ult.x : m.x, z: m.ult ? m.ult.z : m.z, y: m.y, at: Date.now() + ms, dmg });
    this.broadcast({ t: 'x', k: 'ezone', id: m.id, s: S, ms, inv, A: r2(A), x: r2(m.ult ? m.ult.x : m.x), y: r2(m.y), z: r2(m.ult ? m.ult.z : m.z), v: m.v });
  };
  const onFloor = (room, p) => p.y - Math.max(room.W.support(p.x, p.z, p.y + .3), -90) < .42; // в прыжке волна и луч проходят под ногами
  R.eTick = function (now) {
    if (this.eZ && this.eZ.length) for (const q of this.eZ) if (now >= q.at) { q.done = 1; if (!this.mobs.has(q.m.id)) continue; for (const p of this.players.values()) { if (p.sleep || p.ezT > now || Math.abs(p.y - q.y) > 4.5) continue; const d = hyp(p.x - q.x, p.z - q.z), hit = q.S.some(f => inside(f, p.x, p.z)); if (q.inv ? !hit && d < q.A + 3 : hit) if ((p.ezT = now + 700)) this.hurt(p, q.dmg, (p.x - q.x) / (d || 1), (p.z - q.z) / (d || 1), 'guard', .9); } }
    if (this.eZ && this.eZ.some(q => q.done)) this.eZ = this.eZ.filter(q => !q.done);
    if (this.eW && this.eW.length) { for (const w of this.eW) { if (now < w.at) continue; const R0 = (now - w.at) / 1000 * w.v; if (R0 > w.R || !this.mobs.has(w.m.id)) { w.done = 1; continue; } for (const p of this.players.values()) { if (p.sleep || w.hit.has(p.id) || Math.abs(p.y - w.y) > 4) continue; const d = hyp(p.x - w.x, p.z - w.z); if (d > R0 + .5 || d < R0 - .9) continue; if (!onFloor(this, p)) continue; w.hit.add(p.id); this.hurt(p, w.dmg, (p.x - w.x) / (d || 1), (p.z - w.z) / (d || 1), 'guard', 1.3); } } if (this.eW.some(w => w.done)) this.eW = this.eW.filter(w => !w.done); }
  };
  R.tick = function (dt) { o.tick.call(this, dt); if (this.S && this.players.size) this.eTick(Date.now()); };

  // ---------- узоры коронных приёмов: сколько залпов, пауза, что рисуем ----------
  const PAT = {
    lanes: { n: 5, gap: 1350, f(room, m, A, i, P, dm) { const a = i * 1.1 + m.ult.a, w = A * 2 / 5, S = []; for (let k = -2; k <= 2; k++) if ((k + 2 + i) % 2 === 0 || Math.abs(k) === 3) S.push(['l', m.ult.x + Math.cos(a) * k * w, m.ult.z - Math.sin(a) * k * w, a, w * .94, A * 2]); room.eZone(m, S, 1150, dm, 0, A); } },
    cross: { n: 6, gap: 1100, f(room, m, A, i, P, dm) { const S = []; for (let k = 0; k < 4; k++) S.push(['s', m.ult.x, m.ult.z, A, m.ult.a + i * .55 + k * TAU / 4, .42]); room.eZone(m, S, 1000, dm, 0, A); } },
    rings: { n: 7, gap: 950, f(room, m, A, i, P, dm) { const k = [0, 1, 2, 1, 0, 2, 1][i], w = A / 3; room.eZone(m, [k ? ['a', m.ult.x, m.ult.z, k * w, (k + 1) * w] : ['c', m.ult.x, m.ult.z, w]].concat(m.ph === 3 && i % 3 === 2 ? [['a', m.ult.x, m.ult.z, A, A + 3]] : []), 950, dm, 0, A); } },
    safe: { n: 3, gap: 3000, f(room, m, A, i, P, dm) { const S = [], n = i < 2 ? 2 : 1, a0 = Math.random() * TAU, r = Math.max(1.5, Math.min(2.7, A * .21)); for (let k = 0; k < n; k++) { const a = a0 + k * 3.14, d = A * (.35 + Math.random() * .3); S.push(['c', m.ult.x + Math.cos(a) * d, m.ult.z + Math.sin(a) * d, r]); } room.eZone(m, S, 2500, dm + 4, 1, A); } },
    stars: { n: 9, gap: 680, f(room, m, A, i, P, dm) { const S = P.map(p => ['c', p.x, p.z, 2.3]); for (let k = 0; k < 4; k++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * A; S.push(['c', m.ult.x + Math.cos(a) * d, m.ult.z + Math.sin(a) * d, 2.1]); } room.eZone(m, S, 1050, dm, 0, A); } },
    dream: { n: 8, gap: 1350, f(room, m, A, i, P, dm) { PAT[['rings', 'cross', 'stars', 'lanes'][i % 4]].f(room, m, A, i, P, dm); } },
  };
  R.eUlt = function (m, now, r, s) {
    const U = m.ult, P0 = PAT[U.u], G = this.eDm(m, r); m.st = 0; if (U.a === undefined) U.a = Math.random() * TAU; if (now < U.at) return;
    if (U.i < P0.n) { const A = arena(s, m.sKey), P = people(this, r).filter(p => !p.sleep && hyp(p.x - U.x, p.z - U.z) < A + 6); P0.f(this, m, A, U.i, P, Math.round(13 * G)); U.i++; U.at = now + P0.gap; this.broadcast({ t: 'matk', id: m.id }); if (U.i === P0.n) U.at = now + (U.u === 'safe' ? 2700 : 1400); return; }
    // выдохся: несколько секунд бьём со всей силы
    m.ult = null; m.ten = now + 5200; m.nextA = m.ten + 700; m.vul = m.ten; this.broadcast({ t: 'x', k: 'stn', id: m.id, ms: 5200 }); this.sSay(r, { k: 'eopen', id: m.id, ms: 5200 });
  };
  R.eDm = function (m, r) { return ({ meadow: .6, autumn: .65, snow: .75, desert: .75, candy: .8 }[String(m.sKey).split('~')[0]] || 1) * (r && r.hd ? 1.45 : 1); };

  // ---------- новые удары ----------
  R.eAttack = function (m, t, td, now, r) {
    const n = m.ph | 0, L = n >= 3 ? ['wave', 'cracks', 'spin', 'triple', 'wave'] : n === 2 ? ['wave', 'cracks', 'spin'] : ['wave', 'cracks']; let k = pick(L); if (k === m.lastE) k = pick(L); m.lastE = k;
    const a = Math.atan2(t.x - m.x, t.z - m.z), G = this.eDm(m, r), rest = ms => { m.nextA = now + ms + (n === 3 ? 1500 : 2200) + Math.random() * 800; }; m.ry = a;
    if (k === 'wave') { const c = n === 3 ? 2 : 1; for (let i = 0; i < c; i++) { const at = now + 950 + i * 800; (this.eW = this.eW || []).push({ m, x: m.x, z: m.z, y: m.y, at, v: 9.5, R: 16, dmg: Math.round(11 * G), hit: new Set() }); this.broadcast({ t: 'x', k: 'ewave', id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), ms: at - now, v: 9.5, R: 16, c: m.v }); } m.busyT = now + 950 + (c - 1) * 800; rest(1500); }
    if (k === 'cracks') { const f = n === 3 ? [-.42, 0, .42] : [0]; for (const d of f) for (let i = 0; i < 6; i++) { const q = 2.6 + i * 2.1; this.eZone(m, [['c', m.x + Math.sin(a + d) * q, m.z + Math.cos(a + d) * q, 1.55]], 800 + i * 130, Math.round(12 * G)); } m.busyT = now + 1000; rest(1500); }
    if (k === 'spin') { const w = Math.random() < .5 ? -1 : 1, ms = 3300; m.spin = { at: now + 1000, end: now + 1000 + ms, a: a - w * .9, w: w * 1.95, L: 11, dmg: Math.round(11 * G), hit: new Map() }; m.busyT = m.spin.end; this.broadcast({ t: 'x', k: 'espin', id: m.id, a: r2(m.spin.a), w: m.spin.w, L: 11, wait: 1000, ms, c: m.v }); rest(4400); }
    if (k === 'triple') { m.chain = 3; rest(3600); }
  };
  R.eDash = function (m, t, td, now) { const dx = (t.x - m.x) / (td || 1), dz = (t.z - m.z) / (td || 1), w = m.chain === 3 ? 700 : 430; m.chain--; m.ry = Math.atan2(dx, dz); m.tele = { k: 'charge', at: now + w, x: m.x, z: m.z, r: 4.2, dx, dz, hit: new Set() }; this.broadcast({ t: 'x', k: 'stele', id: m.id, a: 'charge', x: r2(m.x), y: r2(m.y), z: r2(m.z), r: 4.2, ms: w, ry: r2(m.ry) }); };

  // ---------- шаг хранителя ----------
  R.stepGuard = function (m, dt, now, players) {
    if (!main(m) || !m.epic) return o.stepGuard.call(this, m, dt, now, players); const r = this.S && this.S.run[m.sKey], s = r && this.sAt(m.sKey); if (!r || r.mob !== m.id || !s) return o.stepGuard.call(this, m, dt, now, players);
    let t = null, td = 34; for (const p of players) { if (p.sleep || Math.abs(p.y - m.y) > 7) continue; const d = hyp(p.x - m.x, p.z - m.z); if (d < td && hyp(p.x - m.sx, p.z - m.sz) < 40) { td = d; t = p; } }
    if (m.dead) { m.st = 0; if (now > m.dead) { const by = this.byId(m.byId) || people(this, r)[0] || null; m.epic = 0; this.fInfo = null; o.damageMob.call(this, m, 99999, by, 0, 0); } return; }
    if (m.cin > now) { m.st = 0; m.tele = m.wu = null; if (t) m.ry = Math.atan2(t.x - m.x, t.z - m.z); return; }
    if (m.kneel) { m.st = 0; if (now > m.kneel) this.eFall(m, t || people(this, r)[0]); return; }
    if (m.sKey === 'final' && !r.shield && (r.i | 0) + 1 > m.ph) return this.ePhase(m, r, (r.i | 0) + 1); // щит снят смехом — начинается новая фаза
    if (m.sKey === 'final' && r.shield) { m.spin = null; m.chain = 0; return o.stepGuard.call(this, m, dt, now, players); }
    if (m.ult) return this.eUlt(m, now, r, s); if (m.ten > now) { m.st = 0; return; }
    if (m.spin) { const q = m.spin; m.st = 0; if (now > q.end) { m.spin = null; return; } if (now < q.at) return; const a = q.a + q.w * (now - q.at) / 1000; m.ry = a; for (const p of players) { if (p.sleep || Math.abs(p.y - m.y) > 3 || (q.hit.get(p.id) || 0) > now) continue; const dx = p.x - m.x, dz = p.z - m.z, f = dx * Math.sin(a) + dz * Math.cos(a), c = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)); if (f > .6 && f < q.L && c < .62 && onFloor(this, p)) { q.hit.set(p.id, now + 900); this.hurt(p, q.dmg, dx / (hyp(dx, dz) || 1), dz / (hyp(dx, dz) || 1), 'guard', 1.1); } } return; }
    if (m.busyT > now) { m.st = 0; return; }
    if (t && !m.tele && !m.wu && !(m.stun > now)) { if (m.chain > 0) return this.eDash(m, t, td, now); if (now > m.nextA && Math.random() < [0, .4, .55, .65][m.ph | 0]) return this.eAttack(m, t, td, now, r); }
    return o.stepGuard.call(this, m, dt, now, players);
  };
  R.fStun = function (m, ms, now = Date.now()) { if (main(m) && m.epic && (m.cin > now || m.ult || m.kneel || m.dead)) return; return o.fStun.call(this, m, ms, now); };

  // ---------- урон: пороги фаз и добивание ----------
  R.damageMob = function (m, dmg, by, dx, dz) {
    if (!main(m) || !m.epic || !this.mobs.has(m.id)) return o.damageMob.call(this, m, dmg, by, dx, dz); const now = Date.now(), r = this.S.run[m.sKey]; if (!r || m.dead) return;
    if (by) m.hitters.add(by.id);
    if (m.cin > now || m.ult) { if (by && now - (by.cd.eimm || 0) > 900) { by.cd.eimm = now; this.sendTo(by, { t: 'x', k: 'eimm', id: m.id }); } return; }
    if (m.kneel) { if (by && now > m.knT) this.eFall(m, by); return; } if (m.sKey === 'final' && r.shield) return o.damageMob.call(this, m, dmg, by, dx, dz);
    const strong = by && by.buff && by.buff.strong > now ? 2 : 1, F = m.sKey === 'final' ? m.ph < 3 ? [0, .669, .339][m.ph] : 0 : [0, .62, .3, 0][m.ph], left = m.hp - dmg * strong, floor = m.hp0 * F;
    if (left > floor) return o.damageMob.call(this, m, dmg, by, dx, dz);
    if (F > 0) { const need = Math.max(0, m.hp - floor + (m.sKey === 'final' ? .5 : 0)) / strong; if (need > 0) o.damageMob.call(this, m, need, by, dx, dz); if (m.sKey !== 'final') this.ePhase(m, r, m.ph + 1); return; }
    if (m.hp > 1) o.damageMob.call(this, m, (m.hp - 1) / strong, by, dx, dz); this.eKneel(m, r, now);
  };
  R.eKneel = function (m, r, now) {
    m.hp = 1; m.kneel = now + 10e3; m.knT = now + 900; m.tele = m.wu = m.spin = m.ult = null; m.chain = 0; m.busyT = 0; m.stun = 0; this.eClear(m); for (const q of [...this.mobs.values()]) if (q.min && q.tag === m.sKey) { this.mobs.delete(q.id); this.broadcast({ t: 'mdie', id: q.id, x: r2(q.x), z: r2(q.z), k: KIND }); }
    this.broadcast({ t: 'x', k: 'ekneel', id: m.id, ms: 10e3 }); r.end = Math.max(r.end, now + 60e3);
  };
  R.eFall = function (m, by) {
    const now = Date.now(), r = this.S.run[m.sKey]; m.dead = now + FALL; m.kneel = 0; m.byId = by ? by.id : 0; if (r) { r.end = Math.max(r.end, now + 60e3); this.eGuard(r, FALL + 2500); this.sSay(r, { k: 'cin', a: 'fin', id: m.id, b: m.sKey, v: m.v, by: m.byId, ms: FALL + 1900, hit: FALL }); }
  };

  // ---------- уклонился в последний миг — следующий удар сильнее ----------
  R.hurt = function (p, dmg, dx, dz, why, k) {
    if (p && p.god) return; const now = Date.now(); if (p && p.uid && why === 'guard' && p.iT > now && !(p.cinT > now) && now - (p.cd.adr || 0) > 1500) { p.cd.adr = now; p.adr = now + 3000; this.sendTo(p, { t: 'x', k: 'eadr', ms: 3000 }); }
    return o.hurt.call(this, p, dmg, dx, dz, why, k);
  };
  R.fCombo = function (me, heavy, now, cd) { const C = o.fCombo.call(this, me, heavy, now, cd); if (!C || !(me.adr > now)) return C; me.adr = 0; return { ...C, mul: C.mul * 1.7, kb: C.kb * 1.2 }; };
  R.xMsg = function (me, m, now, busy) {
    if (process.env.DEBUG && m.a === 'edbg') { if (m.god !== undefined) me.god = m.god; const b = [...this.mobs.values()].find(q => main(q) && q.epic); if (!b) return; if (m.hp) b.hp = Math.max(2, b.hp0 * m.hp); if (m.hit) this.damageMob(b, m.hit, me, 0, 1); if (m.ph) this.ePhase(b, this.S.run[b.sKey], m.ph); if (m.kneel) this.eKneel(b, this.S.run[b.sKey], now); if (m.skip) b.cin = 0; if (m.at) { b.cin = 0; b.ph = m.p || 3; b.lastE = ''; const q = Math.random; let i = 0; b.nextA = now + 6000; const P = [me][0], a = this.eAttack; Math.random = () => { i++; return i === 1 ? m.at : q(); }; try { a.call(this, b, P, hyp(P.x - b.x, P.z - b.z), now, this.S.run[b.sKey]); } finally { Math.random = q; } } return; }
    return o.xMsg.call(this, me, m, now, busy);
  };
};
