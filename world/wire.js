// Что и как часто сервер шлёт игрокам о движении. Новая страница при входе говорит d: 1 — ей идут только изменения,
// а далёкие звери и люди обновляются реже. Страница постарше получает прежний полный снимок.
const zlib = require('zlib');
module.exports = (Room, { isVeh, BOSS, MAXHP, r2 }) => {
  const R = Room.prototype;
  // всё, кроме места и занятия: меняется редко
  const rest = (room, m, me, now) => [m.baby > now ? m.v | 16 : m.v, m.rider, m.owner, m.name, isVeh(m.kind) ? room.vinfo(m, me) : m.lvl | 0, ...(m.car ? [m.car] : m.hp0 || BOSS.has(m.kind) ? [0, Math.max(0, Math.round(m.hp)), Math.round(m.hp0 || MAXHP[m.kind])] : [])];
  R.sendState = function (now) {
    const n = this.tickN, ball = this.ball, withMobs = n % 2 === 0, half = n >> 1;
    const pl = [...this.players.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.ry), p.mv, ...(p.hp < 99.5 ? [Math.max(0, Math.round(p.hp))] : [])]); // здоровье — только если не полное
    const tor = this.tors.map(t => [t.id, r2(t.x), r2(t.z)]), b = [r2(ball.x), r2(ball.y), r2(ball.z), r2(ball.vx), r2(ball.vy), r2(ball.vz)];
    const mobs = withMobs ? [...this.mobs.values()] : [], near = (m, me) => Math.abs(m.x - me.x) < 120 && Math.abs(m.z - me.z) < 120;
    let light = null, P = null, B = '', T = ''; const shared = new Map();
    for (const [ws, me] of this.players) {
      if (ws.readyState !== 1) continue;
      if (!ws.delta) {
        if (!withMobs) { ws.send(light ||= JSON.stringify({ t: 's', p: pl, b, tor })); continue; }
        ws.send(JSON.stringify({ t: 's', p: pl, b, m: mobs.filter(m => near(m, me)).map(m => [m.id, m.kind, r2(m.x), r2(m.y), r2(m.z), r2(m.ry), m.st, ...rest(this, m, me, now)]), tor })); continue;
      }
      if (!P) { P = pl.map(q => JSON.stringify(q)); B = JSON.stringify(b); T = JSON.stringify(tor); }
      const D = ws.seen ||= { p: new Map(), m: new Map(), b: '', t: '' }, all = (half + me.id) % 20 === 0 && withMobs, out = []; // раз в две секунды — всё целиком, на случай рассинхрона
      const ps = []; pl.forEach((q, i) => {
        const was = D.p.get(q[0]); if (!all && (was === P[i] || was && (n + q[0]) % 4 && q[0] !== me.id && Math.hypot(q[1] - me.x, q[3] - me.z) > 110)) return;
        D.p.set(q[0], P[i]); ps.push(P[i]);
      });
      if (all && D.p.size > pl.length) { const live = new Set(pl.map(q => q[0])); for (const id of D.p.keys()) if (!live.has(id)) D.p.delete(id); }
      if (ps.length) out.push('"p":[' + ps.join() + ']'); if (all || D.b !== B) { D.b = B; out.push('"b":' + B); } if (all || D.t !== T) { D.t = T; out.push('"tor":' + T); }
      if (withMobs) {
        const ms = []; let cars = false; const live = new Set();
        for (const m of mobs) {
          if (!near(m, me)) continue; live.add(m.id); const was = D.m.get(m.id), veh = isVeh(m.kind); if (veh) cars = true;
          let sig = veh ? null : shared.get(m); if (sig === null || sig === undefined) { sig = JSON.stringify(rest(this, m, me, now)).slice(1); if (!veh) shared.set(m, sig); }
          const pos = r2(m.x) + ',' + r2(m.y) + ',' + r2(m.z) + ',' + r2(m.ry) + ',' + m.st;
          if (!all && was && was.sig === sig && was.kind === m.kind) {
            if (was.pos === pos) continue; const d = veh || m.rider ? 0 : Math.hypot(m.x - me.x, m.z - me.z); if (d > 55 && (half + m.id) % (d > 90 ? 4 : 2)) continue;
            was.pos = pos; ms.push('[' + m.id + ',' + pos + ']'); continue;
          }
          D.m.set(m.id, { sig, pos, kind: m.kind }); ms.push('[' + m.id + ',' + m.kind + ',' + pos + ',' + sig);
        }
        const gone = []; for (const id of D.m.keys()) if (!live.has(id)) { gone.push(id); D.m.delete(id); }
        if (all) out.push('"all":1'); if (gone.length) out.push('"x":[' + gone.join() + ']'); if (ms.length || all || cars) out.push('"m":[' + ms.join() + ']');
      }
      if (out.length) ws.send('{"t":"s","d":1,' + out.join() + '}');
    }
  };
};
// Карта мира при входе весит сотни килобайт: отправляем её сжатой. Пока она сжимается, остальные сообщения ждут своей очереди.
module.exports.pack = (ws, msg) => {
  const s = JSON.stringify(msg); if (!ws.delta || s.length < 8192) return ws.send(s);
  const hold = []; ws.send = q => { hold.push(q); };
  zlib.gzip(s, { level: 6 }, (e, z) => { delete ws.send; if (ws.readyState !== 1) return; ws.send(e ? s : z); for (const q of hold) ws.send(q); });
};
