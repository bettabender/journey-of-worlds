// Особое оружие, новые враги, набеги на базу и большие общие боссы. Подключается после play.js.
// Враги — моб kind 40 (как хранители): v 22–27 — мелкие, v 30–32 — боссы для всех.
module.exports = (Room, D) => {
  const { BS, HOST, r2, collide, WEAPON, markProf } = D, R = Room.prototype, hyp = Math.hypot, KIND = 40, pick = a => a[Math.random() * a.length | 0];
  const o = {}; for (const k of ['stepGuard', 'stepMin', 'damageMob', 'moveMob', 'sMin', 'gWave', 'gEvent', 'gNext', 'gList', 'everySecond', 'tick', 'xMsg', 'add', 'remove']) o[k] = R[k];
  const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10), foe = m => HOST.has(m.kind) || m.kind === KIND;

  // ---------- новые враги ----------
  // v: [здоровье, скорость]
  const FOE = { 20: [55, 3.3], 22: [45, 2.8], 23: [26, 5], 24: [90, 2.5], 25: [55, 3], 26: [60, 3], 27: [22, 4.8] };
  R.fMake = function (m, v) { if (!m) return m; const F = FOE[v]; m.v = v; m.hp = m.hp0 = F[0]; return m; };
  R.sMin = function (x, z, big, tag, y) { const m = o.sMin.call(this, x, z, big, tag, y); return m && !big && typeof tag === 'number' && tag < 0 && Math.random() < .5 ? this.fMake(m, pick([22, 23, 26, 27])) : m; };
  R.fGone = function (m) { if (this.mobs.delete(m.id)) this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: m.kind }); };
  R.fSpit = function (m, tx, ty, tz, sp = 15) { const dx = tx - m.x, dz = tz - m.z, d = hyp(dx, dz) || 1, T = d / sp, pr = { pid: this.projId++, o: 0, bone: 1, k: 'spit', x: r2(m.x + dx / d * .7), y: r2(m.y + 1.2), z: r2(m.z + dz / d * .7), vx: r2(dx / d * sp), vy: r2(7 * T + (ty + 1 - m.y - 1.2) / Math.max(.2, T)), vz: r2(dz / d * sp), t: 0, why: 'guard' }; this.proj.push(pr); this.broadcast({ ...pr, t: 'proj' }); };
  R.moveMob = function (m, vx, vz, spd, dt) { return o.moveMob.call(this, m, vx, vz, m.slow > Date.now() ? spd * .35 : spd, dt); };
  R.stepGuard = function (m, dt, now, players) { if (m.mega) return this.stepMega(m, dt, now, players); if (m.slow > now && m.nextA) m.nextA += dt * 400; return o.stepGuard.call(this, m, dt, now, players); };
  R.stepMin = function (m, dt, now, players) {
    const H = m.raid && this.raid; if (m.raid && !H) return this.fGone(m); if (m.v < 22 && !H) return o.stepMin.call(this, m, dt, now, players);
    if (now > m.until || (typeof m.tag === 'string' && !this.S.run[m.tag])) return this.fGone(m);
    let t = null, td = H ? 9 : 27; for (const p of players) { if (p.sleep || p.jailUntil > now || p.riding && p.y > m.y + 3 || Math.abs(p.y - m.y) > 6) continue; const d = hyp(p.x - m.x, p.z - m.z); if (d < td) { td = d; t = p; } }
    m.st = 0; const T = m.tele; if (T) { if (now < T.at) return; m.tele = null; if (T.x !== undefined) { m.x = T.x; m.z = T.z; m.y = this.W.support(m.x, m.z, Math.max(m.y, T.y) + 1.5); } if (T.boom) this.fGone(m); return; }
    if (!t && !H) { if (m.v === 27) m.y += (this.W.ground(m.x, m.z) + 2 - m.y) * Math.min(1, dt * 2); return; }
    const heart = !t, tx = heart ? H.x : t.x, tz = heart ? H.z : t.z, ty = heart ? H.y : t.y, dx = tx - m.x, dz = tz - m.z, d = hyp(dx, dz) || .01, ux = dx / d, uz = dz / d, spd = (FOE[m.v] || [0, 2.8])[1]; m.ry = Math.atan2(dx, dz);
    const wall = !heart && d < 2 && this.wWallC(m, t, now), go = (s, k = 1) => { m.st = s > 2.9 ? 2 : 1; m.to = k > 0 ? (heart ? { x: H.x, z: H.z, y: H.y } : t) : null; this.moveMob(m, ux * k, uz * k, s, dt); }, hit = (dmg, cd, kb = .7) => { if (now < m.atk) return; m.atk = now + cd; if (heart) { this.broadcast({ t: 'matk', id: m.id }); this.fHeart(dmg); } else this.fWind(m, t, dmg, m.big ? 2.7 : 2.05, m.v === 24 ? 620 : 420, 'guard', kb); };
    const reach = heart ? 1.9 : wall ? 0 : 1.45;
    if (m.v === 22) { if (d < 6 && !heart) go(spd, -1); else if (d > (heart ? 9 : 13)) go(spd); if (d < 15 && now > m.atk) { m.atk = now + 2500; this.broadcast({ t: 'matk', id: m.id }); this.fSpit(m, tx + (heart ? 0 : t.vx || 0) * d / 15, ty, tz + (heart ? 0 : t.vz || 0) * d / 15); if (heart) this.fHeart(4); } return; }
    if (m.v === 23) { if (d > (heart ? 2.2 : 1.8) || wall) return go(spd); m.tele = { at: now + 700, boom: 1 }; this.sBomb(m.x, m.z, 700, 2.7, 6, 15, m.y); if (heart) this.fHeart(12); return; }
    if (m.v === 25) { // нянька лечит своих и держится подальше
      if (now > (m.nextH || 0)) { m.nextH = now + 1800; let b = null; for (const q of this.mobs.values()) if (q !== m && (q.min || q.mega) && q.hp < q.hp0 && hyp(q.x - m.x, q.z - m.z) < 10 && (!b || q.hp / q.hp0 < b.hp / b.hp0)) b = q; if (b) { b.hp = Math.min(b.hp0, b.hp + 16); this.broadcast({ t: 'mhit', id: b.id, hp: b.hp / b.hp0, h: 1 }); this.broadcast({ t: 'x', k: 'ffx', id: b.id, f: 'heal' }); } }
      if (d < 7 && !heart) go(spd, -1); else if (d > 12) go(spd); return;
    }
    if (m.v === 26) { if (now > m.nextA && d > 3 && d < 13) { m.nextA = now + 3200 + Math.random() * 800; m.tele = { at: now + 800, x: tx - ux * (heart ? 1.6 : 0), z: tz - uz * (heart ? 1.6 : 0), y: ty }; this.broadcast({ t: 'x', k: 'fjump', id: m.id, ms: 800 }); this.sBomb(m.tele.x, m.tele.z, 800, 2.3, 5, 12, ty); if (heart) this.fHeart(6); return; } if (d > reach) go(spd); else hit(6, 1500); return; }
    if (m.v === 27) { // комар: висит над головой и пикирует
      const w = now / 600 + m.id * 1.7, dive = now > m.nextA, R0 = dive ? .4 : 3.2, gx = tx + Math.cos(w) * R0, gz = tz + Math.sin(w) * R0, ex = gx - m.x, ez = gz - m.z, e = hyp(ex, ez) || 1, k = Math.min(e, spd * (m.slow > now ? .35 : 1) * dt); m.x += ex / e * k; m.z += ez / e * k; m.y += (ty + (dive ? .7 : 2.1) - m.y) * Math.min(1, dt * 3); m.st = 2;
      if (dive && d < 1.2) { m.nextA = now + 2600 + Math.random() * 900; this.broadcast({ t: 'matk', id: m.id }); if (heart) this.fHeart(2); else { this.hurt(t, 4, ux, uz, 'guard', .2); if (t.food > 40) t.food -= 1; } } return;
    }
    if (d > (m.big ? reach + .5 : reach)) go(m.big ? 2.6 : m.v < 22 ? 3.1 : spd); else hit(m.big ? 10 : m.v === 24 ? 9 : 5, 1500, m.v === 24 ? 1.3 : .7);
  };
  // лёгкий отброс: удар чувствуется
  R.fShove = function (m, dx, dz, k) { if (m.big || m.mega || m.v === 27 || !m.min) return; const q = this.W.mobTrace(m, m.x + dx * k, m.z + dz * k, this.bodyOf(m), this.W.obsNear(m.x, m.z), undefined, (x, z) => this.W.height(x, z) < .15 && m.y < 40, 1.3, null, 2); if (q) { m.x = q.x; m.z = q.z; m.y = q.y; } };
  R.damageMob = function (m, dmg, by, dx, dz) {
    if (m.kind !== KIND) return o.damageMob.call(this, m, dmg, by, dx, dz); if (m.mega) return this.fMegaHit(m, dmg, by);
    if (m.v === 24 && by && !(m.sb > Date.now()) && !(m.slow > Date.now()) && !(m.burnHit)) { const fx = by.x - m.x, fz = by.z - m.z, l = hyp(fx, fz) || 1, front = (fx * Math.sin(m.ry) + fz * Math.cos(m.ry)) / l > .25; if (front && (by.hand === 'hammer' || by.hand === 'baxe' || this.fInfo && this.fInfo.n === 4)) { m.sb = Date.now() + 5000; this.broadcast({ t: 'x', k: 'ffx', id: m.id, f: 'break' }); } else if (front) { dmg *= .15; this.broadcast({ t: 'x', k: 'ffx', id: m.id, f: 'block' }); if (Date.now() - (by.cd.shd || 0) > 9000) { by.cd.shd = Date.now(); this.toast(by, 'Щит держит удар! Зайди сзади, заморозь или ударь сильно: удержи F'); } } }
    o.damageMob.call(this, m, dmg, by, dx, dz); if (m.min && this.mobs.has(m.id) && (dx || dz)) this.fShove(m, dx, dz, .45);
  };

  // ---------- оружие ----------
  const front = (me, m, dist, cos = 0) => { const dx = m.x - me.x, dz = m.z - me.z, d = hyp(dx, dz); return d - (m.rad || 0) < dist && Math.abs(m.y - me.y) < 2.4 && (dx * Math.sin(me.ry) + dz * Math.cos(me.ry)) / (d || 1) > cos; };
  R.wpn = function (me, m, dmg, dx, dz) { // после обычного удара
    const h = me.hand, now = Date.now();
    if (h === 'dagg') { me.dgN = me.dgT > now ? (me.dgN | 0) + 1 : 1; me.dgT = now + 1500; if (me.dgN % 4 === 0) { this.broadcast({ t: 'x', k: 'ffx', id: m.id, f: 'crit' }); this.damageMob(m, dmg * 2.2, me, 0, 0); } }
    if (h === 'baxe') { this.broadcast({ t: 'x', k: 'ffx', id: 0, p: me.id, f: 'sweep' }); for (const q of [...this.mobs.values()]) if (q !== m && foe(q) && front(me, q, WEAPON.baxe[1], -.1)) this.damageMob(q, Math.round(dmg * .75), me, dx, dz); }
    if (h === 'fsword' && this.mobs.has(m.id) && (foe(m) || m.hunt)) this.fBurn(m, me, 3200);
    if (h === 'salmon') { this.broadcast({ t: 'x', k: 'ffx', id: m.id, f: 'slap' }); this.fShove(m, dx, dz, 3.2); if (m.min && !m.big) m.atk = Math.max(m.atk, now + 1400); }
  };
  R.fBurn = function (m, by, ms) { m.burn = Date.now() + ms; m.burnBy = by.id; this.burning = this.burning || new Set(); this.burning.add(m); this.broadcast({ t: 'x', k: 'ffx', id: m.id, f: 'burn', ms }); };
  R.fIce = function (m, ms) { m.slow = Date.now() + ms; this.broadcast({ t: 'x', k: 'ffx', id: m.id, f: 'ice', ms }); };
  // свои снаряды: летят по прямой; тапок возвращается к хозяину
  const SHOT = { slip: { life: 1.5 }, ice: { life: 1.4 }, zap: { life: .8 }, rocket: { life: 1.6 } };
  // доводка: если враг почти на линии выстрела, целимся точно в него — иначе с телефона и геймпада не попасть
  R.fAim = function (me, dx, dy, dz, far = 24) {
    const l = hyp(dx, dz) || 1; let b = null, bs = .965; for (const m of this.mobs.values()) { if (!foe(m) || m.owner) continue; const ex = m.x - me.x, ez = m.z - me.z, d = hyp(ex, ez); if (d < 1 || d > far || Math.abs(m.y - me.y) > d * .8 + 2) continue; const c = (ex * dx + ez * dz) / d / l + (m.rad || 0) / d * .1; if (c > bs) { bs = c; b = [ex, m.y + (m.rad ? m.rad : .9) - me.y - 1.4, ez, d]; } }
    return b;
  };
  R.fShoot = function (me, W, dx, dy, dz) {
    const A = this.fAim(me, dx, dy, dz); if (A) [dx, dy, dz] = A;
    const l = hyp(dx, dy, dz) || 1, s = { pid: this.projId++, k: W.k, o: me.id, dmg: Math.round(W.dmg * (me.role === 3 ? 1.5 : 1)), x: me.x + dx / l * .7, y: me.y + 1.4, z: me.z + dz / l * .7, vx: dx / l * W.sp, vy: dy / l * W.sp, vz: dz / l * W.sp, sp: W.sp, t: 0, hit: new Set() };
    (this.shots = this.shots || []).push(s); this.broadcast({ t: 'x', k: 'fp', id: s.pid, o: me.id, w: s.k, x: r2(s.x), y: r2(s.y), z: r2(s.z), vx: r2(s.vx), vy: r2(s.vy), vz: r2(s.vz) }); this.broadcast({ t: 'anim', id: me.id, e: 7 });
  };
  R.fShots = function (dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], by = this.byId(s.o); let end = !by, at = null;
      for (let n = 0; n < 3 && !end; n++) {
        const d = dt / 3; s.t += d; if (s.k === 'slip' && s.t > .62) { const ex = by.x - s.x, ey = by.y + 1.2 - s.y, ez = by.z - s.z, e = hyp(ex, ey, ez); if (e < .9 || s.t > 3) { end = true; break; } if (!s.back) { s.back = 1; s.hit.clear(); } s.vx = ex / e * s.sp; s.vy = ey / e * s.sp; s.vz = ez / e * s.sp; }
        s.x += s.vx * d; s.y += s.vy * d; s.z += s.vz * d; if (s.k !== 'slip' && s.t > SHOT[s.k].life) { end = true; break; }
        if (s.y < this.W.ground(s.x, s.z) - .1 && !s.back || (!s.back && collide(s.x, s.z, .12, s.y, this.W.obsNear(s.x, s.z)).hit)) { if (s.k === 'slip') { s.t = Math.max(s.t, .63); s.y = Math.max(s.y, this.W.ground(s.x, s.z) + .2); } else end = true; break; }
        for (const m of this.mobs.values()) { if (s.hit.has(m.id) || m.owner || m.rider || m.kind >= 24 && !foe(m)) continue; const B = D.BIG[m.kind], rad = m.rad || (B ? B[0] : .8), h = m.rad ? m.rad * 2.6 : B ? B[1] : 2; if (hyp(m.x - s.x, m.z - s.z) > rad || s.y < m.y - .3 || s.y > m.y + h) continue; s.hit.add(m.id); const v = hyp(s.vx, s.vz) || 1; at = m; this.damageMob(m, s.dmg, by, s.vx / v, s.vz / v); if (s.k === 'ice' && this.mobs.has(m.id)) this.fIce(m, m.mega ? 1200 : 3000); if (s.k !== 'slip') { end = true; break; } }
      }
      if (!end) continue; this.shots.splice(i, 1); const e = { t: 'x', k: 'fpe', id: s.pid, w: s.k, x: r2(s.x), y: r2(s.y), z: r2(s.z) };
      if (s.k === 'rocket' && by) for (const m of [...this.mobs.values()]) if (foe(m) && m !== at && hyp(m.x - s.x, m.z - s.z) < 3.6 + (m.rad || 0) && Math.abs(m.y - s.y) < 4) { const dx = m.x - s.x, dz = m.z - s.z, d = hyp(dx, dz) || 1; this.damageMob(m, Math.round(s.dmg * .8), by, dx / d * 2, dz / d * 2); }
      if (s.k === 'zap' && by && at) { const L = [[r2(at.x), r2(at.y + 1), r2(at.z)]]; let c = at; const seen = new Set([at.id]); for (let n = 0; n < 3; n++) { let b = null, bd = 7; for (const m of this.mobs.values()) { if (!foe(m) || seen.has(m.id)) continue; const d = hyp(m.x - c.x, m.z - c.z); if (d < bd) { bd = d; b = m; } } if (!b) break; seen.add(b.id); L.push([r2(b.x), r2(b.y + 1), r2(b.z)]); this.damageMob(b, Math.round(s.dmg * .65), by, 0, 0); c = b; } e.l = L; }
      this.broadcast(e);
    }
  };

  // ---------- набег на базу: сердце у кровати, четыре волны ----------
  const WAVES = [[[20, 4], [23, 1]], [[20, 3], [22, 2], [26, 1]], [[24, 1], [25, 1], [23, 2], [27, 2]], [[21, 1], [24, 1], [22, 2], [26, 2], [25, 1]]];
  R.fPubR = function () { const r = this.raid; return r ? { x: r.x, y: r.y, z: r.z, hp: Math.max(0, Math.round(r.hp)), i: r.i, n: WAVES.length, l: r.left | 0, own: r.name, w: Math.max(0, r.next - Date.now()) } : null; };
  R.fTellR = function () { this.broadcast({ t: 'x', k: 'fr', r: this.fPubR() }); };
  R.fHeart = function (d) { const r = this.raid; if (!r || r.done) return; r.hp -= d; r.ch = 1; };
  R.fRaid = function (p, free) {
    const now = Date.now(), b = p.prof.bed && p.prof.bed[this.seed], bx = b && (b[0] + .5) * BS, bz = b && (b[2] + .5) * BS; if (this.raid) return this.toast(p, 'Набег уже идёт — помоги отбиться!'); if (p.game || p.sleep) return this.toast(p, 'Сейчас нельзя');
    if (!b) return this.toast(p, 'Сначала поставь кровать — набег идёт на твой дом'); const far = hyp(p.x - bx, p.z - bz); if (far > 45) return this.toast(p, 'До твоей кровати ' + Math.round(far) + ' м. Вернись домой и начинай'); let at = null;
    for (let i = 0; i < 160 && !at; i++) { const a = Math.random() * 6.283, d = 5 + i * .13, x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d; if (this.sFree(x, z, 1.3) && Math.abs(this.W.height(x, z) - this.W.height(x + 1.5, z)) < 1 && !this.protectedAt(x, z, 2)) at = [x, z]; }
    if (!at) return this.toast(p, 'Возле дома нет свободного места для сердца. Расчисти площадку');
    this.raid = { own: p.id, name: p.name, x: r2(at[0]), z: r2(at[1]), y: r2(this.W.ground(at[0], at[1])), hp: 100, i: 0, next: now + 9000, by: new Set([p.id]), end: now + 12 * 60e3, left: 0 }; this.fTellR(); this.sys(`${p.name} отбивает набег на свой дом. Помогите защитить сердце!`);
  };
  R.fEndR = function (win) {
    const r = this.raid; this.raid = null; for (const m of [...this.mobs.values()]) if (m.raid) this.fGone(m); this.broadcast({ t: 'x', k: 'fr', r: null }); const d = today();
    for (const id of r.by) { const p = this.byId(id); if (!p) continue; const f = p.prof; if (!f.rd || f.rd.d !== d) f.rd = { d, n: 0 }; let g = 0, l = null, w = null; this.curAct = ''; if (win) { f.rd.n++; g = f.rd.n <= 3 ? 12 : 2; l = this.sLoot(p, f.rd.n <= 3 ? 3 : 1); if (f.rd.n === 1) w = this.sPrize(p); this.addXp(p, 60); this.xTrack(p, 'raid'); this.sScore(p, 5); } else this.addXp(p, 5 * r.i); if (g) this.xGive(p, g); this.sendTo(p, { t: 'x', k: 'fre', win: win ? 1 : 0, i: r.i, gem: g, l, w }); } markProf();
  };
  R.fTickR = function (now) {
    const r = this.raid, W = this.W; for (const p of this.players.values()) if (!p.game && hyp(p.x - r.x, p.z - r.z) < 40) r.by.add(p.id); const near = [...this.players.values()].filter(p => hyp(p.x - r.x, p.z - r.z) < 60).length;
    if (r.hp <= 0) return this.fEndR(false); if (now > r.end) return this.fEndR(false); if (!near) { r.gone = r.gone || now; if (now - r.gone > 60e3) return this.fEndR(false); } else r.gone = 0;
    const left = [...this.mobs.values()].filter(m => m.raid).length; if (left !== r.left || r.ch) { r.left = left; r.ch = 0; this.fTellR(); } if (left || now < r.next) return;
    if (r.on) { r.on = 0; if (r.i >= WAVES.length) return this.fEndR(true); r.next = now + 9000; r.hp = Math.min(100, r.hp + 15); for (const p of this.players.values()) if (hyp(p.x - r.x, p.z - r.z) < 60) { p.hp = Math.min(100, p.hp + 30); this.sendHp(p); } this.fTellR(); return; }
    const k = 1 + .5 * (Math.max(1, near) - 1), a0 = Math.random() * 6.283; let n = 0; for (const [v, c] of WAVES[r.i]) for (let i = 0; i < Math.round(c * k); i++) { let x = 0, z = 0, ok = 0; for (let t = 0; t < 40 && !ok; t++) { const a = a0 + (Math.random() - .5) * (1.6 + t * .1), d = 19 + Math.random() * 8 - t * .15; x = r.x + Math.cos(a) * d; z = r.z + Math.sin(a) * d; ok = this.sFree(x, z, .8); } if (!ok) { x = r.x + Math.cos(a0) * 7; z = r.z + Math.sin(a0) * 7; } const m = this.sMin(x, z, v === 21, 1); if (!m) continue; m.raid = 1; m.until = r.end; if (v > 21) this.fMake(m, v); n++; }
    r.i++; if (n) { r.on = 1; r.left = n; } r.next = now + 1000; this.fTellR(); this.broadcast({ t: 'x', k: 'frw', i: r.i, n: WAVES.length });
  };

  // ---------- большие боссы для всех ----------
  const MEGA = { 30: { n: 'Будильник-великан', rad: 2.6, atk: ['slam', 'ring', 'summon', 'rain'], add: 23, spd: 1.9, say: ['ДЗЫНЬ! ПОДЪЁМ!', 'Ещё пять минуточек? НЕТ!', 'Кто нажал «отложить»?!'] }, 31: { n: 'Король Диван', rad: 2.9, atk: ['leap', 'rain', 'leap', 'summon'], add: 25, spd: 1.7, say: ['Приляг. Навсегда.', 'Где пульт?! ГДЕ ПУЛЬТ?!', 'Никто не уйдёт с дивана!'] }, 32: { n: 'Мегагусь', rad: 2.3, atk: ['charge', 'ring', 'leap', 'rain'], add: 27, spd: 3, say: ['ГА.', 'Этот мир теперь мой пруд', 'Отдай булку!'] } };
  R.fBossPub = function () { const m = this.mega && this.mobs.get(this.mega); return m ? { id: m.id, v: m.v, x: r2(m.x), z: r2(m.z), y: r2(m.y), hp: r2(m.hp / m.hp0), left: m.until - Date.now(), n: m.dm.size } : null; };
  R.fBoss = function (want) {
    if (this.mega && this.mobs.has(this.mega)) return; const W = this.W, bl = [...this.blocks.values()].map(b => [(b.x + .5) * BS, (b.z + .5) * BS]); let at = null;
    for (let i = 0; i < 400 && !at; i++) { const a = Math.random() * 6.283, d = 95 + Math.random() * (60 + i * .4), x = Math.cos(a) * d, z = Math.sin(a) * d, h = W.height(x, z); if (h < 1 || h > 14 || W.townAt(x, z, 25) || this.sSite(x, z, 40)) continue; let ok = 1; for (let q = 0; q < 8 && ok; q++) { const X = x + Math.cos(q * .785) * 11, Z = z + Math.sin(q * .785) * 11, g = W.height(X, Z); if (g < .6 || Math.abs(g - h) > 3 || W.lavaAt(X, Z)) ok = 0; } if (ok && !bl.some(b => hyp(b[0] - x, b[1] - z) < 24)) at = [x, z]; }
    if (!at) return; const v = want || pick([30, 31, 32].filter(q => q !== this.megaL)), M = MEGA[v], n = Math.max(1, this.players.size); this.megaL = v; const m = this.spawnMob(KIND, at[0], at[1]);
    Object.assign(m, { v, mega: 1, rad: M.rad, hp0: 1900 + 1500 * (n - 1), hpn: n, dm: new Map(), until: Date.now() + 15 * 60e3, nextA: Date.now() + 4000, sx: at[0], sz: at[1] }); m.hp = m.hp0; this.mega = m.id; this.sys(`В мир пришёл ${M.n}! Соберитесь вместе: награда каждому, кто ударил`); this.broadcast({ t: 'x', k: 'fb', b: this.fBossPub(), go: 1 });
  };
  R.stepMega = function (m, dt, now, players) {
    const M = MEGA[m.v]; if (now > m.until) { this.sys(`${M.n} заскучал и ушёл. В следующий раз соберитесь побольше!`); this.mega = 0; this.fGone(m); this.broadcast({ t: 'x', k: 'fb', b: null }); return; }
    let t = null, td = 42; const live = players.filter(p => !p.sleep && !p.game && Math.abs(p.y - m.y) < 9 && hyp(p.x - m.sx, p.z - m.sz) < 55); for (const p of live) { const d = hyp(p.x - m.x, p.z - m.z); if (d < td) { td = d; t = p; } }
    m.st = 0; const T = m.tele, rage = m.hp < m.hp0 * .4; if (T) { if (T.k === 'charge' && now >= T.at) { m.st = 2; this.moveMob(m, T.dx, T.dz, 15, dt); for (const p of live) if (!T.hit.has(p.id) && hyp(p.x - m.x, p.z - m.z) < 3 && Math.abs(p.y - m.y) < 3) { T.hit.add(p.id); this.hurt(p, 18, T.dx, T.dz, 'guard', 2.4); } if (now > T.at + 1000) m.tele = null; return; } if (now < T.at) return; m.tele = null; if (T.k === 'leap' && this.W.height(T.x, T.z) > .3) { m.x = T.x; m.z = T.z; m.y = this.W.support(m.x, m.z, m.y + 3); } return; }
    if (!t) { const d = hyp(m.sx - m.x, m.sz - m.z); if (d > 3) { m.st = 1; m.to = { x: m.sx, z: m.sz }; this.moveMob(m, (m.sx - m.x) / d, (m.sz - m.z) / d, 2, dt); } if (m.dm.size && m.hp < m.hp0) m.hp = Math.min(m.hp0, m.hp + m.hp0 * .004 * dt); return; }
    const dx = t.x - m.x, dz = t.z - m.z; m.ry = Math.atan2(dx, dz);
    if (now > m.nextA) {
      let k = pick(M.atk); if (k === 'slam' && td > 9) k = 'rain'; if (k === 'summon' && [...this.mobs.values()].filter(q => q.tag === -9).length > 4) k = 'rain'; m.nextA = now + (rage ? 2300 : 3300) + Math.random() * 700; if (Math.random() < .35) this.broadcast({ t: 'say', m: m.id, text: pick(M.say) }); const v = m.v === 32 ? 0 : 5;
      if (k === 'slam') { m.tele = { at: now + 1150 }; this.broadcast({ t: 'x', k: 'fjump', id: m.id, ms: 1150 }); this.sBomb(m.x, m.z, 1150, 7.5, v, 20, m.y); }
      if (k === 'leap') { m.tele = { k, at: now + 1200, x: t.x, z: t.z }; this.broadcast({ t: 'x', k: 'fjump', id: m.id, ms: 1200 }); this.sBomb(t.x, t.z, 1200, 5.5, v, 20, t.y); }
      if (k === 'charge') { m.tele = { k, at: now + 850, dx: dx / td, dz: dz / td, hit: new Set() }; this.broadcast({ t: 'x', k: 'stele', id: m.id, a: 'charge', x: r2(m.x), y: r2(m.y), z: r2(m.z), r: 4, ms: 850, ry: r2(m.ry) }); }
      if (k === 'ring') { const n = rage ? 18 : 13, a0 = Math.random(); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, pr = { pid: this.projId++, o: 0, bone: 1, k: 'spit', x: r2(m.x + Math.sin(a) * m.rad), y: r2(m.y + 2.4), z: r2(m.z + Math.cos(a) * m.rad), vx: r2(Math.sin(a) * 13), vy: 4.6, vz: r2(Math.cos(a) * 13), t: 0, why: 'guard' }; this.proj.push(pr); this.broadcast({ ...pr, t: 'proj' }); } this.broadcast({ t: 'matk', id: m.id }); }
      if (k === 'rain') { this.broadcast({ t: 'matk', id: m.id }); for (const p of live) for (let i = 0; i < (rage ? 3 : 2); i++) setTimeout(() => { if (this.mobs.has(m.id) && !p.sleep) this.sBomb(p.x + (i ? (Math.random() - .5) * 7 : 0), p.z + (i ? (Math.random() - .5) * 7 : 0), 1000, 2.8, v, 14, p.y); }, i * 420); }
      if (k === 'summon') for (let i = 0; i < 2 + Math.min(3, live.length); i++) { const a = Math.random() * 6.283, q = this.sMin(m.x + Math.cos(a) * 5, m.z + Math.sin(a) * 5, false, 1); if (q) { q.tag = -9; this.fMake(q, i ? 23 : M.add); } }
      return;
    }
    if (td > m.rad + 1.4) { m.st = 1; m.to = t; this.moveMob(m, dx / td, dz / td, M.spd * (rage ? 1.4 : 1), dt); } else if (now > m.atk) { m.atk = now + 1900; this.fWind(m, t, 13, m.rad + 2.2, 600, 'guard', 1.8); }
  };
  R.fMegaHit = function (m, dmg, by) {
    if (!this.mobs.has(m.id) || !by) return; if (by.buff && by.buff.strong > Date.now()) dmg *= 2; dmg = Math.min(dmg, m.hp); m.hp -= dmg; const e = m.dm.get(by.uid) || { n: by.name, d: 0 }; e.d += dmg; m.dm.set(by.uid, e); m.last = Date.now();
    if (m.dm.size > m.hpn) { m.hpn = m.dm.size; m.hp0 += 1100; m.hp += 1100; } this.broadcast({ t: 'mhit', id: m.id, hp: Math.max(0, m.hp) / m.hp0 }); if (m.hp > 0) return;
    const M = MEGA[m.v], L = [...m.dm].sort((a, b) => b[1].d - a[1].d), sum = L.reduce((s, q) => s + q[1].d, 0); this.mega = 0; this.fGone(m); for (const q of [...this.mobs.values()]) if (q.tag === -9) this.fGone(q);
    this.broadcast({ t: 'x', k: 'fb', b: null }); this.sys(`${M.n} повержен! Больше всех постарался ${L[0][1].n}`); const res = L.slice(0, 5).map(([, q]) => [q.n, Math.round(q.d / sum * 100)]);
    L.forEach(([uid, q], i) => { const p = [...this.players.values()].find(v => v.uid === uid); if (!p) return; const part = q.d / sum, g = 12 + (i ? 0 : 8); this.curAct = ''; this.xGive(p, g); const l = this.sLoot(p, 3), w = part > .03 ? this.sPrize(p) : null; this.addXp(p, 90); this.sScore(p, 8); this.xTrack(p, 'mega'); this.sendTo(p, { t: 'x', k: 'fbe', v: m.v, res, gem: g, l, w, pl: i }); }); markProf();
  };

  // ---------- обёртки ----------
  const MIX = [[20], [20, 20, 23], [20, 22, 23], [20, 22, 26, 27], [20, 24, 22, 26, 25], [24, 22, 23, 26, 25, 27]];
  R.gWave = function (s, r) { o.gWave.call(this, s, r); if (r.i % 5) { const P = MIX[Math.min(MIX.length - 1, r.i / 2 | 0)]; for (const m of this.mobs.values()) if (m.gm === 'arena' && !m.big && m.v === 20) { const v = pick(P); if (v !== 20) { const k = m.hp / 55; this.fMake(m, v); m.hp = m.hp0 = Math.round(m.hp0 * k); } } } };
  R.gEvent = function (k) { if (k !== 'raid' && k !== 'boss') return o.gEvent.call(this, k); this.broadcast({ t: 'x', k: 'gs', s: this.gNext(), go: k }); if (k === 'boss') return this.fBoss(); for (const p of this.players.values()) { const b = p.prof.bed && p.prof.bed[this.seed]; if (b && !p.game && !p.sleep && hyp((b[0] + .5) * BS - p.x, (b[2] + .5) * BS - p.z) < 45) this.sendTo(p, { t: 'x', k: 'gi', g: 'raid', n: '' }); } };
  R.tick = function (dt) {
    o.tick.call(this, dt); const now = Date.now(); if (this.shots && this.shots.length) this.fShots(dt); if (this.raid) { if (now > (this.raidT || 0)) { this.raidT = now + 400; this.fTickR(now); } }
    if (this.burning && this.burning.size && now > (this.burnT || 0)) { this.burnT = now + 500; for (const m of [...this.burning]) { if (now > m.burn || !this.mobs.has(m.id)) { this.burning.delete(m); continue; } m.burnHit = 1; this.damageMob(m, 5, this.byId(m.burnBy), 0, 0); m.burnHit = 0; } }
  };
  R.everySecond = function (now) {
    o.everySecond.call(this, now); if (this.mega && this.tickN % 2 === 0) { const b = this.fBossPub(); if (b) this.broadcast({ t: 'x', k: 'fb', b }); else { this.mega = 0; this.broadcast({ t: 'x', k: 'fb', b: null }); } }
    if (!this.S || !this.night()) return; // ночью вокруг бродят новые враги, но не толпой
    for (const p of this.players.values()) { if (p.game || p.sleep || p.y < -3 || p.jailUntil > now || p.role === 8 || this.raid || this.safe(p.x, p.z) || this.W.townAt(p.x, p.z, 6) || now < (p.fNight || 0) || hyp(p.x, p.z) < 60) { if (!p.fNight) p.fNight = now + 25e3; continue; } p.fNight = now + (45 + Math.random() * 45) * 1000; let c = 0; for (const m of this.mobs.values()) if (m.min && hyp(m.x - p.x, m.z - p.z) < 45) c++; if (c > 3) continue; const v = pick([22, 23, 26, 27, 24]), n = v === 27 || v === 23 ? 2 : 1; for (let i = 0; i < n; i++) for (let q = 0; q < 12; q++) { const a = Math.random() * 6.283, d = 20 + Math.random() * 7, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (!this.sFree(x, z, .8) || this.safe(x, z) || this.W.townAt(x, z, 4)) continue; const m = this.sMin(x, z, false, 1); if (m) { this.fMake(m, v); m.until = now + 100e3; } break; } }
  };
  R.add = function (ws, me) { o.add.call(this, ws, me); if (this.raid) this.sendTo(me, { t: 'x', k: 'fr', r: this.fPubR() }); const b = this.fBossPub(); if (b) this.sendTo(me, { t: 'x', k: 'fb', b, go: 1 }); };
  R.xMsg = function (me, m, now, busy) {
    if (m.a === 'fraid') { if (now - (me.cd.frd || 0) > 800) { me.cd.frd = now; this.fRaid(me); } return; }
    if (process.env.DEBUG && m.a === 'fdbg') { if (m.bed) (me.prof.bed = me.prof.bed || {})[this.seed] = [Math.floor(me.x / BS), 0, Math.floor(me.z / BS)]; if (m.hp) { me.hp = 100; this.sendHp(me); } if (m.fast && this.raid) this.raid.next = 0; if (m.boss) this.fBoss(m.boss); if (m.foe) { const q = this.sMin(me.x + (m.dx || 5), me.z + (m.dz || 0), false, 1, m.y); this.fMake(q, m.foe); if (q && m.still) q.until = now + 9e6; } if (m.kill) for (const q of [...this.mobs.values()]) if (q.kind === KIND && (q.min || q.mega)) q.mega ? this.fMegaHit(q, m.kill, me) : this.damageMob(q, 9999, null, 0, 0); if (m.heart) this.fHeart(m.heart); if (m.clear) for (const q of [...this.mobs.values()]) if (q.min) this.fGone(q); return; }
    return o.xMsg.call(this, me, m, now, busy);
  };
};
