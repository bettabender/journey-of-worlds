// ================= язык: русский / English =================
(function () {
  // Сам словарь — в i18n-en.js: тем, кто играет на русском, он не нужен и не скачивается.
  let PAIRS = [], EXACT = new Map();
  let lang = 'ru';
  try { lang = localStorage.getItem('isle-lang') || ((navigator.language || 'ru').toLowerCase().startsWith('ru') ? 'ru' : 'en'); } catch (e) {}
  const CY = /[А-Яа-яЁё]/, LET = /[А-Яа-яЁёA-Za-z]/, cache = new Map();
  function tr(s) {
    if (lang !== 'en' || typeof s !== 'string' || !CY.test(s)) return s;
    const c = cache.get(s); if (c !== undefined) return c;
    const t = s.trim(); let out;
    if (EXACT.has(t)) out = s.replace(t, EXACT.get(t));
    else {
      out = s;
      for (const [r, e] of PAIRS) {
        if (!CY.test(out)) break;
        let i = out.indexOf(r);
        while (i >= 0) {
          const b = out[i - 1], a = out[i + r.length];
          const okB = !b || !CY.test(b) || !CY.test(r[0]), okA = !a || !CY.test(a) || !CY.test(r[r.length - 1]);
          if (okB && okA) { out = out.slice(0, i) + e + out.slice(i + r.length); i = out.indexOf(r, i + e.length); } else i = out.indexOf(r, i + 1);
        }
      }
    }
    if (cache.size > 6000) cache.clear(); cache.set(s, out); return out;
  }
  window.LANG = lang; window.tr = tr;
  window.setLang = l => { try { localStorage.setItem('isle-lang', l); } catch (e) {} location.reload(); };
  document.documentElement.lang = lang;
  if (lang !== 'en') return;
  // надписи на canvas (таблички над головой, карта, пузыри)
  const P = CanvasRenderingContext2D.prototype, fT = P.fillText, sT = P.strokeText, mT = P.measureText;
  P.fillText = function (t, ...a) { return fT.call(this, window.__rawText ? t : tr(String(t)), ...a); };
  P.strokeText = function (t, ...a) { return sT.call(this, window.__rawText ? t : tr(String(t)), ...a); };
  P.measureText = function (t) { return mT.call(this, window.__rawText ? t : tr(String(t))); };
  const oPrompt = window.prompt; window.prompt = (m, d) => oPrompt.call(window, tr(m), d);
  // DOM: переводим всё, кроме чата игроков (.raw) и полей ввода
  const ATTR = ['placeholder', 'title', 'aria-label'];
  const skip = el => !el || el.closest('.raw,script,style,textarea');
  function walk(n) {
    if (n.nodeType === 3) { if (skip(n.parentElement)) return; const v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || skip(n)) return;
    for (const a of ATTR) { const v = n.getAttribute(a); if (v && CY.test(v)) n.setAttribute(a, tr(v)); }
    for (const c of n.childNodes) walk(c);
  }
  const mo = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') walk(m.target); else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName); if (v && CY.test(v) && !skip(m.target)) { const q = tr(v); if (q !== v) m.target.setAttribute(m.attributeName, q); } } else for (const n of m.addedNodes) walk(n); } });
  const start = () => { walk(document.body); document.title = tr(document.title); mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); };
  window.i18nData = l => { PAIRS = l.sort((a, b) => b[0].length - a[0].length); EXACT = new Map(l); cache.clear(); if (document.body) start(); else document.addEventListener('DOMContentLoaded', start); }; // длинные фразы раньше коротких
  document.write('<script src="' + (document.currentScript?.dataset.en || '/i18n-en.js') + '"><\/script>'); // остальные скрипты страницы подождут словарь
})();
