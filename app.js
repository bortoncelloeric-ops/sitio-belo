/* Sítio Belo — interface, narrativa e modais. A animação vive em animations.js (window.SBStage). */
(function () {
  'use strict';

  // TODO: trocar pelo e-mail real de contato antes de publicar.
  const CONTACT_EMAIL = 'contato@sitiobelo.com.br';
  const PANEL_THRESHOLD = 0.25;

  const asset = (name) => `./assets/${name}.webp`;
  const thumb = (name) => `./assets/thumbs/${name}.webp`;
  const cam = (scale, x, y) => ({ scale, x, y });

  window.SB_CHAPTERS = [
    {
      id: 'intro', nav: 'Início', title: 'Sítio Belo', weight: 1.6,
      body: 'Uma casa de campo no Vale do Jiquiriçá. Do traço técnico à luz do fim de tarde em Amargosa · BA.',
      frames: ['d01_planta_implantacao', 'r01_aerea_diurna', 'r02_aerea_golden'].map(asset),
      camera: { from: cam(1.0, 0, 0), to: cam(1.12, 0, -1) }
    },
    {
      id: 'fachada', nav: 'A chegada', title: 'A chegada', weight: 1.2,
      body: 'Telhado cerâmico, varandas sombreadas e um jardim tropical que recebe quem vem da estrada.',
      frames: ['d02_elevacao_frontal', 'r03_fachada_golden'].map(asset),
      camera: { from: cam(1.12, 2, 0), to: cam(1.02, -0.8, 0) }
    },
    {
      id: 'varanda', nav: 'Varanda social', title: 'Varanda social', weight: 1,
      body: 'A hora dourada pede conversa longa, pés descalços e o fogo de chão aceso logo adiante.',
      frames: ['r04_varanda_golden'].map(asset),
      camera: { from: cam(1.02, 0, 0), to: cam(1.14, -2, 1) }
    },
    {
      id: 'piscina', nav: 'Lazer', title: 'Lazer ao entardecer', weight: 1.2,
      body: 'Piscina, deck de madeira e gramado. A água guarda as últimas cores do céu.',
      frames: ['r05_piscina_entardecer', 'r06_piscina_varanda_golden'].map(asset),
      camera: { from: cam(1.1, -2, 0), to: cam(1.02, 1, 0) }
    },
    {
      id: 'noite', nav: 'Noite', title: 'Luzes acesas', weight: 1.6,
      body: 'Lanternas na pedra, a água iluminada, o fogo no centro. Bem-vindo ao sítio.',
      frames: ['r06_piscina_varanda_golden', 'r07_piscina_varanda_noite', 'r08_lounge_noite'].map(asset),
      // câmera quase parada: r06 → r07 é o mesmo ângulo, de dia para noite
      camera: { from: cam(1.02, 0, 0), to: cam(1.08, 0, 0) }
    },
    {
      id: 'entorno', nav: 'Paisagem', title: 'Paisagem e entorno', weight: 1,
      body: 'Serras verdes, Mata Atlântica de transição e o sol alto dos 13° de latitude sul.',
      frames: ['r09_jardim_entorno'].map(asset),
      camera: { from: cam(1.14, 1.5, 1), to: cam(1.03, 0, 0) }
    },
    {
      id: 'final', nav: 'Projeto completo', title: 'Até a próxima luz', weight: 1.4, final: true,
      body: 'O projeto completo, reunido.',
      frames: ['r10_aerea_noite'].map(asset),
      camera: { from: cam(1.06, 0, 0), to: cam(1.0, 0, 0) }
    }
  ];

  const GALLERY = [
    ['r01_aerea_diurna', 'Vista aérea diurna'],
    ['r02_aerea_golden', 'Implantação ao entardecer'],
    ['r03_fachada_golden', 'Fachada principal'],
    ['r04_varanda_golden', 'Varanda social na hora dourada'],
    ['r05_piscina_entardecer', 'Piscina ao entardecer'],
    ['r06_piscina_varanda_golden', 'Da piscina para a varanda'],
    ['r07_piscina_varanda_noite', 'Da piscina para a varanda, à noite'],
    ['r08_lounge_noite', 'Fogo de chão à noite'],
    ['r09_jardim_entorno', 'Jardim e entorno'],
    ['r10_aerea_noite', 'Vista aérea noturna']
  ];

  const PRANCHAS = [
    ['prancha_01_planta', 'Planta de implantação / cobertura'],
    ['prancha_02_elevacao_frontal', 'Elevação frontal'],
    ['prancha_03_elevacao_lateral', 'Elevação lateral'],
    ['prancha_04_elevacao_posterior', 'Elevação posterior'],
    ['prancha_05_prancha_completa', 'Prancha técnica completa']
  ];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const pad = (n) => String(n).padStart(2, '0');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const chapters = window.SB_CHAPTERS;
  const last = chapters.length - 1;
  const body = document.body;
  const panel = $('#final-panel');
  const hint = $('#scroll-hint');

  let stage = null;
  let current = { index: -1, local: 0 };

  /* ---------- Narrativa e pontos de progresso ---------- */
  // O capítulo final é apresentado pelo painel; o contador cobre os anteriores.
  const blocks = chapters.map((chapter, i) => {
    const block = el('article', { className: 'chapter' });
    if (i < last) block.append(el('p', { className: 'chapter-index', textContent: `${pad(i + 1)} / ${pad(last)}` }));
    block.append(
      el(i === 0 ? 'h1' : 'h2', { textContent: chapter.title }),
      el('p', { textContent: chapter.body })
    );
    $('#story').append(block);
    return block;
  });

  const dots = chapters.map((chapter, i) => {
    const button = el('button', { type: 'button' });
    button.setAttribute('aria-label', `Capítulo ${i + 1}: ${chapter.nav}`);
    button.title = chapter.nav;
    button.addEventListener('click', () => goToChapter(i));
    const item = el('li');
    item.append(button);
    $('#progress ol').append(item);
    return button;
  });

  function setPanel(visible) {
    if (panel.classList.contains('is-visible') === visible) return;
    if (!visible && panel.contains(document.activeElement)) document.activeElement.blur();
    panel.classList.toggle('is-visible', visible);
    panel.inert = !visible;
    body.classList.toggle('panel-open', visible);
  }

  function update({ chapterIndex, localProgress }) {
    const index = Math.max(0, Math.min(last, chapterIndex));
    if (index !== current.index) {
      blocks.forEach((b, i) => b.classList.toggle('is-active', i === index));
      dots.forEach((d, i) => {
        if (i === index) d.setAttribute('aria-current', 'step');
        else d.removeAttribute('aria-current');
      });
    }
    current = { index, local: localProgress };

    hint.classList.toggle('is-hidden', index !== 0 || localProgress > 0.06);
    // céu claro pede um véu mais forte atrás do cabeçalho (a introdução começa na planta escura)
    body.classList.toggle('is-bright', (index === 0 && localProgress > 0.3) || (index > 0 && index < 4));
    // histerese evita que o painel pisque no limiar
    const threshold = panel.classList.contains('is-visible') ? PANEL_THRESHOLD - 0.05 : PANEL_THRESHOLD;
    setPanel(index === last && localProgress > threshold);
  }

  /* ---------- Navegação ---------- */
  const scrollBehavior = () => (reducedMotion.matches ? 'auto' : 'smooth');

  function goToEnd() {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: scrollBehavior() });
  }

  function goToChapter(i) {
    if (!stage) return;
    // o painel só aparece depois do início do capítulo final, então vamos até o fim
    if (i >= last) goToEnd();
    else stage.goTo(i);
  }

  $('#nav-projeto').addEventListener('click', () => {
    if (!stage) return window.scrollTo({ top: 0, behavior: scrollBehavior() });
    stage.goTo(current.index === 0 && current.local < 0.5 ? 1 : 0);
  });

  $('#brand').addEventListener('click', (event) => {
    event.preventDefault();
    if (stage) stage.goTo(0);
    else window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });

  $('#skip-link').addEventListener('click', (event) => {
    event.preventDefault();
    if (stage) {
      goToEnd();
      setPanel(true);
    }
    panel.focus({ preventScroll: !!stage });
  });

  /* ---------- Modais ---------- */
  let openState = null;

  function openModal(modal, opener, onKey) {
    if (openState) return;
    if (stage) stage.pause();
    const others = Array.from(body.children).filter((n) => n !== modal && n.tagName !== 'SCRIPT');
    const mains = others.map((node) => ({ node, inert: node.inert }));
    mains.forEach(({ node }) => { node.inert = true; });
    document.documentElement.classList.add('modal-open');
    modal.hidden = false;
    openState = { modal, opener, onKey, mains };
    modal.focus();
  }

  function closeModal() {
    if (!openState) return;
    const { modal, opener, mains } = openState;
    openState = null;
    modal.hidden = true;
    mains.forEach(({ node, inert }) => { node.inert = inert; });
    document.documentElement.classList.remove('modal-open');
    if (stage) stage.resume();
    if (opener) opener.focus({ preventScroll: true });
  }

  $$('.modal [data-close]').forEach((button) => button.addEventListener('click', closeModal));

  document.addEventListener('keydown', (event) => {
    if (!openState) return;
    const { modal, onKey } = openState;
    if (onKey && onKey(event)) {
      event.preventDefault();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    } else if (event.key === 'Tab') {
      const items = $$('a[href], button:not([disabled])', modal).filter((n) => n.getClientRects().length);
      if (!items.length) return;
      const first = items[0];
      const end = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === modal)) {
        event.preventDefault();
        end.focus();
      } else if (!event.shiftKey && active === end) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  function bindSwipe(area, step) {
    let start = null;
    let swiped = false;
    area.addEventListener('pointerdown', (e) => {
      swiped = false;
      start = e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
    });
    area.addEventListener('pointerup', (e) => {
      if (!start || !e.isPrimary) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        swiped = true;
        step(dx < 0 ? 1 : -1);
      }
    });
    area.addEventListener('pointercancel', () => { start = null; });
    // um arraste não deve abrir o link da prancha
    area.addEventListener('click', (e) => { if (swiped) { e.preventDefault(); swiped = false; } }, true);
  }

  function bindArrows(modal, step) {
    $$('[data-step]', modal).forEach((b) => b.addEventListener('click', () => step(Number(b.dataset.step))));
    bindSwipe($('[data-swipe]', modal), step);
  }

  /* ---------- Galeria ---------- */
  const gallery = $('#gallery-modal');
  const grid = $('#gallery-grid');
  const viewer = $('#gallery-viewer');
  const back = $('#gallery-back');
  const galleryImage = $('#gallery-image');
  let photo = 0;

  const gridButtons = GALLERY.map(([name, label], i) => {
    const button = el('button', { type: 'button' });
    const frame = el('span', { className: 'thumb' });
    frame.append(el('img', { src: thumb(name), alt: '', loading: 'lazy', decoding: 'async', width: 640, height: 360 }));
    button.append(frame, el('span', { className: 'caption', textContent: label }));
    button.addEventListener('click', () => {
      grid.hidden = true;
      viewer.hidden = false;
      back.hidden = false;
      showPhoto(i);
      gallery.focus();
    });
    const item = el('li');
    item.append(button);
    grid.append(item);
    return button;
  });

  function showPhoto(i) {
    photo = (i + GALLERY.length) % GALLERY.length;
    const [name, label] = GALLERY[photo];
    galleryImage.src = asset(name);
    galleryImage.alt = label;
    $('#gallery-caption').textContent = `${label} — ${pad(photo + 1)} / ${pad(GALLERY.length)}`;
    [-1, 1].forEach((d) => { new Image().src = asset(GALLERY[(photo + d + GALLERY.length) % GALLERY.length][0]); });
  }

  function showGrid(focus) {
    viewer.hidden = true;
    back.hidden = true;
    grid.hidden = false;
    if (focus) gridButtons[photo].focus();
  }

  const stepPhoto = (d) => showPhoto(photo + d);
  bindArrows(gallery, stepPhoto);
  back.addEventListener('click', () => showGrid(true));

  function galleryKey(event) {
    if (viewer.hidden) return false;
    if (event.key === 'ArrowLeft') stepPhoto(-1);
    else if (event.key === 'ArrowRight') stepPhoto(1);
    else if (event.key === 'Escape') showGrid(true); // Esc volta à grade; de novo, fecha
    else return false;
    return true;
  }

  $('#nav-galeria').addEventListener('click', (event) => {
    showGrid(false);
    openModal(gallery, event.currentTarget, galleryKey);
  });

  /* ---------- Pranchas ---------- */
  const pranchas = $('#pranchas-modal');
  let sheet = 0;

  const stripButtons = PRANCHAS.map(([name, label], i) => {
    const button = el('button', { type: 'button' });
    button.setAttribute('aria-label', label);
    button.append(el('img', { src: thumb(name), alt: '', loading: 'lazy', decoding: 'async' }));
    button.addEventListener('click', () => showSheet(i));
    const item = el('li');
    item.append(button);
    $('#prancha-strip').append(item);
    return button;
  });

  function showSheet(i) {
    sheet = (i + PRANCHAS.length) % PRANCHAS.length;
    const [name, label] = PRANCHAS[sheet];
    const image = $('#prancha-image');
    image.src = asset(name);
    image.alt = label;
    $('#prancha-full').href = asset(name);
    $('#prancha-caption').textContent = `${label} — ${pad(sheet + 1)} / ${pad(PRANCHAS.length)}`;
    stripButtons.forEach((b, n) => b.setAttribute('aria-current', String(n === sheet)));
  }

  const stepSheet = (d) => showSheet(sheet + d);
  bindArrows(pranchas, stepSheet);

  $('#nav-pranchas').addEventListener('click', (event) => {
    showSheet(sheet);
    openModal(pranchas, event.currentTarget, (e) => {
      if (e.key === 'ArrowLeft') stepSheet(-1);
      else if (e.key === 'ArrowRight') stepSheet(1);
      else return false;
      return true;
    });
  });

  /* ---------- Formulário (site estático: abre o e-mail do visitante) ---------- */
  $('#contact-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (key) => String(data.get(key) || '').trim();
    const name = `${get('nome')} ${get('sobrenome')}`.trim();
    const subject = `Sítio Belo — apresentação para ${name}`;
    const message = [
      `Nome: ${name}`,
      `E-mail: ${get('email')}`,
      `Telefone: ${get('telefone') || '—'}`,
      '',
      get('mensagem') || 'Gostaria de conhecer a apresentação do projeto.'
    ].join('\r\n');
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    $('#form-status').textContent =
      `Sua mensagem foi preparada no aplicativo de e-mail; falta apenas enviar. Se nada abriu, escreva para ${CONTACT_EMAIL}.`;
  });

  /* ---------- Início ---------- */
  function fallback(reason) {
    console.warn(`[Sítio Belo] ${reason} Exibindo versão estática.`);
    stage = null;
    body.classList.add('no-stage');
    panel.inert = false;
    update({ chapterIndex: 0, localProgress: 0 });
  }

  panel.inert = true;
  update({ chapterIndex: 0, localProgress: 0 });

  if (typeof window.SBStage !== 'function') {
    fallback('window.SBStage não encontrado (animations.js não carregou).');
  } else {
    try {
      stage = new window.SBStage({
        stageEl: $('#stage'),
        trackEl: $('#scroll-track'),
        chapters,
        onUpdate: update
      });
    } catch (error) {
      console.warn(error);
      fallback('SBStage falhou ao iniciar.');
    }
  }
})();
