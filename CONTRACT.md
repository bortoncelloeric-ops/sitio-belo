# Sítio Belo — Scroll-driven site: SHARED CONTRACT (read fully)

Project: single-page scroll-driven architectural website for "Sítio Belo" (country house, Amargosa-BA, Vale do Jiquiriçá, Brazil). Language of all copy: Brazilian Portuguese. Deployed to GitHub Pages at https://<user>.github.io/<repo>/ → ONLY relative paths (./assets/..., ./styles.css). No build step, no npm, no CDN JS frameworks. Google Fonts CSS link (Playfair Display + Inter) is allowed.

Reference: Jordan Lynam style reel — fixed 100vw×100vh stage, scroll scrubs a timeline; two transition types: same-angle image crossfades and subtle camera moves (Ken Burns zoom/pan/push-in tied to scroll). Persistent minimal white UI. Final section: background scales back, darkens, blurs; a dark glass panel slides up.

## Files & ownership
- index.html, styles.css, app.js  → Claude Code
- assets/*.webp, assets/*.pdf, tools/build_assets.py, animations.js → Codex
- Load order in index.html: <script src="./animations.js" defer><\/script> then <script src="./app.js" defer><\/script>

## Asset names (Codex produces, exactly these, 16:9, 1920x1080 WebP, quality ~78-82, total assets < 12 MB)
Renders (source → output):
- /workspace/renders-projeto/desenhos_tecnicos/01_planta_implantacao_dark.png → assets/d01_planta_implantacao.webp (letterbox/pad to 16:9 on its own dark background, do NOT crop the drawing)
- /workspace/renders-projeto/render_08_diurno_vista_geral.jpg → assets/r01_aerea_diurna.webp (upscale 1280→1920 with Lanczos + light unsharp)
- /workspace/renders-projeto/v3_amargosa/v3_04_vista_aerea_implantacao.png → assets/r02_aerea_golden.webp
- /workspace/renders-projeto/desenhos_tecnicos/02_elevacao_frontal_dark.png → assets/d02_elevacao_frontal.webp (pad to 16:9)
- /workspace/renders-projeto/v3_amargosa/v3_01_fachada_principal_amargosa.png → assets/r03_fachada_golden.webp
- /workspace/renders-projeto/v3_amargosa/v3_02_varanda_social_golden_hour.png → assets/r04_varanda_golden.webp
- /workspace/renders-projeto/v3_amargosa/v3_03_piscina_lazer_entardecer.png → assets/r05_piscina_entardecer.webp
- /workspace/renders-projeto/v2_realismo/render_05_piscina_para_varanda.jpg → assets/r06_piscina_varanda_golden.webp
- /workspace/renders-projeto/v2_noturno/render_05_noturno_piscina_para_varanda.jpg → assets/r07_piscina_varanda_noite.webp   (same camera as r06 → iconic crossfade)
- /workspace/renders-projeto/v2_noturno/render_02_noturno_lounge_fogo_de_chao.jpg → assets/r08_lounge_noite.webp
- /workspace/renders-projeto/v3_amargosa/v3_05_perspectiva_jardim_entorno.png → assets/r09_jardim_entorno.webp
- /workspace/renders-projeto/v2_noturno/render_07_noturno_vista_aerea_baixa.jpg → assets/r10_aerea_noite.webp
Technical drawings for the Pranchas viewer (keep native aspect, max width 2000px, WebP, light & dark not needed — use dark versions):
- 01_planta_implantacao_dark.png → assets/prancha_01_planta.webp
- 02_elevacao_frontal_dark.png → assets/prancha_02_elevacao_frontal.webp
- 03_elevacao_lateral_dark.png → assets/prancha_03_elevacao_lateral.webp
- 04_elevacao_posterior_dark.png → assets/prancha_04_elevacao_posterior.webp
- 05_prancha_tecnica_sitio_belo_dark.png → assets/prancha_05_prancha_completa.webp
- 05_prancha_tecnica_sitio_belo.pdf → assets/prancha_tecnica_sitio_belo.pdf (copy as-is)
Thumbnails for gallery/pranchas grids: assets/thumbs/<same basename>.webp at 640px wide.
Also: assets/og_cover.jpg (1200x630 from r02) for social preview; favicon assets/emblem.svg is written by Claude.
Cinematic harmony: apply a very subtle, consistent grade to the RENDERS only (gentle filmic S-curve, slight warm highlights / neutral shadows, tiny vignette ≤ 6%) — never change architecture; keep drawings untouched except padding.

## Chapters (app.js defines window.SB_CHAPTERS with this data; animations.js consumes it)
Each chapter: { id, nav, title, body, frames: ["./assets/..webp", ...], camera: { from:{scale,x,y}, to:{scale,x,y} }, weight } — x,y are % translate. Frames crossfade evenly across the chapter's local progress (frame k fully visible in its slot, crossfading in the last ~35% of each slot). weight = relative scroll length (1 = 100vh-ish * 1.6).
0 intro    — frames [d01_planta_implantacao, r01_aerea_diurna, r02_aerea_golden]; "Sítio Belo" / "Uma casa de campo no Vale do Jiquiriçá. Do traço técnico à luz do fim de tarde em Amargosa · BA."  camera slow push-in 1.0→1.12
1 fachada  — [d02_elevacao_frontal, r03_fachada_golden]; "A chegada" / fachada com telhado cerâmico, varandas e jardim tropical. camera 1.12→1.02 pan right
2 varanda  — [r04_varanda_golden]; "Varanda social" / golden hour, conversa, fogo. push-in
3 piscina  — [r05_piscina_entardecer, r06_piscina_varanda_golden]; "Lazer ao entardecer"
4 noite    — [r06_piscina_varanda_golden, r07_piscina_varanda_noite, r08_lounge_noite]; "Luzes acesas. Bem-vindo ao sítio." (iconic same-angle crossfade r06→r07)
5 entorno  — [r09_jardim_entorno]; "Paisagem e entorno" / serras verdes, Mata Atlântica de transição, sol a 13°S.
6 final    — [r10_aerea_noite], final: true — stage scales back (1.0→0.92), darkens (brightness 1→0.35), blurs (0→14px); app.js shows the glass CTA panel when final local progress > ~0.25.

## animations.js API (Codex writes; Claude's app.js only uses this API)
Global: window.SBStage (class). Usage in app.js:
  const stage = new SBStage({
    stageEl: document.querySelector('#stage'),       // empty fixed full-screen container; SBStage creates the layers inside
    trackEl: document.querySelector('#scroll-track'), // SBStage sets its height from chapter weights to create scroll length
    chapters: window.SB_CHAPTERS,
    onUpdate: ({ progress, chapterIndex, localProgress, final }) => {}, // called every rAF frame when value changes
  });
  stage.goTo(chapterIndex)   // smooth scroll to chapter start (native window.scrollTo + the lerp)
  stage.pause()/resume()     // stop reacting (e.g. while a modal is open), keeps state
Behaviour: native page scroll (so wheel, trackpad, touch, keyboard all work) over a tall #scroll-track; a rAF loop lerps a smoothed value toward window.scrollY (ease factor ~0.08–0.1, frame-rate independent via dt); compute progress & chapter; render via transform/opacity only (GPU: translate3d/scale, will-change), one <div class="sb-layer"> per chapter containing <img> frames with decoding=async; only current/adjacent chapters visible; preload adjacent chapter images; respect prefers-reduced-motion (no Ken Burns, instant crossfades); handle resize. Chapter-to-chapter transition is also a crossfade (overlap last ~8% of a chapter). Final chapter applies scale/brightness/blur to the stage layer (filter on a single element). Expose CSS custom property --sb-progress on <html>. No dependencies.

## DOM ids (Claude's index.html provides)
#stage (fixed, inset 0, z-index 0), #scroll-track (in-flow, empty), header UI, #story (bottom-left narrative blocks), #progress (bottom-right dots), #final-panel, #gallery-modal, #pranchas-modal.
