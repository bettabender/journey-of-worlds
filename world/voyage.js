// Море и небо: острова с кладами, пираты, кракен, пушка корабля, полёты.
module.exports = (Room, D) => {
  const { VEH, BS, isVeh, num, r2, wrap, mobHits, seatHeight, mobBody, MAXHP, TICK } = D, R = Room.prototype;
  MAXHP[33] = 600; MAXHP[34] = 420;
  const o = { handle: R.handle, hurt: R.hurt, stepVehicle: R.stepVehicle, add: R.add }, ISL_RESPAWN = 15 * 60e3;
  const byVeh = (r, p) => { const c = r.mobs.get(p.riding || p.seat); return c && isVeh(c.kind) ? c : null; };

  // ---------- острова ----------
  // Ищем сушу, окружённую водой, по нескольку рядов в секунду, чтобы не тормозить мир.
  R.xIslScan = function () {
    const S = this.islS || (this.islS = { x: -1000, L: [] }), W = this.W; if (S.done) return;
    for (let n = 0; n < 6 && S.x <= 1000; n++, S.x += 12) for (let z = -1000; z <= 1000; z += 12) {
      const x = S.x, h = W.height(x, z); if (h < 1 || S.L.length >= 40 || S.L.some(q => Math.hypot(q.x - x, q.z - z) < 60)) continue;
      for (const r of [18, 28, 38]) { let w = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; if (W.height(x + Math.cos(a) * r, z + Math.sin(a) * r) < -.6) w++; } if (w >= 11) { S.L.push({ x, z, at: 0 }); break; } }
    }
    if (S.x > 1000) { S.done = true; this.xIslSend(); }
  };
  R.xIslSend = function (p) { const S = this.islS; if (!S || !S.done) return; const m = { t: 'x', k: 'isl', l: S.L.map(q => [q.x, q.z, q.id && this.chests.has(q.id) ? 1 : 0]) }; p ? this.sendTo(p, m) : this.broadcast(m); };
  R.xIslChests = function (now) {
    let ch = false;
    for (const q of this.islS.L) { if (q.id && this.chests.has(q.id)) continue; if (q.id) { q.id = 0; q.at = now + ISL_RESPAWN; ch = true; } if (now < q.at) continue;
      for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = Math.random() * 5, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (this.W.height(x, z) < .6 || this.W.obsNear(x, z).some(b => mobHits(x, this.W.ground(x, z), z, { r: .8, h: 1 }, b))) continue;
        const c = { id: this.chestId++, x: r2(x), z: r2(z), ry: r2(Math.random() * 6.28), isl: 1 }; this.chests.set(c.id, c); this.broadcast({ t: 'chest+', c }); q.id = c.id; ch = true; break; } }
    if (ch) this.xIslSend();
  };
  R.add = function (ws, me) { o.add.call(this, ws, me); this.xIslSend(me); };
  R.handle = function (ws, me, m, now) {
    const c = m.t === 'chest' ? this.chests.get(m.id) : null; o.handle.call(this, ws, me, m, now);
    if (c && c.isl && !this.chests.has(c.id)) { this.setGems(me, me.gems + 8); this.toast(me, `🏝 Клад с острова: +8 ✦, ${this.xLoot(me, 3)}`); this.xIslChests(now); }
  };

  // ---------- полёты ----------
  // Опора под аппаратом: земля, вода или крыша из блоков, но не выше самого аппарата.
  R.airFloor = function (x, z, y) { const W = this.W; let g = W.ground(x, z); const l = W.waterLevel(x, z); if (l !== null && l - .1 > g) g = l - .1; for (const b of this.blockObs(x, z)) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.top > g && b.top <= y + .6) g = b.top; return g; };
  R.xAirMove = function (m, x, y, z, req, now) {
    const el = Math.min(1, Math.max(0, now - (m.airAt || now)) / 1000); m.airAt = now; if (req > 16) return false;
    const cap = 14 * el + .8, want = Math.max(m.y - cap, Math.min(m.y + cap, y)), body = this.bodyOf(m), obs = this.W.obsNear(m.x, m.z).filter(b => !mobHits(m.x, m.y, m.z, body, b)), ny = Math.min(92, Math.max(this.airFloor(x, z, want), want));
    const q = this.W.mobTrace(m, x, z, body, obs, ny); m.x = q.x; m.y = q.y; m.z = q.z; return !q.hit;
  };
  R.stepVehicle = function (m, dt, now) {
    if (VEH[m.kind].air && !m.rider) { const f = this.airFloor(m.x, m.z, m.y); if (m.y > f + .02) { m.y = Math.max(f, m.y - (m.kind === 37 ? 5 : 2.4) * dt); this.blocksDirty = true; } }
    o.stepVehicle.call(this, m, dt, now);
  };

  // ---------- море ----------
  R.xMsg3 = function (me, m, now, busy, cool, toast) {
    if (m.a !== 'cannon') return false;
    const s = byVeh(this, me), a = num(m.r, -10, 10); if (busy || !s || s.kind !== 36 || a === null || now < (s.gunT || 0)) return true;
    s.gunT = now + 1400; const up = Math.max(2, Math.min(9, +m.u || 5)), dx = Math.sin(a), dz = Math.cos(a), pr = { pid: this.projId++, o: me.id, k: 'cannon', dmg: 55, x: s.x + dx * 3, y: s.y + 2, z: s.z + dz * 3, vx: dx * 34, vy: up, vz: dz * 34, t: 0 };
    this.proj.push(pr); this.broadcast({ ...pr, t: 'proj' }); this.broadcast({ t: 'x', k: 'boom', x: r2(pr.x), y: r2(pr.y), z: r2(pr.z) }); return true;
  };
  R.hurt = function (p, dmg, dx, dz, why, k) { if (p && (why === 'cannon' || why === 'kraken')) { const c = byVeh(this, p); if (c) { this.xCrash(c, why === 'kraken' ? 13 : 9, this.byId(c.rider)); k = 0; } } return o.hurt.call(this, p, dmg, dx, dz, why, k); };
  const deep = (W, x, z, d) => W.height(x, z) < -d;
  R.xSea = function (kind, p) {
    const W = this.W; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 24 + Math.random() * 18, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (![0, 1.57, 3.14, 4.71].every(b => deep(W, x + Math.cos(b) * 3, z + Math.sin(b) * 3, 1.2))) continue;
      const m = this.spawnMob(kind, x, z); m.y = this.W.waterLevel(x, z) ?? 0; m.xEnd = Date.now() + 360000; m.ry = Math.random() * 6; m.gunT = Date.now() + 5000;
      this.sys(kind === 33 ? `Вода бурлит… Кракен поднялся рядом с кораблём игрока ${p.name}! Пушка — F` : `Пираты на горизонте рядом с игроком ${p.name}! Их корабль набит сокровищами`); return m; }
    return null;
  };
  R.stepSea = function (m, dt, now, players) {
    const W = this.W, kr = m.kind === 33, need = kr ? 1.1 : 1; let t = null, td = 75, any = false;
    for (const p of players) { const d = Math.hypot(p.x - m.x, p.z - m.z); if (d < 120) any = true; if (p.sleep || p.jailUntil > now || p.y > 12 || !deep(W, p.x, p.z, .8)) continue; if (d < td) { td = d; t = p; } }
    if (!any || now > (m.xEnd || 0)) { this.mobs.delete(m.id); this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: m.kind }); if (any) this.sys(kr ? 'Кракен ушёл на глубину' : 'Пираты уплыли'); return; }
    let want = m.ry, spd = 1.2; const T = t ? Math.atan2(t.x - m.x, t.z - m.z) : 0;
    if (t) { if (kr) { want = T; spd = td > 6 ? 5.2 : 0; } else { m.side = m.side || (Math.random() < .5 ? 1 : -1); want = T + (td > 24 ? 0 : td < 13 ? 2.4 : 1.5) * m.side * (td > 24 ? 0 : 1); spd = 5.6; } }
    else if (now > (m.turnAt || 0)) { m.turnAt = now + 4000; m.wander = m.ry + (Math.random() - .5) * 2; } if (!t) want = m.wander ?? m.ry;
    let go = null; for (const d of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const a = want + d; if (deep(W, m.x + Math.sin(a) * 4.5, m.z + Math.cos(a) * 4.5, need) && deep(W, m.x + Math.sin(a) * 2, m.z + Math.cos(a) * 2, need)) { go = a; if (Math.abs(d) > 1.2) m.side = -(m.side || 1); break; } }
    if (go !== null && spd) { m.ry = wrap(m.ry + Math.max(-1.3 * dt, Math.min(1.3 * dt, wrap(go - m.ry)))); const a = kr ? go : m.ry, nx = m.x + Math.sin(a) * spd * dt, nz = m.z + Math.cos(a) * spd * dt; if (deep(W, nx, nz, .8)) { m.x = nx; m.z = nz; } } else if (t && kr) m.ry = wrap(m.ry + wrap(T - m.ry) * Math.min(1, dt * 3));
    m.y = (W.waterLevel(m.x, m.z) ?? 0) - (kr ? 0 : .25); m.st = spd > 2 ? 1 : 0;
    if (!t || now < (m.gunT || 0)) return;
    if (kr) { if (td < 8.5) { m.gunT = now + 2600; this.broadcast({ t: 'matk', id: m.id }); for (const p of players) { const d = Math.hypot(p.x - m.x, p.z - m.z) || 1; if (d < 8.5 && p.y < m.y + 8 && !p.sleep) this.hurt(p, 13, (p.x - m.x) / d, (p.z - m.z) / d, 'kraken', .6); } } }
    else if (td < 45) { m.gunT = now + 3200; this.broadcast({ t: 'matk', id: m.id }); const T2 = td / 22, px = t.x + (t.vx || 0) * T2 * .6 + (Math.random() - .5) * 2, pz = t.z + (t.vz || 0) * T2 * .6 + (Math.random() - .5) * 2, a = Math.atan2(px - m.x, pz - m.z), y = m.y + 2.2;
      const pr = { pid: this.projId++, o: 0, k: 'cannon', bone: 1, why: 'cannon', x: m.x + Math.sin(a) * 3, y, z: m.z + Math.cos(a) * 3, vx: Math.sin(a) * 22, vy: (t.y + .8 - y) / T2 + 7 * T2, vz: Math.cos(a) * 22, t: 0 }; this.proj.push(pr); this.broadcast({ ...pr, t: 'proj' }); this.broadcast({ t: 'x', k: 'boom', x: r2(pr.x), y: r2(y), z: r2(pr.z) }); }
  };
  R.xSeaLoot = function (m) {
    if (m.kind !== 33 && m.kind !== 34) return;
    for (const id of m.hitters) { const p = this.byId(id); if (!p) continue; this.curAct = ''; this.xTrack(p, 'sea'); const got = this.xLoot(p, m.kind === 33 ? 5 : 4); this.toast(p, (m.kind === 33 ? 'Кракен отпустил сокровища: ' : 'Добыча с пиратского корабля: ') + got); if (m.kind === 34 && !p.prof.treasure) this.giveTreasureMap(p); }
  };
  R.xSecond2 = function (now, list) {
    if (!list.length) return; if (!this.islS || !this.islS.done) this.xIslScan(); else if (now > (this.islT || 0)) { this.islT = now + 20000; this.xIslChests(now); }
    for (const p of list) { const c = byVeh(this, p); if (!c || !VEH[c.kind].boat || c.rider !== p.id || !deep(this.W, p.x, p.z, 1.5)) continue; p.seaT = (p.seaT || 0) + 1;
      if (p.seaT < 40 || now < (this.seaAt || 0) || Math.random() > 1 / 90 || [...this.mobs.values()].some(m => m.kind === 33 || m.kind === 34)) continue;
      const k = c.kind === 36 && Math.random() < .5 ? 33 : 34; if (c.kind === 35 && Math.random() > .3) { this.seaAt = now + 120000; continue; } if (this.xSea(k, p)) { this.seaAt = now + 480000; p.seaT = 0; } }
  };
};
