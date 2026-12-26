// WoodWave — 두 화면(index.html, app.html)이 같이 쓰는 것들: 테마·파티클, 앨범 아트, 아이콘, 저장 키
(function () {
  'use strict';
  const KEYS = {
    theme: 'woodwave_theme',
    phone: 'woodwave_phone',
    nick: 'woodwave_nick',
    prefs: 'woodwave_prefs_v2',
    custom: 'woodwave_custom_genres',
    qrDone: 'woodwave_qr_done', // QR을 띄운 뒤 처음으로 돌아가면 좋아요를 비우기 위한 표시
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };

  // ---------- 테마 ----------
  // bar: 브라우저 주소창·상태바 색 (그라데이션 맨 위 색)
  const DEFAULT_THEME = 'sky';
  const THEMES = [
    { id: 'sky', name: '스카이', desc: '하늘빛 · 구름', bar: '#D9E9FB' },
    { id: 'sakura', name: '벚꽃', desc: '흩날리는 꽃잎', bar: '#FBDDE5' },
    { id: 'blush', name: '연분홍', desc: '살구 핑크 · 방울', bar: '#FAE4DD' },
    { id: 'lavender', name: '라벤더', desc: '연보라 · 반짝임', bar: '#E6E0F8' },
    { id: 'mint', name: '민트', desc: '연초록 · 물방울', bar: '#D5F0E6' },
    { id: 'lemon', name: '레몬', desc: '연노랑 · 반짝임', bar: '#FBF0C2' },
    { id: 'autumn', name: '가을', desc: '단풍 · 은행잎', bar: '#F6E2C8' },
    { id: 'mocha', name: '모카', desc: '라떼 베이지 · 음표', bar: '#EADDCF' },
    { id: 'christmas', name: '성탄 그린', desc: '초록 · 눈', bar: '#D8EADF' },
    { id: 'xmasred', name: '성탄 레드', desc: '빨강 · 눈과 별', bar: '#F7D9D6' },
    { id: 'xmasmix', name: '성탄 믹스', desc: '초록 + 빨강', bar: '#D5E9DD' },
    { id: 'night', name: '밤하늘', desc: '어두운 화면 · 별', bar: '#1E2A48' },
  ];
  function getTheme() {
    let t = store.get(KEYS.theme);
    if (t === 'xmascheck') t = 'xmasmix'; // 예전 체크 테마를 고른 기기는 새 믹스 테마로
    return THEMES.some(x => x.id === t) ? t : DEFAULT_THEME;
  }
  function applyTheme(id) {
    const t = THEMES.find(x => x.id === id) || THEMES[0];
    document.documentElement.dataset.theme = t.id;
    let m = document.querySelector('meta[name="theme-color"]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
    m.content = t.bar;
    mountFx();
  }
  function setTheme(id) { store.set(KEYS.theme, id); applyTheme(id); }

  // ---------- 작은 도우미 ----------
  function hashStr(s) {
    s = String(s || '?');
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    [].concat(children == null ? [] : children).forEach(c => {
      if (c == null || c === false) return;
      e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return e;
  }

  // ---------- 떠다니는 파티클 (테마마다 다른 모양) ----------
  const svg = (vb, inner, extra) => '<svg viewBox="' + vb + '" aria-hidden="true"' + (extra || '') + '>' + inner + '</svg>';
  const SHAPES = {
    snow: c => svg('0 0 12 12', '<circle cx="6" cy="6" r="5" fill="#fff" stroke="' + c + '" stroke-width=".9"/>'),
    flake: c => svg('0 0 24 24', '<g fill="none" stroke="' + c + '" stroke-width="1.7" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/><path d="M12 6l-2-2m2 2 2-2M12 18l-2 2m2-2 2 2"/></g>'),
    petal: c => svg('0 0 24 24', '<path d="M12 21C5 13 6 6.5 10.4 3L12 5.4 13.6 3C18 6.5 19 13 12 21z" fill="' + c + '"/>'),
    leaf: c => svg('0 0 24 24', '<path d="M12 2c5 4.5 7.5 9.5 0 20C4.5 11.5 7 6.5 12 2z" fill="' + c + '"/><path d="M12 5.5v14" stroke="rgba(255,255,255,.5)" stroke-width="1" fill="none"/>'),
    ginkgo: c => svg('0 0 24 24', '<path d="M12 22v-8C5 14 2 9 4 4c3 2.200 6 2.500 8 1 2 1.500 5 1.200 8-1 2 5-1 10-8 10z" fill="' + c + '"/>'),
    dot: c => svg('0 0 12 12', '<circle cx="6" cy="6" r="6" fill="' + c + '"/>'),
    heart: c => svg('0 0 24 24', '<path d="M12 20.500s-7.500-4.700-7.500-10.300A4.200 4.200 0 0 1 12 7.600a4.200 4.200 0 0 1 7.500 2.600c0 5.600-7.500 10.300-7.500 10.300z" fill="' + c + '"/>'),
    cloud: c => svg('0 0 64 36', '<path d="M15 33h35a10.500 10.500 0 0 0 1.500-20.900A14.500 14.500 0 0 0 23.600 8.600 9.600 9.600 0 0 0 11 17.500 8 8 0 0 0 15 33z" fill="' + c + '" stroke="rgba(120,165,215,.4)" stroke-width=".7"/>', ' preserveAspectRatio="none"'),
    star: c => svg('0 0 24 24', '<path d="M12 2l1.700 8.300L22 12l-8.300 1.700L12 22l-1.700-8.300L2 12l8.300-1.700z" fill="' + c + '"/>'),
    bubble: c => svg('0 0 12 12', '<circle cx="6" cy="6" r="5" fill="rgba(255,255,255,.5)" stroke="' + c + '" stroke-width=".9"/><path d="M3.600 4.600a2.800 2.800 0 0 1 2-1.600" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>'),
    note: c => svg('0 0 24 24', '<path d="M9.500 17.800a2.700 2.700 0 1 1-1.600-2.500V5.400l10-2.200v11.600a2.700 2.700 0 1 1-1.600-2.500V7.200l-6.800 1.500z" fill="' + c + '"/>'),
  };
  // mode: fall(위→아래) · rise(아래→위) · drift(왼→오) · twinkle(제자리 반짝)
  // n: [휴대폰, 넓은 화면] 개수 · size: px · t: 한 번 지나가는 시간(초) · o: 투명도
  const FX = {
    sky: { mode: 'drift', n: [5, 8], items: [['cloud', ['rgba(255,255,255,.92)', 'rgba(255,255,255,.72)']]], size: [72, 150], t: [60, 100], o: [.6, .95] },
    sakura: { mode: 'fall', n: [14, 24], items: [['petal', ['#F5B1C3', '#FBCFD9', '#F8BECB']]], size: [10, 18], t: [11, 20], o: [.55, .9] },
    blush: { mode: 'rise', n: [12, 20], items: [['dot', ['rgba(238,160,146,.28)', 'rgba(246,192,180,.34)']], ['dot', ['rgba(255,255,255,.75)']], ['heart', ['rgba(232,142,152,.5)']]], size: [10, 34], t: [15, 28], o: [.6, 1] },
    autumn: { mode: 'fall', n: [12, 20], items: [['leaf', ['#E0A05A', '#D5825A', '#C99F4B']], ['ginkgo', ['#E3B64F', '#D9A441']]], size: [13, 22], t: [10, 18], o: [.55, .85] },
    christmas: { mode: 'fall', n: [18, 30], items: [['snow', ['#B2CCBF']], ['snow', ['#B2CCBF']], ['flake', ['#98BBAC']]], size: [6, 15], t: [9, 18], o: [.7, 1] },
    xmasred: { mode: 'fall', n: [18, 30], items: [['snow', ['#E2BDBA']], ['snow', ['#E2BDBA']], ['star', ['#E4C36C', '#EBD08A']]], size: [6, 15], t: [9, 18], o: [.7, 1] },
    xmasmix: { mode: 'fall', n: [18, 30], items: [['snow', ['#C3D3C6']], ['dot', ['rgba(196,92,96,.55)']], ['snow', ['#E2C3C0']], ['dot', ['rgba(74,140,108,.5)']], ['flake', ['#9CBDAF']]], size: [6, 14], t: [9, 18], o: [.7, 1] },
    lavender: { mode: 'twinkle', n: [18, 30], items: [['star', ['#B5A3EA', '#CBBDF2']], ['dot', ['#D3C8F4']]], size: [5, 14], t: [2, 5], o: [.55, 1] },
    mint: { mode: 'rise', n: [12, 20], items: [['bubble', ['#8CCBB7', '#A6DAC9']]], size: [8, 28], t: [14, 26], o: [.6, 1] },
    lemon: { mode: 'twinkle', n: [18, 30], items: [['star', ['#E6C447', '#F0D97E']], ['dot', ['#F1DC84']]], size: [5, 14], t: [2, 5], o: [.55, 1] },
    mocha: { mode: 'rise', n: [10, 18], items: [['note', ['rgba(154,107,75,.4)', 'rgba(190,150,120,.45)']], ['dot', ['rgba(190,150,120,.22)']]], size: [13, 26], t: [15, 28], o: [.6, 1] },
    night: { mode: 'twinkle', n: [22, 36], items: [['star', ['#DCE6FF', '#F3E9C8']], ['dot', ['#C9D6F5']]], size: [3, 11], t: [1.8, 4.5], o: [.5, 1] },
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function mountFx() {
    if (!document.body) return;
    const old = document.querySelector('body > .fx');
    if (old) old.remove();
    const cfg = FX[document.documentElement.dataset.theme];
    if (!cfg) return;
    const wide = window.innerWidth >= 760;
    const box = el('div', { class: 'fx fx-' + cfg.mode, 'aria-hidden': 'true' });
    for (let i = 0; i < cfg.n[wide ? 1 : 0]; i++) {
      const it = cfg.items[i % cfg.items.length];
      const color = it[1][Math.floor(Math.random() * it[1].length)];
      const t = rnd(cfg.t[0], cfg.t[1]);
      const style = [
        '--x:' + rnd(-4, 100).toFixed(1) + '%',
        '--y:' + (cfg.mode === 'drift' ? rnd(3, 60) : rnd(1, 96)).toFixed(1) + '%',
        '--s:' + (rnd(cfg.size[0], cfg.size[1]) * (wide ? 1.25 : 1)).toFixed(1) + 'px',
        '--t:' + t.toFixed(1) + 's', '--t2:' + rnd(2.4, 5.2).toFixed(1) + 's',
        '--d:-' + rnd(0, t).toFixed(1) + 's', // 처음부터 화면 곳곳에 퍼져 있도록
        '--o:' + rnd(cfg.o[0], cfg.o[1]).toFixed(2),
        '--w:' + rnd(8, 26).toFixed(0) + 'px', '--dx:' + rnd(-60, 60).toFixed(0) + 'px',
        '--r0:' + rnd(-50, -10).toFixed(0) + 'deg', '--r1:' + rnd(10, 60).toFixed(0) + 'deg',
      ].join(';');
      box.appendChild(el('i', { style, html: SHAPES[it[0]](color) }));
    }
    document.body.appendChild(box);
  }
  // 미리보기 카드에 넣는 작은 파티클 견본 (움직이지 않음)
  function fxSample(id) {
    const cfg = FX[id];
    if (!cfg) return '';
    const spots = cfg.mode === 'drift' ? [[58, 6, 22], [6, 44, 16]] : [[74, 7, 7], [12, 47, 6], [84, 58, 8], [44, 30, 5], [28, 76, 6]];
    return '<div class="tp-fx">' + spots.map((p, i) => {
      const it = cfg.items[i % cfg.items.length];
      return '<i style="left:' + p[0] + '%;top:' + p[1] + '%;width:' + p[2] + 'px;height:' + (cfg.mode === 'drift' ? p[2] * .56 : p[2]) + 'px">' + SHAPES[it[0]](it[1][0]) + '</i>';
    }).join('') + '</div>';
  }

  applyTheme(getTheme());
  document.addEventListener('DOMContentLoaded', mountFx);
  let fxW = window.innerWidth;
  window.addEventListener('resize', () => { // 폭이 크게 바뀌면(회전 등) 개수·크기를 다시 맞춘다
    if (Math.abs(window.innerWidth - fxW) < 200) return;
    fxW = window.innerWidth; mountFx();
  });

  // ---------- 눌렀을 때 퍼지는 옅은 물결 ----------
  document.addEventListener('pointerdown', e => {
    const t = e.target.closest && e.target.closest('.btn,.chip,.opt,.gt,.util-card,.menu-item,.tp-card,.hero,.month');
    if (!t) return;
    const r = t.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
    const s = el('span', { class: 'ripple', style: 'left:' + (e.clientX - r.left) + 'px;top:' + (e.clientY - r.top) + 'px;width:' + d + 'px;height:' + d + 'px' });
    t.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
    setTimeout(() => s.remove(), 900);
  }, { passive: true });

  // ---------- 아이콘 ----------
  const P = {
    home: '<path d="M3.5 10.6 12 3.5l8.500 7.100V19a1.500 1.500 0 0 1-1.500 1.500h-4.200v-5.700H9.200v5.700H5A1.500 1.500 0 0 1 3.500 19z"/>',
    compass: '<circle cx="12" cy="12" r="8.600"/><path d="m15.400 8.600-1.900 4.900-4.900 1.900 1.900-4.900z"/>',
    search: '<circle cx="11" cy="11" r="6.600"/><path d="m20 20-4.200-4.200"/>',
    heart: '<path d="M12 20.200s-7.600-4.700-7.600-10.300A4.200 4.200 0 0 1 12 7.400a4.200 4.200 0 0 1 7.600 2.500c0 5.600-7.600 10.300-7.600 10.300z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    palette: '<path d="M12 3.400a8.600 8.600 0 1 0 0 17.200c1.200 0 1.800-.8 1.800-1.700 0-1.300-1-1.700-1-2.700 0-.9.8-1.500 1.700-1.500h2.300a3.800 3.800 0 0 0 3.800-3.800c0-4.200-3.800-7.500-8.600-7.500z"/><circle cx="7.800" cy="11.600" r=".9" fill="currentColor"/><circle cx="10.400" cy="7.900" r=".9" fill="currentColor"/><circle cx="14.600" cy="7.900" r=".9" fill="currentColor"/>',
    phone: '<rect x="6.500" y="2.800" width="11" height="18.400" rx="2.400"/><path d="M10.500 18h3"/>',
    user: '<circle cx="12" cy="8.400" r="3.600"/><path d="M4.800 20c.9-3.600 3.700-5.400 7.200-5.400s6.300 1.800 7.200 5.400"/>',
    right: '<path d="m9 5.500 6.500 6.500L9 18.500"/>',
    left: '<path d="M15 5.500 8.500 12l6.500 6.500"/>',
    check: '<path d="m5 12.600 4.400 4.400L19 7.400"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 4v11m0 0-4.400-4.400M12 15l4.400-4.400M5 20h14"/>',
    share: '<path d="M12 14.500V3.800m0 0L8.600 7.200M12 3.800l3.400 3.400M7.500 10.500H6.600a1.600 1.600 0 0 0-1.600 1.600v6.500a1.600 1.600 0 0 0 1.600 1.600h10.800a1.600 1.600 0 0 0 1.600-1.600v-6.500a1.600 1.600 0 0 0-1.600-1.600h-.9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    plusbox: '<rect x="4" y="4" width="16" height="16" rx="3.600"/><path d="M12 8.600v6.800M8.600 12h6.800"/>',
    trash: '<path d="M4.500 7h15M10 7V4.800h4V7M6.800 7l.9 12.500h8.600L17.200 7"/>',
    globe: '<circle cx="12" cy="12" r="8.600"/><path d="M3.400 12h17.200M12 3.400c2.600 2.600 2.600 14.600 0 17.200M12 3.400c-2.600 2.600-2.600 14.600 0 17.200"/>',
    monitor: '<rect x="3" y="4.500" width="18" height="12" rx="1.800"/><path d="M9 20h6M12 16.500V20"/>',
    box: '<path d="M4 8.200 12 4l8 4.200v7.600L12 20l-8-4.200z"/><path d="M4 8.200 12 12.400l8-4.200M12 12.400V20"/>',
    qr: '<rect x="4" y="4" width="6.200" height="6.200" rx="1"/><rect x="13.800" y="4" width="6.200" height="6.200" rx="1"/><rect x="4" y="13.800" width="6.200" height="6.200" rx="1"/><path d="M14 14h2.400v2.400H14zM17.600 17.600H20V20h-2.400zM20 14v.01M14 20v.01"/>',
    shield: '<path d="M12 3.200 19 6v5.600c0 4.300-2.900 7.600-7 9.200-4.100-1.600-7-4.900-7-9.200V6z"/><path d="m8.800 12 2.300 2.300 4.300-4.500"/>',
    chart: '<path d="M4 20h16M7 16v-4M12 16V7M17 16v-6"/>',
    disc: '<circle cx="12" cy="12" r="8.600"/><circle cx="12" cy="12" r="2.400"/>',
    info: '<circle cx="12" cy="12" r="8.600"/><path d="M12 11v5.400M12 7.800v.01"/>',
    gift: '<rect x="3.500" y="8.500" width="17" height="4" rx="1"/><path d="M5 12.500V20h14v-7.500M12 8.500V20M12 8.500c-1.500-4-6-3.500-5-1 .6 1.300 3 1 5 1zm0 0c1.500-4 6-3.500 5-1-.6 1.300-3 1-5 1z"/>',
  };
  function icon(name, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || '') + '</svg>';
  }
  // 나이테이자 레코드판 — WoodWave 마크
  const LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="var(--accent)"/>'
    + '<ellipse cx="15.600" cy="16.300" rx="11" ry="10.500" fill="none" stroke="var(--on-accent)" stroke-width="1.300" opacity=".45"/>'
    + '<ellipse cx="15.900" cy="16.100" rx="7.400" ry="7" fill="none" stroke="var(--on-accent)" stroke-width="1.300" opacity=".7"/>'
    + '<ellipse cx="16.200" cy="16" rx="4" ry="3.700" fill="none" stroke="var(--on-accent)" stroke-width="1.300"/>'
    + '<circle cx="16.300" cy="16" r="1.300" fill="var(--on-accent)"/></svg>';

  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = el('div', { class: 'toast', role: 'status' }); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  }

  // ---------- 앨범 아트 ----------
  async function artUrl(title, artist) {
    const imgKey = title + '|' + artist;
    const A = window.WOODWAVE_ART; // 앱 안에 담긴 그림 (인터넷 없이도 보인다)
    if (A && A[imgKey]) return A[imgKey];
    const W = window.WOODWAVE_IMAGES;
    if (W && imgKey in W) return W[imgKey] || null;
    const key = 'art:' + imgKey;
    const cached = store.get(key);
    if (cached !== null) return cached || null;
    if (navigator.onLine === false) return null;
    try {
      const q = encodeURIComponent(artist + ' ' + title);
      const r = await fetch('https://itunes.apple.com/search?term=' + q + '&entity=song&limit=1&country=KR');
      const j = await r.json();
      let url = (j.results && j.results[0] && j.results[0].artworkUrl100) || '';
      if (url) url = url.replace('100x100', '300x300');
      store.set(key, url);
      return url || null;
    } catch { return null; }
  }
  const idle = window.requestIdleCallback || (cb => setTimeout(cb, 1));
  const artObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries, obs) => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      obs.unobserve(en.target);
      loadArt(en.target);
    });
  }, { rootMargin: '240px' }) : null;
  function loadArt(node) {
    idle(() => artUrl(node.dataset.title || '', node.dataset.artist || '').then(url => {
      if (!url) return;
      const img = node.querySelector('img');
      if (!img) return;
      img.addEventListener('load', () => img.classList.add('on'), { once: true });
      img.src = url;
    }));
  }
  function art(song, cls) {
    const s = song || {};
    const node = el('div', { class: 'art' + (cls ? ' ' + cls : ''), style: '--h:' + (hashStr(s.artist) % 360) });
    node.dataset.title = s.title || '';
    node.dataset.artist = s.artist || '';
    node.appendChild(document.createTextNode(((s.artist || '').trim()[0] || '♪').toUpperCase()));
    const img = document.createElement('img');
    img.alt = ''; img.decoding = 'async';
    node.appendChild(img);
    if (s.title) { if (artObserver) artObserver.observe(node); else loadArt(node); }
    return node;
  }

  // ---------- 좋아요 저장 ----------
  function loadPrefs() {
    try { const o = JSON.parse(store.get(KEYS.prefs) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; }
  }
  function clearPrefs() { store.del(KEYS.prefs); store.del('woodwave_prefs_v1'); store.del(KEYS.qrDone); }
  // QR을 띄운 적이 있으면(=한 사람 응답이 끝났으면) 좋아요를 비운다. 비웠으면 true.
  // 화면에 보이는 "○월 ○일 기준"은 기기의 오늘 날짜를 따른다
  function today() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
    const label = y + '.' + p(m) + '.' + p(day);
    return { y, m, d: day, label, stamp: label + ' ' + p(d.getHours()) + ':00' }; // 차트는 한 시간 단위라 시각은 정시로
  }
  function resetIfQrDone() {
    if (store.get(KEYS.qrDone) !== '1') return false;
    clearPrefs();
    return true;
  }

  // ---------- 테마 고르기 시트 ----------
  let picker;
  function openThemePicker() {
    if (!picker) {
      const grid = el('div', { class: 'tp-grid' });
      THEMES.forEach(t => {
        const mock = '<div class="tp-screen" data-theme="' + t.id + '">' + fxSample(t.id)
          + '<div class="tp-top"><span class="tp-logo">woodwave</span><span class="tp-dots"><i></i><i></i></span></div>'
          + '<div class="tp-hero"><b></b><b></b><em></em><s></s></div>'
          + '<div class="tp-row"><u>1</u><i style="background:#D79A86"></i><span></span><q class="on"></q></div>'
          + '<div class="tp-row"><u>2</u><i style="background:#8FA9C7"></i><span></span><q></q></div>'
          + '<div class="tp-row"><u>3</u><i style="background:#A9B58C"></i><span></span><q></q></div>'
          + '<div class="tp-nav"><i class="on"></i><i></i><i></i><i></i></div></div>'
          + '<div class="tp-name">' + esc(t.name) + icon('check') + '</div><div class="tp-desc">' + esc(t.desc) + '</div>';
        const b = el('button', { class: 'tp-card', type: 'button', html: mock, 'data-id': t.id, 'aria-label': t.name + ' 테마' });
        b.addEventListener('click', () => { setTheme(t.id); mark(); });
        grid.appendChild(b);
      });
      const mark = () => grid.querySelectorAll('.tp-card').forEach(c => c.classList.toggle('on', c.dataset.id === getTheme()));
      const sheet = el('div', { class: 'sheet wide', role: 'dialog', 'aria-label': '테마 고르기' }, [
        el('div', { class: 'sheet-grip' }),
        el('div', { class: 'sheet-head' }, [el('h2', {}, '테마'), el('button', { class: 'icon-btn', type: 'button', 'aria-label': '닫기', html: icon('close'), onclick: () => close() })]),
        el('p', { class: 'lead' }, '눌러 보면 바로 바뀝니다. 테마마다 떠다니는 효과도 달라져요.'),
        grid,
        el('div', { class: 'stack' }, [el('button', { class: 'btn primary block', type: 'button', onclick: () => close() }, '이 테마로 쓰기')]),
      ]);
      picker = el('div', { class: 'overlay' }, [sheet]);
      const close = () => { picker.classList.remove('on'); store.set(KEYS.theme, getTheme()); };
      picker.addEventListener('click', e => { if (e.target === picker) close(); });
      picker._mark = mark;
      document.body.appendChild(picker);
    }
    picker._mark();
    requestAnimationFrame(() => picker.classList.add('on'));
  }

  // ---------- 곡 정보 출처 안내 (두 화면 공용) ----------
  function count() { // 실제 담긴 데이터로 센다 (글로 박아 두지 않는다)
    const D = window.WOODWAVE_DATA || {}, A = window.WOODWAVE_ART || {}, seen = new Set();
    for (const o of [D.genres || {}, D.charts || {}]) for (const k in o) (o[k].playlist || []).forEach(s => seen.add(s.title + '|' + s.artist));
    let art = 0; seen.forEach(k => { if (A[k]) art++; });
    return { songs: seen.size, art, genres: Object.keys(D.genres || {}).length };
  }
  // 장르 타일 표지: 앞에서 쓴 앨범은 건너뛰어 타일마다 다른 그림이 나오게 한다
  function genreCovers() {
    const G = (window.WOODWAVE_DATA || {}).genres || {}, A = window.WOODWAVE_ART || {}, used = new Set(), out = {};
    for (const g in G) {
      const p = G[g].playlist || [], f = s => A[s.title + '|' + s.artist];
      const s = p.find(x => f(x) && !used.has(f(x)) && !used.has(x.artist)) || p[0];
      if (s) { used.add(f(s)); used.add(s.artist); }
      out[g] = s;
    }
    return out;
  }
  let srcSheet;
  function openSources() {
    if (!srcSheet) {
      const D = window.WOODWAVE_DATA || {}, c = count(), n = x => x.toLocaleString('ko-KR');
      const row = (ic, t, d) => el('div', { class: 'src-row' }, [el('span', { class: 'mi-ic', html: icon(ic) }), el('div', {}, [el('b', {}, t), el('p', {}, d)])]);
      const close = () => srcSheet.classList.remove('on');
      srcSheet = el('div', { class: 'overlay' }, [el('div', { class: 'sheet', role: 'dialog', 'aria-label': '순위와 곡 정보 안내' }, [
        el('div', { class: 'sheet-grip' }),
        el('div', { class: 'sheet-head' }, [el('h2', {}, '순위와 곡 정보 안내'), el('button', { class: 'icon-btn', type: 'button', 'aria-label': '닫기', html: icon('close'), onclick: close })]),
        el('p', { class: 'lead' }, '화면에 보이는 순위와 곡이 어디에서 왔는지 알려 드려요.'),
        row('chart', '순위', '멜론 실시간·월간·연간 차트의 순위를 옮겼어요. 올해 연간 차트만 월간 순위를 합산한 결과예요. 마지막으로 가져온 시각은 ' + (D.asOfLabel || '—') + ' 입니다.'),
        row('disc', '장르', '멜론의 장르별 주간 차트와 스테디셀러에서 골랐어요. 올드팝·시티팝은 음원 서비스에 실제로 등록된 곡인지 확인하고 실었습니다.'),
        row('shield', '수록곡 ' + n(c.songs) + '곡', '곡마다 가수와 앨범을 확인했고, ' + (c.art === c.songs ? '전곡에' : n(c.art) + '곡에') + ' 실제 앨범 표지를 붙였어요.'),
        row('info', '참고', '이 앱은 선호곡 조사용이며 멜론이 운영하거나 제휴한 서비스가 아니에요. 음악은 재생되지 않습니다. 앨범 표지의 권리는 각 권리자에게 있습니다.'),
        el('div', { class: 'stack' }, [el('button', { class: 'btn line block', type: 'button', onclick: close }, '닫기')]),
      ])]);
      srcSheet.addEventListener('click', e => { if (e.target === srcSheet) close(); });
      document.body.appendChild(srcSheet);
    }
    requestAnimationFrame(() => srcSheet.classList.add('on'));
  }

  // ---------- 기기 ----------
  const ua = navigator.userAgent || '';
  const env = {
    ios: /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    android: /Android/.test(ua),
    safari: /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|KAKAOTALK|NAVER|Instagram|Line\//.test(ua),
    standalone: (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true,
    native: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()),
  };

  // ---------- 오프라인 저장 (인터넷 없이 열리게) ----------
  // 화면 파일은 서비스 워커가 설치될 때, 앨범 그림은 여기서 하나씩 받아 둔다.
  const offline = {
    // 'native' 앱 안에 다 들어 있음 · 'ok' 저장 가능 · 'insecure' http 주소라 저장 불가 · 'none' 지원 안 함
    mode() {
      if (env.native) return 'native';
      if (!('serviceWorker' in navigator) || !('caches' in window)) return window.isSecureContext === false ? 'insecure' : 'none';
      return 'ok';
    },
    files() {
      return { shell: (window.WW_SHELL || []).slice(), art: Object.values(window.WOODWAVE_ART || {}) };
    },
    async status() {
      if (offline.mode() !== 'ok') return null;
      const f = offline.files();
      const path = u => new URL(u, location.href).pathname;
      const have = async (name) => new Set((await (await caches.open(name)).keys()).map(r => new URL(r.url).pathname));
      const hs = await have(window.WW_CACHE), ha = await have(window.WW_ART_CACHE);
      const missShell = f.shell.filter(u => !hs.has(path(u))), missArt = f.art.filter(u => !ha.has(path(u)));
      const total = f.shell.length + f.art.length;
      return { total, have: total - missShell.length - missArt.length, missShell, missArt };
    },
    running: null,
    // 빠진 파일을 받아 둔다. onProgress(have, total). 끝나면 true(전부 저장됨)/false.
    prepare(onProgress) {
      if (offline.running) return offline.running;
      offline.running = (async () => {
        const st = await offline.status();
        if (!st) return false;
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); // 기기가 임의로 지우지 않게 요청
        let have = st.have;
        const tell = () => {
          if (onProgress) onProgress(have, st.total);
          window.dispatchEvent(new CustomEvent('ww-offline', { detail: { have, total: st.total } }));
        };
        tell();
        const jobs = st.missShell.map(u => [window.WW_CACHE, u]).concat(st.missArt.map(u => [window.WW_ART_CACHE, u]));
        let i = 0;
        const worker = async () => {
          while (i < jobs.length) {
            const job = jobs[i++];
            try { await (await caches.open(job[0])).add(job[1]); have++; tell(); } catch {}
          }
        };
        await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
        // 다 받았으면, 이제 쓰지 않는 예전 그림을 지워 기기 용량을 돌려준다
        if (have >= st.total) {
          const keep = new Set(offline.files().art.map(u => new URL(u, location.href).href)), c = await caches.open(window.WW_ART_CACHE);
          for (const r of await c.keys()) if (new URL(r.url).origin === location.origin && !keep.has(r.url)) await c.delete(r);
        }
        return have >= st.total;
      })().catch(() => false).then(ok => { offline.running = null; return ok; });
      return offline.running;
    },
  };

  function registerSW(prepare) {
    if (offline.mode() !== 'ok') return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
        if (!prepare) return;
        // 홈 화면이 다 뜬 뒤 조용히 저장 — 처음 다 끝났을 때 한 번만 알려 준다
        setTimeout(() => offline.prepare().then(ok => {
          if (ok && store.get('woodwave_offline_ready') !== window.WW_CACHE) {
            store.set('woodwave_offline_ready', window.WW_CACHE);
            toast('저장 완료 · 이제 인터넷 없이도 열려요');
          }
        }), 1500);
      }).catch(() => {});
    });
  }

  window.WW = { KEYS, store, THEMES, getTheme, setTheme, openThemePicker, icon, LOGO, hashStr, esc, el, toast, art, loadPrefs, clearPrefs, resetIfQrDone, today, count, genreCovers, openSources, env, registerSW, offline };
})();
