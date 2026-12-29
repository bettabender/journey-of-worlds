// Файлы игры: отдаём сжатыми заранее, а адрес с отпечатком (?v=…) браузер хранит год и заново не спрашивает.
// Файл поменялся — меняется и отпечаток в главной странице, поэтому старое из памяти браузера не всплывёт.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const all = new Map(), queue = []; let busy = false; // имя файла → { at, data, tag, br }
const C = zlib.constants, TEXT = /\.(js|css|svg)$/;
function pump() { // сжимаем по одному и не в основном потоке: игра на сервере этого не замечает
  if (busy) return; const a = queue.shift(); if (!a) return; busy = true;
  zlib.brotliCompress(a.data, { params: { [C.BROTLI_PARAM_QUALITY]: 11, [C.BROTLI_PARAM_LGWIN]: 22, [C.BROTLI_PARAM_SIZE_HINT]: a.data.length, [C.BROTLI_PARAM_MODE]: C.BROTLI_MODE_TEXT } }, (e, b) => { if (!e) a.br = b; busy = false; pump(); });
}
function get(f) { // свежая копия файла; null — файла нет
  try {
    const full = path.join(__dirname, f), st = fs.statSync(full), at = st.mtimeMs + ':' + st.size; let a = all.get(f); if (a && a.at === at) return a;
    const data = fs.readFileSync(full); a = { at, data, tag: crypto.createHash('sha1').update(data).digest('base64url').slice(0, 12), br: null }; all.set(f, a);
    if (TEXT.test(f)) { queue.push(a); pump(); } return a;
  } catch (e) { return null; }
}
// "/game.js" в странице → "/game.js?v=отпечаток"
const stamp = (html, files) => html.replace(/"(\/[\w.-]+\.(?:js|css))"/g, (s, u) => { const a = files[u] && get(files[u]); return a ? `"${u}?v=${a.tag}"` : s; });
function serve(req, res, f, type) {
  const a = get(f); if (!a) { res.writeHead(500); return res.end(); }
  const [, q = ''] = req.url.split('?'), etag = 'W/"' + a.tag + '"', cache = f.endsWith('.bin') ? 'public, max-age=2592000' : q === 'v=' + a.tag ? 'public, max-age=31536000, immutable' : 'no-cache';
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, { ETag: etag, 'Cache-Control': cache, Vary: 'Accept-Encoding' }); return res.end(); }
  const br = a.br && /\bbr\b/.test(req.headers['accept-encoding'] || ''), body = br ? a.br : a.data;
  res.writeHead(200, { ETag: etag, 'Content-Type': type, 'Cache-Control': cache, Vary: 'Accept-Encoding', 'Content-Length': body.length, ...(br ? { 'Content-Encoding': 'br' } : {}) }); res.end(req.method === 'HEAD' ? undefined : body);
}
module.exports = { get, stamp, serve };
