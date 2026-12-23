// Счётчики дополнительных достижений. Подключается последним: оборачивает готовые методы комнаты.
module.exports = (Room, D) => {
  const { VEH, isVeh, lvlOf, markProf } = D, R = Room.prototype;
  const o = {}; for (const k of ['handle', 'addItem', 'faint', 'endEvent', 'broadcast', 'spawnVehicle', 'everySecond']) o[k] = R[k];
  // расстояния копим и засчитываем по 20 м, чтобы не дёргать профиль на каждом шаге
  const far = (r, p, k, d) => { const q = p.xfar || (p.xfar = {}); q[k] = (q[k] || 0) + d; if (q[k] >= 20) { r.xTrack(p, k, q[k]); q[k] = 0; } };
  // достижения «дойти до уровня»: хранится лучшее значение, а не сумма
  R.xMax = function (p, k, v) { const was = (p.prof.st || {})[k] || 0; if (v > was) this.xTrack(p, k, v - was); };
  const parts = t => t ? [t.e, t.t, t.s, t.n].join() : '0,0,0,0';

  R.handle = function (ws, me, m, now) {
    if (m.t === 'move') {
      const x = me.x, z = me.z, id = me.riding, c = id && this.mobs.get(id), cx = c && c.x, cz = c && c.z;
      o.handle.call(this, ws, me, m, now);
      if (me.sleep || me.cuffedBy || me.jailUntil > now) return;
      if (c && me.riding === id) {
        const d = Math.hypot(c.x - cx, c.z - cz); if (!(d > .01 && d < 20)) return;
        if (!isVeh(c.kind)) far(this, me, 'horse', d); else if (c.pass && c.pass.length) far(this, me, 'taxi', d * c.pass.length);
      } else if (!id && !me.riding && !me.seat) {
        const d = Math.hypot(me.x - x, me.z - z); if (d > .01 && d < 3) far(this, me, me.y < -.2 && this.W.waterDepth(me.x, me.z) > .7 ? 'swim' : 'walk', d);
      }
      return;
    }
    const a = m.t === 'x' || m.t === 'act' ? m.a : '', mob = (m.t === 'act' || a === 'tune') && Number.isInteger(m.id) ? this.mobs.get(m.id) : null;
    const own = mob && mob.owner, tu = mob && a === 'tune' ? [parts(mob.tu), mob.tu ? mob.tu.hp : 100] : null, chest = m.t === 'chest' ? this.chests.get(m.id) : null, map = me.prof.treasure, ride = me.riding || me.seat, craft = ride && this.mobs.get(ride);
    const key = m.t === 'place' && m.k >= 61 && m.k <= 94 ? this.bkey(m.x, m.y, m.z) : null, free = key && !this.blocks.has(key);
    o.handle.call(this, ws, me, m, now);
    if (key && free && this.blocks.has(key)) this.xTrack(me, 'el');
    if (chest && !this.chests.has(chest.id)) { this.xTrack(me, 'chest'); if (chest.isl) this.xTrack(me, 'isle'); }
    if (map && !me.prof.treasure) this.xTrack(me, 'tmap');
    if (mob && !isVeh(mob.kind) && own !== me.id && mob.owner === me.id) this.xTrack(me, 'tame');
    if (tu && mob.tu) { if (parts(mob.tu) !== tu[0]) this.xTrack(me, 'tune'); if (mob.tu.hp > tu[1]) this.xTrack(me, 'repair'); }
    if (m.t === 'emote' && now - (me.cd.xemo || 0) > 3000) { me.cd.xemo = now; this.xTrack(me, 'emote'); }
    if (craft && isVeh(craft.kind) && VEH[craft.kind].air && !me.riding && !me.seat && craft.y - this.airFloor(craft.x, craft.z, craft.y) > 4) this.xTrack(me, 'chute');
  };
  R.addItem = function (p, k, n) {
    o.addItem.call(this, p, k, n);
    if (k === 'butterfly' && n > 0 && this.curAct === 'net') this.xTrack(p, 'bug');
    if (k === 'sapling' && n < 0 && this.curAct === 'tplant') this.xTrack(p, 'plant');
  };
  R.spawnVehicle = function (kind, x, z, ry, q) {
    const c = o.spawnVehicle.call(this, kind, x, z, ry, q);
    if (this.curAct === 'vbuild' && q && q.cown) for (const p of this.players.values()) if (p.uid === q.cown) this.xTrack(p, 'build');
    return c;
  };
  R.faint = function (p, why) { p.xNight = false; o.faint.call(this, p, why); this.xTrack(p, 'faint'); };
  R.endEvent = function () {
    const was = [...this.players.values()].map(p => [p, p.gems]); o.endEvent.call(this);
    for (const [p, g] of was) if (p.gems > g) this.xTrack(p, 'win');
  };
  R.broadcast = function (m, ...r) {
    if (m.t === 'goal' && m.by) for (const p of this.players.values()) if (p.name === m.by) this.xTrack(p, 'goal');
    return o.broadcast.call(this, m, ...r);
  };
  R.everySecond = function (now) {
    o.everySecond.call(this, now);
    const night = this.night(), dawn = this.xWasNight && !night, dusk = this.xWasNight === false && night; this.xWasNight = night;
    for (const p of this.players.values()) {
      if (!p.prof) continue;
      if (dusk) p.xNight = true; else if (dawn && p.xNight) { p.xNight = false; this.xTrack(p, 'night'); }
      if ((p.xSec = (p.xSec || 0) + 1) % 60 === 0) this.xTrack(p, 'time');
      if (p.xSec % 5) continue;
      this.xMax(p, 'level', lvlOf(p.prof.xp)); this.xMax(p, 'star', this.xPts(p));
      const c = p.riding && this.mobs.get(p.riding); if (c && VEH[c.kind] && VEH[c.kind].air) this.xMax(p, 'sky', Math.floor(c.y));
      // края и поселения: у каждого игрока свой список уже открытых
      const t = this.W.townAt(p.x, p.z), v = p.prof.vis || (p.prof.vis = []);
      for (const k of ['b' + this.W.biomeAt(p.x, p.z), t ? this.seed + 't' + t.id : null]) if (k && !v.includes(k) && v.length < 300) { v.push(k); markProf(); this.xTrack(p, 'world'); }
    }
  };
};
