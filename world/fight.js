// Бой и питомцы. Подключается последним.
// Игрок: серия из трёх ударов, сильный удар (удержание), блок и отбив, перекат, запас сил.
// Враги: перед ударом замахиваются — от удара можно уйти; оглушённого бьют больнее.
// Питомцы: у них есть здоровье, враги дают им сдачи. Погибнуть они не могут — падают без сил, и их можно поднять.
module.exports = (Room, D) => {
  const { HOST, BOSS, AHP, r2, isVeh, wrap, markProf } = D, R = Room.prototype, hyp = Math.hypot, KIND = 40;
  const o = {}; for (const k of ['hurt', 'damageMob', 'stepGuard', 'everySecond', 'handle', 'faint']) o[k] = R[k];
  const foe = m => HOST.has(m.kind) || m.kind === KIND, big = m => BOSS.has(m.kind) || m.mega || (m.kind === KIND && !m.min);
  const S0 = 100, REG = 24, COST = { heavy: 28, dodge: 20 };
  const MEL = new Set(['zombie', 'guard', 'bite', 'hit', 'skeleton', 'bear', 'bull', 'ghost', 'kraken', 'bone']);

  // ---------- запас сил ----------
  R.fSta = function (p, d, now = Date.now()) { // d < 0 — тратим; возвращает остаток или -1, если не хватает
    const v = Math.min(S0, (p.sta ?? S0) + (now - (p.staT || now)) / 1000 * REG * (p.blk ? .35 : 1));
    if (v + d < 0) return -1;
    p.sta = Math.min(S0, v + d); p.staT = now; if (d) this.sendTo(p, { t: 'x', k: 'sta', v: Math.round(p.sta), b: p.blk ? 1 : 0 }); return p.sta;
  };

  // ---------- удары игрока ----------
  // серия: 1 → 2 → 3, третий удар самый сильный. Сильный удар тратит силы, бьёт всех перед собой и оглушает
  R.fCombo = function (me, heavy, now, cd) {
    if (me.brk > now) return null;
    if (heavy && this.fSta(me, -COST.heavy, now) < 0) heavy = false;
    const n = heavy ? 4 : now - (me.cbT || 0) < cd + 700 ? (me.cb || 0) % 3 + 1 : 1; me.cb = heavy ? 0 : n; me.cbT = now; if (me.blk) this.fBlock(me, 0, now);
    if (n === 3) me.cd.hit = now + 160; if (n === 4) me.cd.hit = now + 220; // после мощного удара рука чуть отдыхает
    return [null, { n, mul: 1, kb: 1, stun: 0 }, { n, mul: 1.1, kb: 1, stun: 0 }, { n, mul: 1.6, kb: 1.9, stun: 550, wide: .5 }, { n, mul: 2.3, kb: 2.4, stun: 1000, wide: .7 }][n];
  };
  R.fStun = function (m, ms, now = Date.now()) {
    if (big(m)) { if (ms < 900) return; m.vul = now + ms; m.atk = Math.max(m.atk || 0, now + 900); if (m.nextA) m.nextA += 500; }
    else { m.stun = m.vul = now + ms; m.wu = null; m.atk = Math.max(m.atk || 0, now + ms + 250); if (m.nextA) m.nextA = Math.max(m.nextA, now + ms + 300); }
    this.broadcast({ t: 'x', k: 'stn', id: m.id, ms: Math.round(ms) });
  };
  // удар по одному врагу с учётом серии: по оглушённому больнее
  R.fStrike = function (me, m, dmg, C, dx, dz, k = 1) {
    const now = Date.now(), crit = m.vul > now; this.fInfo = { by: me.id, c: crit ? 1 : 0, n: C.n };
    try { this.damageMob(m, Math.round(dmg * C.mul * k * (crit ? 1.5 : 1)), me, dx * C.kb, dz * C.kb); } finally { this.fInfo = null; }
    if (C.stun && foe(m) && this.mobs.has(m.id)) this.fStun(m, C.stun, now);
  };
  // числа урона над врагом
  R.damageMob = function (m, dmg, by, dx, dz) {
    if (!by || isVeh(m.kind) || m.owner) return o.damageMob.call(this, m, dmg, by, dx, dz);
    const was = foe(m) || m.hunt ? m.hp : AHP[m.kind], I = this.fInfo, x = m.x, z = m.z, y = m.y; o.damageMob.call(this, m, dmg, by, dx, dz);
    const d = Math.round(was - Math.max(0, m.hp)); if (d > 0 && was > 0) this.broadcast({ t: 'x', k: 'dn', id: m.id, d, c: I && I.c, n: I ? I.n : 0, p: by.id, x: r2(x), y: r2(y), z: r2(z), e: this.mobs.has(m.id) ? 0 : 1 });
  };

  // ---------- блок, отбив, перекат ----------
  R.fBlock = function (p, on, now) { if (!!p.blk === !!on) return; this.fSta(p, 0, now); p.blk = on ? now : 0; this.broadcast({ t: 'x', k: 'blk', id: p.id, v: on ? 1 : 0 }); };
  const busy = (p, now) => p.riding || p.seat || p.sleep || p.captive || p.cuffedBy || p.jailUntil > now || p.brk > now || p.game && p.game !== 'arena';
  R.hurt = function (p, dmg, dx, dz, why, k = 1) {
    if (p && p.owner !== undefined && p.kind !== undefined) return this.petHurt(p, dmg, dx, dz);
    const now = Date.now(); if (!p || !MEL.has(why)) return o.hurt.call(this, p, dmg, dx, dz, why, k);
    if (p.iT > now) return this.broadcast({ t: 'x', k: 'miss', id: p.id });
    if (p.blk && !busy(p, now) && -(dx * Math.sin(p.ry) + dz * Math.cos(p.ry)) > .1 * (hyp(dx, dz) || 1)) {
      const sh = p.hand === 'shield';
      if (now - p.blk < (sh ? 340 : 270)) { // отбив: ударил в ответ в самый момент
        p.blk = now - 1000; this.fSta(p, 18, now); let a = null, ad = 4.6; for (const m of this.mobs.values()) if (foe(m)) { const d = hyp(m.x - p.x, m.z - p.z) - (m.rad || 0); if (d < ad && -((m.x - p.x) * dx + (m.z - p.z) * dz) > 0) { ad = d; a = m; } }
        if (a) this.fStun(a, 1500, now); return this.broadcast({ t: 'x', k: 'pry', id: p.id, m: a ? a.id : 0 });
      }
      if (this.fSta(p, -dmg * (sh ? .7 : 1.3), now) >= 0) { this.broadcast({ t: 'x', k: 'bhit', id: p.id }); dmg = Math.ceil(dmg * (sh ? .3 : .35)); k *= .25; }
      else { p.sta = 0; this.fBlock(p, 0, now); p.brk = now + 1100; k *= 1.4; this.sendTo(p, { t: 'x', k: 'sta', v: 0, b: 0 }); this.broadcast({ t: 'x', k: 'brk', id: p.id }); }
    }
    return o.hurt.call(this, p, dmg, dx, dz, why, k);
  };
  R.faint = function (p, why) { p.blk = 0; p.sta = S0; p.staT = Date.now(); this.sendTo(p, { t: 'x', k: 'sta', v: S0, b: 0 }); this.broadcast({ t: 'x', k: 'blk', id: p.id, v: 0 }); return o.faint.call(this, p, why); };

  // ---------- замах врага ----------
  // бьёт не сразу: полсекунды замаха видно всем. На одного игрока одновременно замахиваются не больше двух
  R.fWind = function (m, t, dmg, reach, ms, why, k) {
    const now = Date.now(), T = t.tk = (t.tk || []).filter(v => v > now); if (T.length >= 2 && !big(m)) { m.atk = now + 250 + Math.random() * 350; return; }
    T.push(now + ms + 250); m.wu = { at: now + ms, t, dmg, reach, why, k }; m.atk = Math.max(m.atk || 0, now + ms + 600); this.broadcast({ t: 'x', k: 'wu', id: m.id, ms });
  };
  // true — враг занят: замахивается или оглушён
  R.fBusy = function (m, now) {
    if (m.stun > now) { m.st = 0; m.wu = null; return true; }
    const w = m.wu; if (!w) return false; const t = w.t, dx = t.x - m.x, dz = t.z - m.z, d = hyp(dx, dz) || 1; m.st = 0;
    if (now < w.at) { if (now < w.at - 180) m.ry = Math.atan2(dx, dz); return true; } // последние мгновения не доворачивает — можно уйти вбок
    m.wu = null; m.st = 3; this.broadcast({ t: 'matk', id: m.id }); const f = (dx * Math.sin(m.ry) + dz * Math.cos(m.ry)) / d;
    const live = t.kind !== undefined ? this.mobs.has(t.id) && !t.ko : this.players.has(t.ws) && !t.sleep;
    if (live && d < w.reach && f > .35 && Math.abs(t.y - m.y) < 2.2 + (m.rad || 0)) this.hurt(t, w.dmg, dx / d, dz / d, w.why, w.k); return true;
  };
  R.stepGuard = function (m, dt, now, players) { if ((m.stun || m.wu) && this.fBusy(m, now)) return; return o.stepGuard.call(this, m, dt, now, players); };

  // ---------- питомцы: здоровье ----------
  const PHP = { 22: 90, 21: 60, 15: 200, 1: 160, 0: 130, 7: 140, 6: 90, 12: 70, 14: 100, 4: 90, 5: 45, 13: 50, 20: 45, 16: 70, 17: 40, 18: 150, 19: 80 };
  R.PETS = 3;
  R.petN = function (p) { return this.tPets(p).length; };
  R.petInit = function (m, k = 1) { m.hp0 = Math.round((PHP[m.kind] || 80) * (1 + .12 * ((m.lvl || 1) - 1))); m.hp = Math.max(1, Math.round(m.hp0 * k)); m.ko = 0; m.low = 0; };
  // кого грызёт враг: того, кто грызёт его, или питомца, который подошёл слишком близко
  R.petAim = function (m, tgt, td, now) {
    const p = m.pa; if (p && m.paT > now && !p.ko && this.mobs.has(p.id) && !(tgt && td < 1.6)) { const d = hyp(p.x - m.x, p.z - m.z); if (d < 9 && Math.abs(p.y - m.y) < 3) return p; }
    if (tgt || !this.petL || !this.petL.length) return tgt; let b = null, bd = 8;
    for (const q of this.petL) { if (q.ko || q.rider || q.car || Math.abs(q.y - m.y) > 3) continue; const d = hyp(q.x - m.x, q.z - m.z); if (d < bd && !this.safe(q.x, q.z)) { bd = d; b = q; } } return b;
  };
  // питомец укусил врага: тот запоминает обидчика, а крупные и хранители сразу отвечают
  R.petBit = function (m, f, now) {
    f.pa = m; f.paT = now + 4500; if (HOST.has(f.kind) && !BOSS.has(f.kind)) return;
    if (now < (f.paA || 0) || f.stun > now) return; f.paA = now + (big(f) ? 2400 : 1900); this.broadcast({ t: 'matk', id: f.id }); this.petHurt(m, big(f) ? 17 : f.kind === 15 || f.kind === 1 ? 14 : 8, 0, 0);
  };
  R.petHurt = function (m, dmg, dx, dz) {
    const now = Date.now(); if (m.ko || m.car || m.rider || !this.mobs.has(m.id)) return; if (!m.hp0) this.petInit(m); const lv = m.lvl || 1;
    if (Math.random() < Math.min(.42, .14 + lv * .03)) return this.broadcast({ t: 'x', k: 'miss', m: m.id }); // увернулся
    m.hp -= Math.max(1, Math.round(dmg * (m.low ? .55 : .8))); m.hurtT = now; const p = this.byId(m.owner);
    this.broadcast({ t: 'mhit', id: m.id, hp: Math.max(0, m.hp) / m.hp0 });
    if (m.hp <= 0) {
      const S = this.sk(p, 27) ? 20 : 60; m.hp = 0; m.ko = now + S * 1000; m.gtg = 0; this.broadcast({ t: 'x', k: 'pko', id: m.id, s: S }); if (p) this.toast(p, `${m.name} без сил! Подойди и покорми — сразу встанет. Иначе отлежится за ${S === 20 ? '20 секунд' : 'минуту'}`); return;
    }
    if (!m.low && m.hp < m.hp0 * .3) { m.low = 1; m.gtg = 0; if (p && now - (m.lowT || 0) > 15000) { m.lowT = now; this.toast(p, `${m.name} ранен и прячется за тебя. Покорми его`); } }
  };
  R.petHeal = function (m, k) { if (!m.hp0) this.petInit(m); m.hp = Math.min(m.hp0, Math.round(m.hp + m.hp0 * k)); if (m.hp > m.hp0 * .6) m.low = 0; if (m.ko) { m.ko = 0; m.low = m.hp < m.hp0 * .3 ? 1 : 0; this.broadcast({ t: 'x', k: 'pup2', id: m.id }); } };
  // без сил лежит на месте; возвращает true, пока лежит
  R.petDown = function (m, now) { if (!m.ko) return false; if (now < m.ko) { m.st = 7; m.wu = null; return true; } this.petHeal(m, .4); return false; };
  R.everySecond = function (now) {
    o.everySecond.call(this, now);
    for (const m of this.mobs.values()) { if (!m.owner || isVeh(m.kind) || m.kind >= 24) continue; if (!m.hp0 || m.hpL !== (m.lvl || 1)) { const k = m.hp0 ? m.hp / m.hp0 : m.hpK ?? 1; m.hpL = m.lvl || 1; const ko = m.ko; this.petInit(m, k); m.ko = ko; if (ko) m.hp = 0; } else if (!m.ko && m.hp < m.hp0 && now - (m.hurtT || 0) > 7000) { m.hp = Math.min(m.hp0, m.hp + m.hp0 * .02); if (m.hp > m.hp0 * .6) m.low = 0; } }
  };

  // ---------- сообщения ----------
  R.handle = function (ws, me, m, now) {
    if (m && m.t === 'block') { if (!busy(me, now) && me.role !== 8 || !m.v) this.fBlock(me, m.v ? 1 : 0, now); return; }
    if (m && m.t === 'dodge') {
      const dx = +m.dx, dz = +m.dz, l = hyp(dx, dz); if (!(l > .01) || !Number.isFinite(l) || busy(me, now) || now - (me.cd.dodge || 0) < 600 || this.fSta(me, -COST.dodge, now) < 0) return;
      me.cd.dodge = now; me.iT = now + 420; if (me.blk) this.fBlock(me, 0, now); this.broadcast({ t: 'x', k: 'ddg', id: me.id, dx: r2(dx / l), dz: r2(dz / l) }); return;
    }
    if (m && m.t === 'act' && m.a === 'pcall') { // позвали по имени: бежит и встаёт перед хозяином
      const q = this.mobs.get(m.id | 0); if (!q || q.owner !== me.id || isVeh(q.kind) || q.ko || q.rider || now - (me.cd.pcall || 0) < 500) return; me.cd.pcall = now;
      if (q.stay) { q.stay = null; this.sendTo(me, { t: 'pmode', id: q.id, s: 0, g: q.grd === 0 ? 0 : 1 }); } q.gtg = 0; q.callT = now + 12000; q.hold = { x: me.x + Math.sin(me.ry || 0) * 1.8, z: me.z + Math.cos(me.ry || 0) * 1.8 };
      if (hyp(q.x - me.x, q.z - me.z) > 25) this.petTp(q, me); return;
    }
    if (m && m.t === 'act' && (m.a === 'phelp' || m.a === 'pfree')) {
      const q = this.mobs.get(m.id | 0); if (!q || !q.owner || isVeh(q.kind) || hyp(q.x - me.x, q.z - me.z) > 4) return;
      if (m.a === 'pfree') { if (q.owner !== me.id) return; this.toast(me, `${q.name} теперь на воле. Спасибо за дружбу!`); q.owner = 0; q.md = null; q.name = ''; q.fed = {}; q.stay = null; q.hp0 = 0; q.ko = 0; q.hunt = 0; q.follow = 0; this.broadcast({ t: 'say', m: q.id, text: '♥' }); this.tKeep(me); return; }
      if (now - (me.cd.phelp || 0) < 700) return; me.cd.phelp = now; const it = ['apple', 'carrot', 'berry', 'bread', 'fish', 'wheat', 'blueberry', 'currant', 'banana', 'mushroom', 'coconut', 'candy', 'game', 'beef', 'pork', 'grilled'].find(k => me.inv[k] > 0);
      if (me.role !== 5 && !it) return this.toast(me, 'Нужна любая еда: яблоко, морковь, ягоды, хлеб'); if (me.role !== 5) this.addItem(me, it, -1);
      this.petHeal(q, q.ko ? .55 : .4); this.broadcast({ t: 'anim', id: me.id, e: 13 }); this.broadcast({ t: 'fx', k: 'hearts', x: r2(q.x), y: r2(q.y + 1.4), z: r2(q.z) }); this.addXp(me, 2); this.toast(me, `${q.name}: здоровье ${Math.round(q.hp)} из ${q.hp0}`); return;
    }
    if (process.env.DEBUG && m && m.t === 'act' && m.a === 'pdbg') { for (const q of this.tPets(me)) for (let i = 0; i < (m.n || 1); i++) this.petHurt(q, m.d || 10, 0, 0); return; }
    return o.handle.call(this, ws, me, m, now);
  };
};
