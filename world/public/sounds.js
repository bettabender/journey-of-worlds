// Живые звуки вместо синтезированных. Записи CC0, список авторов — world/SOUNDS.txt.
// Всё лежит в одном sounds.bin; если он не загрузился или выключен в настройках, играет старый синтез.
window.SMP = (() => {
  const clips = {}, last = {}, ALIAS = { 20: 'quack', 22: 'bark' }, EVEN = new Set(['levelup', 'fanfare', 'score', 'finish', 'heal', 'chat', 'click', 'pop', 'thunder']);
  let S = null, on = true, state = 0; // 0 — не грузили, 1 — грузим, 2 — готово, 3 — не вышло
  const key = (name, o) => typeof name === 'number' ? ALIAS[name] || 'v' + name : name === 'step' ? 'step.' + (o.s || 'grass') : name;
  const fade = (g, v) => g.gain.setTargetAtTime(v, S.ctx.currentTime, .3);
  function mix() { if (S) for (const l of Object.values(S.loops)) if (l.s) { fade(l.s, on ? l.sg : 0); if (l.o) fade(l.o, on ? 0 : 1); } }
  async function load() {
    if (state || !S || !on) return; state = 1;
    try {
      const r = await fetch('/sounds.bin?v=be91c434', { priority: 'low' }); if (!r.ok) throw Error(r.status); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), c = S.ctx;
      for (const h of H) {
        const a = await c.decodeAudioData(b.slice(4 + n + h.o, 4 + n + h.o + h.l));
        if (h.n[0] !== '~') { const d = a.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .012) i++; (clips[h.n] ||= []).push({ a, g: h.g, at: Math.max(0, i / a.sampleRate - .002) }); continue; } // кодек добавляет тишину в начало
        const k = h.n.slice(1), l = S.loops[k] ||= { v: 0 }, s = c.createBufferSource(); if (!l.g) { l.g = c.createGain(); l.g.gain.value = 0; l.g.connect(S.master); }
        l.s = c.createGain(); l.s.gain.value = 0; l.sg = h.g; s.buffer = a; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + h.t; s.connect(l.s); l.s.connect(l.g); s.start(0, .15);
      }
      state = 2; mix();
    } catch (e) { state = 3; console.warn('Живые звуки не загрузились, играет синтез:', e); }
  }
  return {
    init(snd, v) { S = snd; on = v !== false; load(); },
    set(v) { on = v !== false; if (state === 3) state = 0; load(); mix(); },
    get ready() { return state === 2; }, get on() { return on; }, clips,
    play(name, o = {}) {
      if (!on || !S) return false; const k = key(name, o), A = clips[k]; if (!A) return false;
      let i = Math.floor(Math.random() * A.length); if (A.length > 1 && i === last[k]) i = (i + 1) % A.length; last[k] = i;
      const c = S.ctx, q = A[i], s = c.createBufferSource(), g = c.createGain(); s.buffer = q.a; s.playbackRate.value = EVEN.has(k) ? 1 : .94 + Math.random() * .12; g.gain.value = q.g * (name === 'step' && o.v || 1);
      s.connect(g); g.connect(S.dest || S.spat || S.master); s.start(0, q.at); return true;
    },
  };
})();
