'use strict';
const { execFile } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const worker = path.join(__dirname, 'read.py');
const tracks = new Map(), pending = [];
let busy = false;

function release(car) {
  const song = car.song;
  if (!song) return;
  const pos = pending.indexOf(song); if (pos >= 0) pending.splice(pos, 1);
  car.song = null;
  tracks.delete(song.key);
  if (song.proc) song.proc.kill('SIGKILL');
  song.bytes = null;
}
function live(s) {
  return s.room.mobs.get(s.car.id) === s.car && s.room.players.size > 0 && s.car.song === s;
}
function ready(s, data) {
  if (!live(s)) {
    if (s.car.song === s) release(s.car);
    return;
  }
  const car = s.car;
  car.ytT = Date.now();
  const ms = data?.length > 32 ? data.readUInt32BE(0) : 0;
  if (ms < 1000 || ms > 1800000 || !(data.toString('ascii', 8, 12) === 'ftyp' || data.readUInt32BE(4) === 0x1a45dfa3)) {
    release(car);
    s.notify('3D недоступно для этого ролика. Включён обычный YouTube.');
    return;
  }
  s.bytes = data.subarray(4);
  s.mime = data.toString('ascii', 8, 12) === 'ftyp' ? 'audio/mp4' : 'audio/webm';
  s.end = car.ytT + ms + 350;
  s.notify('🎵 Музыка играет! Её слышно всем рядом с машиной');
}
function pump() {
  if (busy) return;
  while (pending.length) {
    const s = pending.shift();
    if (!live(s)) { if (s.car.song === s) release(s.car); continue; }
    busy = true;
    const bin = process.platform === 'win32' ? 'python' : '/usr/bin/python3';
    s.proc = execFile(bin, ['-IB', worker, s.car.yt], {
      cwd: __dirname, windowsHide: true, timeout: 40000, killSignal: 'SIGKILL',
      maxBuffer: 32 * 1024 * 1024 + 4, encoding: 'buffer',
      env: process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot, PATH: process.env.PATH } : { PATH: '/usr/bin:/bin', LANG: 'C.UTF-8' }
    }, (err, data) => {
      busy = false; s.proc = null;
      ready(s, err ? null : data);
      pump();
    });
    return;
  }
}
function start(room, car, notify) {
  release(car);
  const s = { room, car, notify, key: randomBytes(18).toString('hex'), end: Date.now() + 45000 };
  car.song = s;
  if (tracks.size >= 6 || pending.length >= 3 || !fs.existsSync(worker)) return ready(s, null);
  tracks.set(s.key, s); pending.push(s); pump();
}
function info(car, player) {
  const s = car.song;
  if (s && !s.bytes) return { loading: 1 };
  if (!car.yt) return {};
  const near = player && Math.hypot(car.x-player.x, car.z-player.z) < 48;
  return { y: [car.yt, Math.max(0, Date.now()-car.ytT)/1000, s && near ? s.key : ''] };
}
setInterval(() => {
  for (const s of tracks.values()) {
    if (live(s) && Date.now() < s.end) continue;
    if (s.car.song === s) {
      const loaded = !!s.bytes;
      release(s.car);
      if (loaded || !s.room.players.size) s.car.yt = '';
      else s.car.ytT = Date.now();
    }
  }
}, 500).unref();

// Никаких URL, путей или ID ролика в HTTP-запросе. Только случайный ключ текущего трека.
function serve(req, res) {
  const m = /^\/car-sound\/([0-9a-f]{36})$/.exec(req.url);
  const s = m && tracks.get(m[1]);
  const fail = code => { res.writeHead(code); res.end(); };
  if (!s?.bytes || !live(s) || Date.now() >= s.end) return fail(404);
  if (!['GET','HEAD'].includes(req.method)) return fail(405);
  if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403);
  const n = s.bytes.length;
  const headers = { 'Content-Type': s.mime, 'Cache-Control':'private, no-store',
    'Accept-Ranges':'bytes', 'X-Content-Type-Options':'nosniff', 'Cross-Origin-Resource-Policy':'same-origin' };
  const range = req.headers.range;
  let start = 0, end = n-1;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2])) return fail(416);
    start = match[1] ? Number(match[1]) : Math.max(0, n-Number(match[2]));
    if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
    if (start > end || start >= n) { res.setHeader('Content-Range','bytes */'+n); return fail(416); }
    headers['Content-Range'] = 'bytes '+start+'-'+end+'/'+n;
  }
  const length = end-start+1;
  if ((s.streams || 0) >= 48) return fail(429);
  headers['Content-Length'] = length;
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === 'HEAD') return res.end();
  // Ограничиваем скорость после начального буфера. При выключении трека
  // незавершённые ответы не удерживают старую дорожку в памяти.
  s.streams = (s.streams || 0) + 1;
  let timer, offset = start;
  res.once('close', () => { clearTimeout(timer); s.streams--; });
  function send() {
    if (res.destroyed) return;
    if (!s.bytes || Date.now() >= s.end) return res.destroy();
    const next = Math.min(end+1, offset+(offset === start ? 192 : 16)*1024);
    const chunk = s.bytes.subarray(offset, next);
    offset = next;
    if (next === end+1) return res.end(chunk);
    if (!res.write(chunk)) res.once('drain', send);
    else timer = setTimeout(send, 160);
  }
  send();
}
module.exports = { release, start, info, serve };
