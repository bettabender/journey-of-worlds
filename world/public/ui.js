// Интерфейс: вкладки настроек и справки, закрытие окон касанием мимо, место под сообщения на телефоне
(() => {
  const $ = id => document.getElementById(id), touch = document.body.classList.contains('tch');
  function tabs(bar, body) {
    const show = v => {
      for (const b of $(bar).children) b.setAttribute('aria-pressed', b.value === v);
      for (const s of $(body).children) if (s.dataset.tab) s.hidden = s.dataset.tab !== v;
      $(body).scrollTop = 0;
    };
    for (const b of $(bar).children) b.onclick = () => show(b.value);
    return show;
  }
  const setTab = tabs('setTabs', 'setBody'), helpTab = tabs('helpTabs', 'helpBody');
  setTab('main');
  // справка открывается на том, чем человек играет прямо сейчас
  const mine = () => helpTab(document.body.classList.contains('pad') ? 'pad' : touch ? 'touch' : 'keys');
  mine();
  if (touch) $('helpTabs').querySelector('[value=keys]').hidden = true;
  let was = $('helpModal').hidden;
  new MutationObserver(() => { const h = $('helpModal').hidden; if (was && !h) mine(); was = h; }).observe($('helpModal'), { attributes: true, attributeFilter: ['hidden'] });
  $('padHelp').addEventListener('click', () => setTimeout(() => helpTab('pad')));
  // касание мимо окна закрывает его, но только если палец и опустился мимо
  const OUT = ['worlds', 'roleModal', 'bookModal', 'xModal', 'setModal', 'helpModal', 'shopModal', 'pocketModal', 'palette', 'emotePicker'];
  for (const id of OUT) { const m = $(id); let own = false; m.addEventListener('pointerdown', e => { own = e.target === m; }); m.addEventListener('click', e => { if (own && e.target === m) m.hidden = true; own = false; }); }
  $('chatX').onclick = () => { $('msg').blur(); document.body.classList.remove('chatOpen'); };
  // нижний край правых панелей: под ним встают сообщения
  if (touch) { const side = $('side'), put = () => { const b = side.getBoundingClientRect().bottom; if (b > 0) document.body.style.setProperty('--sideB', Math.round(b) + 'px'); }; new ResizeObserver(put).observe(side); addEventListener('resize', put); }
})();
