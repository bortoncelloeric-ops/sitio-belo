/* Sítio Belo · interface, narrativa sincronizada à rolagem, galeria e pranchas */
(function () {
  'use strict';
  const CONTACT_EMAIL = 'contato@sitiobelo.com.br';
  const FRAMES = 149;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  const CHAPTERS = [
    { name: 'Implantação', from: 0, to: 0.18 },
    { name: 'Fachada & varanda', from: 0.20, to: 0.36 },
    { name: 'Lazer', from: 0.38, to: 0.54 },
    { name: 'Noite', from: 0.56, to: 0.72 },
    { name: 'Paisagem', from: 0.74, to: 0.88 },
    { name: 'Projeto completo', from: 0.90, to: 1 }
  ];
  // progresso da rolagem → índice do quadro (alinhado aos capítulos)
  const TIMELINE = [[0, 0], [0.19, 21.6], [0.37, 43.2], [0.55, 74.4], [0.73, 120], [0.895, 148], [1, 148]];

  const GALLERY = [
    ['r01_aerea_diurna', 'Vista aérea diurna'], ['r02_aerea_golden', 'Implantação ao entardecer'],
    ['r03_fachada_golden', 'Fachada principal'], ['r04_varanda_golden', 'Varanda social na hora dourada'],
    ['r05_piscina_entardecer', 'Piscina ao entardecer'], ['r06_piscina_varanda_golden', 'Da piscina para a varanda'],
    ['r07_piscina_varanda_noite', 'Da piscina para a varanda, à noite'], ['r08_lounge_noite', 'Lounge com fogo de chão'],
    ['r09_jardim_entorno', 'Jardim e entorno'], ['r10_aerea_noite', 'Vista aérea noturna']
  ];
  const SHEETS = [
    ['prancha_01_planta', 'Planta de implantação / cobertura'], ['prancha_02_elevacao_frontal', 'Elevação frontal'],
    ['prancha_03_elevacao_lateral', 'Elevação lateral'], ['prancha_04_elevacao_posterior', 'Elevação posterior'],
    ['prancha_05_prancha_completa', 'Prancha técnica completa (A3)']
  ];

  /* ---------- narrativa ---------- */
  const blocks = $$('#story .chapter').map((el) => ({ el, from: +el.dataset.from, to: +el.dataset.to, o: -1, y: 0 }));
  const canvas = $('#film'), finalEl = $('#final'), scrimFinal = $('#scrim-final'), scrimBottom = $('#scrim-bottom');
  const indNum = $('#ind-num'), indName = $('#ind-name'), indFill = $('#ind-fill'), hint = $('#scroll-hint');
  let lastChapter = -1, finalOn = null, lastFinalU = -1;

  function update(p) {
    document.documentElement.style.setProperty('--p', p.toFixed(4));
    const F = 0.012;
    for (const b of blocks) {
      const inn = smooth(b.from - F, b.from + F, p), out = 1 - smooth(b.to - F, b.to + F, p);
      let o = Math.min(inn, out); if (b.from === 0) o = out;           // primeiro bloco já visível
      const y = p < b.from + F ? (1 - inn) * 26 : -(1 - out) * 16;
      if (Math.abs(o - b.o) > 0.002 || Math.abs(y - b.y) > 0.1) {
        b.o = o; b.y = y;
        b.el.style.opacity = o.toFixed(3);
        b.el.style.transform = reduce.matches ? 'none' : 'translate3d(0,' + y.toFixed(2) + 'px,0)';
        b.el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      }
    }
    let ci = CHAPTERS.findIndex((c, i) => p < (CHAPTERS[i + 1] ? CHAPTERS[i + 1].from : 2));
    if (ci < 0) ci = CHAPTERS.length - 1;
    if (ci !== lastChapter) { lastChapter = ci; indNum.textContent = String(ci + 1).padStart(2, '0'); indName.textContent = CHAPTERS[ci].name; }
    indFill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    hint.style.opacity = (1 - smooth(0.005, 0.04, p)).toFixed(3);

    const u = smooth(0.875, 0.95, p);
    if (Math.abs(u - lastFinalU) > 0.001) {
      lastFinalU = u;
      canvas.style.filter = u > 0.001 ? 'blur(' + (16 * u).toFixed(2) + 'px) brightness(' + (1 - 0.45 * u).toFixed(3) + ') saturate(' + (1 - 0.25 * u).toFixed(3) + ')' : 'none';
      canvas.style.transform = 'scale(' + (1 + 0.06 * u).toFixed(4) + ')';
      scrimFinal.style.opacity = u.toFixed(3);
      scrimBottom.style.opacity = (1 - u).toFixed(3);
      finalEl.style.opacity = smooth(0.2, 1, u).toFixed(3);
      finalEl.style.transform = reduce.matches ? 'none' : 'translate3d(0,' + ((1 - smooth(0.2, 1, u)) * 36).toFixed(1) + 'px,0)';
      $('#indicator').style.opacity = (1 - u * (innerWidth <= 900 ? 1 : 0.6)).toFixed(3);
    }
    const on = u > 0.6;
    if (on !== finalOn) { finalOn = on; finalEl.classList.toggle('is-active', on); finalEl.inert = !on; }
  }

  /* ---------- pré-carregador ---------- */
  const pre = $('#preloader'), preFill = $('#pre-fill'), prePct = $('#pre-pct'), stream = $('#stream-bar');
  let revealed = false;
  const reveal = () => { if (revealed) return; revealed = true; pre.classList.add('is-done'); document.body.classList.add('is-ready'); setTimeout(() => pre.remove(), 1200); };
  setTimeout(reveal, 2600);

  const film = new SBFilm({
    canvas, count: FRAMES, timeline: TIMELINE, track: $('#scroll-track'),
    src: (i) => './assets/seq/f_' + String(i).padStart(3, '0') + '.webp',
    onUpdate: update,
    onLoad: (n, total, keysReady) => {
      const r = n / total;
      if (!revealed) { const k = Math.min(1, n / 20); preFill.style.transform = 'scaleX(' + k + ')'; prePct.textContent = Math.round(k * 100) + '%'; }
      if (keysReady) reveal();
      stream.style.transform = 'scaleX(' + r + ')';
      if (n >= total) stream.classList.add('is-done');
    }
  });
  update(film.current);

  /* ---------- navegação ---------- */
  $('#brand').addEventListener('click', (e) => { e.preventDefault(); film.scrollToProgress(0); });
  $('#nav-projeto').addEventListener('click', (e) => { e.preventDefault(); film.scrollToProgress(1); });
  $('#nav-galeria').addEventListener('click', (e) => { e.preventDefault(); openViewer('galeria'); });
  $('#nav-pranchas').addEventListener('click', (e) => { e.preventDefault(); openViewer('pranchas'); });
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => openViewer(b.dataset.open)));

  /* ---------- modal: galeria + pranchas ---------- */
  const viewer = $('#viewer'), grid = $('#gallery-grid'), lb = $('#lightbox');
  let lastFocus = null, lbIndex = 0, sheetIndex = 0;
  grid.innerHTML = GALLERY.map(([f, c], i) =>
    '<li><button type="button" data-i="' + i + '"><img src="./assets/thumbs/' + f + '.webp" alt="' + c + '" loading="lazy" width="640" height="360"><span>' + String(i + 1).padStart(2, '0') + ' · ' + c + '</span></button></li>').join('');
  grid.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) openLightbox(+b.dataset.i); });

  const sheetTabs = $('#sheet-tabs');
  sheetTabs.innerHTML = SHEETS.map(([f, c], i) =>
    '<button type="button" role="tab" data-s="' + i + '"><img src="./assets/thumbs/' + f + '.webp" alt="" loading="lazy"><span>' + String(i + 1).padStart(2, '0') + ' · ' + c + '</span></button>').join('');
  sheetTabs.addEventListener('click', (e) => { const b = e.target.closest('button[data-s]'); if (b) showSheet(+b.dataset.s); });
  function showSheet(i) {
    sheetIndex = (i + SHEETS.length) % SHEETS.length;
    const [f, c] = SHEETS[sheetIndex];
    $('#sheet-img').src = './assets/' + f + '.webp'; $('#sheet-img').alt = c;
    $('#sheet-link').href = './assets/' + f + '.webp';
    $('#sheet-cap').textContent = String(sheetIndex + 1).padStart(2, '0') + ' / ' + String(SHEETS.length).padStart(2, '0') + ' · ' + c;
    $$('button', sheetTabs).forEach((b, k) => b.setAttribute('aria-selected', k === sheetIndex));
  }
  function setTab(name) {
    $$('[data-tab]', viewer).forEach((t) => t.setAttribute('aria-selected', t.dataset.tab === name));
    $('#panel-galeria').hidden = name !== 'galeria';
    $('#panel-pranchas').hidden = name !== 'pranchas';
    if (name === 'pranchas' && !$('#sheet-img').getAttribute('src')) showSheet(0);
    closeLightbox();
    viewer.dataset.tab = name;
  }
  $$('[data-tab]', viewer).forEach((t) => t.addEventListener('click', () => setTab(t.dataset.tab)));
  function openViewer(tab) {
    lastFocus = document.activeElement;
    setTab(tab); viewer.hidden = false;
    requestAnimationFrame(() => viewer.classList.add('is-open'));
    document.documentElement.classList.add('modal-open'); film.pause();
    $('[data-close]', viewer).focus();
  }
  function closeViewer() {
    viewer.classList.remove('is-open'); document.documentElement.classList.remove('modal-open'); film.resume();
    setTimeout(() => { viewer.hidden = true; }, 350);
    if (lastFocus) lastFocus.focus();
  }
  $('[data-close]', viewer).addEventListener('click', closeViewer);
  function openLightbox(i) {
    lbIndex = (i + GALLERY.length) % GALLERY.length;
    const [f, c] = GALLERY[lbIndex];
    const img = $('#lb-img'); img.classList.remove('is-in');
    img.onload = () => img.classList.add('is-in');
    img.src = './assets/' + f + '.webp'; img.alt = c;
    $('#lb-cap').textContent = c;
    $('#lb-count').textContent = String(lbIndex + 1).padStart(2, '0') + ' / ' + String(GALLERY.length).padStart(2, '0');
    lb.hidden = false;
  }
  function closeLightbox() { lb.hidden = true; }
  $('[data-lb-close]').addEventListener('click', closeLightbox);
  $$('.arrow', lb).forEach((a) => a.addEventListener('click', () => openLightbox(lbIndex + +a.dataset.step)));
  let tx = null;
  lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 40) openLightbox(lbIndex + (d < 0 ? 1 : -1)); tx = null; });
  addEventListener('keydown', (e) => {
    if (viewer.hidden) return;
    if (e.key === 'Escape') { lb.hidden ? closeViewer() : closeLightbox(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const s = e.key === 'ArrowRight' ? 1 : -1;
      if (!lb.hidden) openLightbox(lbIndex + s); else if (viewer.dataset.tab === 'pranchas') showSheet(sheetIndex + s);
    } else if (e.key === 'Tab') {
      const f = $$('button:not([hidden]), a[href]', viewer).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- formulário (site estático: abre o e-mail do visitante) ---------- */
  $('#contact-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = $('#f-nome').value.trim(), email = $('#f-email').value.trim(), st = $('#form-status');
    if (!nome || !/^\S+@\S+\.\S+$/.test(email)) { st.textContent = 'Informe seu nome e um e-mail válido.'; return; }
    const body = 'Olá! Sou ' + nome + ' (' + email + ') e gostaria de receber a apresentação do projeto Sítio Belo.';
    location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Sítio Belo · apresentação') + '&body=' + encodeURIComponent(body);
    st.textContent = 'Abrimos seu aplicativo de e-mail com a mensagem pronta.';
  });

  if (location.hash === '#galeria' || location.hash === '#pranchas') openViewer(location.hash.slice(1));
})();
