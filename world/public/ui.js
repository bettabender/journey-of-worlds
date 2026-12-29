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
  // Параметры относятся к устройству. Профиль игрока и раскладка геймпада остаются прежними.
  const body = document.body, panel = $('acts'), find = $('actionFind'), toggle = $('actionToggle');
  const pref = (key, box, apply) => {
    try { box.checked = localStorage.getItem(key) === '1'; } catch {}
    box.onchange = () => {
      try { localStorage.setItem(key, box.checked ? '1' : '0'); } catch {}
      apply(box.checked);
    };
    apply(box.checked);
  };
  pref('jow-compact', $('sCompact'), on => {
    body.classList.toggle('compactHUD', on);
    const b = $('compactUI'), title = window.tr(on ? 'Вернуть панели' : 'Свернуть панели');
    b.setAttribute('aria-pressed', on);
    b.title = title + (touch ? '' : ' (F2)');
    b.setAttribute('aria-label', title);
    if (on) $('statsPanel').open = false;
  });
  if (touch) pref('jow-stick', $('sFixedStick'), on => body.classList.toggle('fixedStick', on));
  $('compactUI').onclick = () => $('sCompact').click();
  $('viewUI').onclick = () => panel.querySelector('[data-a=view]').click();
  $('mini').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); $('mini').click(); }
  });
  if (!touch) {
    $('viewUI').title = window.tr('Сменить вид') + ' (C)';
    toggle.title = window.tr('Меню и поиск') + ' (F1)';
    toggle.setAttribute('aria-keyshortcuts', 'F1');
    const k = document.createElement('kbd'); k.textContent = 'F1'; toggle.append(k);
  }
  // Значки только для навигации. 3D-модели вещей рисует игра.
  const paths = {
    pockets:'M9 5V2h6v3M4 20V10a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v10H4ZM8 10h8M8 20v-6h8v6',
    map:'m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
    journal:'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6m-6 4h4',
    book:'M2 5q6-2 10 1 4-3 10-1v15q-6-2-10 1-4-3-10-1zM12 6v15',
    shop:'m3 6 6-3a3 3 0 0 0 6 0l6 3 2 6-5 1v8H6v-8l-5-1zM6 13v-3m12 3v-3',
    role:'M4 4q8 3 16 0v7q0 7-8 10-8-3-8-10zM7 10l3 1m7-1-3 1m-4 4q2 2 4 0',
    worlds:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18',
    settings:'M3 7h3m5 0h10M3 17h10m5 0h3M6 5h5v4H6zm7 10h5v4h-5z',
    build:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10',
    emo:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9v1m6-1v1m-7 4q4 5 8 0',
    eat:'M12 8C1 2 2 18 8 21q4-2 8 0c6-3 7-19-4-13zm0 0q0-5 5-6M12 7 9 3',
    hs:'M3 3l18 18M6 6l-4 6q6 9 14 6M10 5q7-2 12 7l-2 3M9 9a4 4 0 0 0 6 6',
    plant:'M12 21V10C6 10 4 8 4 3q8 0 8 7 2-6 9-5-1 6-9 7M7 21h10',
    fw:'M12 9V2m0 12v8M8 8 4 4m12 4 4-4M7 12H2m15 0h5M8 16l-3 3m11-3 3 3',
    view:'M2 8h5l2-3h6l2 3h5v12H2zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3l-1 1v1m0 3v.1'
  };
  const buttons = [...panel.querySelectorAll('button[data-a]:not(.kick)')];
  for (const b of buttons) {
    const path = paths[b.dataset.a], icon = b.querySelector('.ic');
    if (icon && path) icon.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
  }
  const filter = () => {
    const term = find.value.trim().toLowerCase();
    let first = null;
    for (const b of buttons) {
      const match = b.querySelector('span').textContent.toLowerCase().includes(term) || b.querySelector('kbd')?.textContent.toLowerCase() === term;
      b.hidden = !match; if (match && !first) first = b;
    }
    for (const h of panel.querySelectorAll('h3')) h.hidden = !!term;
    $('actionEmpty').hidden = !!first;
    panel.scrollTop = 0;
    return first;
  };
  const closeActions = () => panel.classList.remove('open');
  $('actionClose').onclick = closeActions;
  find.oninput = filter;
  panel.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'F2') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) $('compactUI').click(); return; }
    if (['Escape','F1'].includes(e.key)) { e.preventDefault(); closeActions(); }
    else if (e.target === find && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!e.repeat) filter()?.click(); }
    else if (e.target !== find && e.key !== 'Tab' && !['Enter',' '].includes(e.key)) return;
    e.stopPropagation();
  });
  new MutationObserver(() => {
    if (panel.classList.contains('open')) {
      find.value = ''; filter();
      if (!touch && !body.classList.contains('pad')) find.focus({preventScroll:true});
    } else if (panel.contains(document.activeElement)) document.activeElement.blur();
  }).observe(panel, {attributes:true, attributeFilter:['class']});
  // При переходе в окно через клавишу или джойстик убираем меню с пути.
  const behind = new MutationObserver(() => {
    if (panel.classList.contains('open') && document.querySelector('.modal:not([hidden])')) closeActions();
  });
  for (const m of document.querySelectorAll('.modal')) behind.observe(m, {attributes:true, attributeFilter:['hidden']});
  // Первый тап по миру закрывает меню, не расходуя предмет и не начиная атаку.
  document.addEventListener('pointerdown', e => {
    if (panel.classList.contains('open') && e.target.matches('canvas') && !e.target.closest('#hud,.modal')) {
      closeActions(); e.preventDefault(); e.stopPropagation();
    }
  }, true);
  const dock = $('dock');
  let wheelAt = -Infinity;
  dock.addEventListener('wheel', e => {
    if (e.ctrlKey || !e.deltaY || e.altKey || e.metaKey) return;
    e.preventDefault();
    const t = performance.now(), ready = t - wheelAt > 150;
    wheelAt = t;
    if (ready) $('nextBelt').dispatchEvent(new MouseEvent('click', {shiftKey:e.deltaY < 0}));
  }, {passive:false});
  if (touch) {
    // Обрабатываем отпускание на той же ячейке. Отмена жеста и сдвиг пальца отменяют выбор.
    let hold, suppress;
    const clear = () => {
      if (hold) { clearTimeout(hold.timer); hold.b.classList.remove('pressing'); hold = null; }
    };
    dock.addEventListener('pointerdown', e => {
      clear(); suppress = null;
      const b = e.target.closest('#quickSlots button,#hotbar button');
      if (!b || b.disabled || e.pointerType !== 'touch') return;
      hold = {b, id:e.pointerId, x:e.clientX, y:e.clientY};
      b.classList.add('pressing');
      hold.timer = setTimeout(() => {
        suppress = b; clear();
        if (b.isConnected && b.offsetWidth && !document.querySelector('.modal:not([hidden])')) b.editSlot?.();
      }, 480);
    });
    dock.addEventListener('contextmenu', e => {
      if (e.target.closest('#quickSlots,#hotbar')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    dock.addEventListener('click', e => {
      if (suppress?.contains(e.target) && e.detail) { e.preventDefault(); e.stopPropagation(); suppress = null; }
    }, true);
    addEventListener('pointermove', e => {
      if (hold?.id === e.pointerId && Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>12) { suppress = hold.b; clear(); }
    });
    for (const ev of ['pointerup','pointercancel']) addEventListener(ev, e => { if (hold?.id === e.pointerId) clear(); });
    addEventListener('blur', clear);
  }
})();
