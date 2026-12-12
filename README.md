# Sítio Belo

Site de página única, guiado pela rolagem, do projeto de uma casa de campo em Amargosa · BA (Vale do Jiquiriçá).
HTML, CSS e JavaScript puros: sem build, sem npm.

## Estrutura

| Arquivo | Função |
| --- | --- |
| `index.html` | Marcação da página, painel final e modais |
| `styles.css` | Visual e responsividade |
| `app.js` | Capítulos (`window.SB_CHAPTERS`), textos, galeria, pranchas e formulário |
| `animations.js` | Motor de animação (`window.SBStage`) |
| `assets/` | Renders, pranchas, miniaturas, PDF e emblema |
| `.nojekyll` | Faz o GitHub Pages servir os arquivos sem Jekyll |

## Ver no computador

```bash
python3 -m http.server 8000
```

Abra <http://localhost:8000>.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub (por exemplo, `sitio-belo`).
2. Na pasta do projeto:

   ```bash
   git init -b main
   git add .
   git commit -m "Publica o site do Sítio Belo"
   git remote add origin https://github.com/<usuario>/sitio-belo.git
   git push -u origin main
   ```

3. No repositório, abra **Settings → Pages**.
4. Em **Build and deployment**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.
5. Em alguns minutos o site estará em `https://<usuario>.github.io/sitio-belo/`.

Todos os caminhos são relativos, então o site funciona em qualquer nome de repositório.

## Antes de divulgar

- [ ] **E-mail de contato:** troque `CONTACT_EMAIL` no início de `app.js` (hoje é o endereço provisório `contato@sitiobelo.com.br`).
- [ ] **Prévia em redes sociais:** em `index.html`, troque o `og:image` pelo endereço completo
      (`https://<usuario>.github.io/sitio-belo/assets/og_cover.jpg`). Muitos serviços ignoram caminhos relativos.
- [ ] **Textos:** revise o painel final. A coluna "Estudo Solar" não tem uma prancha de estudo solar publicada.
- [ ] **Privacidade:** confira se as pranchas e o PDF podem ficar públicos.

## Formulário

Por ser um site estático, o envio não passa por servidor: o botão abre o aplicativo de e-mail do visitante
com a mensagem preenchida, e é a pessoa que envia.
