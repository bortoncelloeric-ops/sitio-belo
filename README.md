# Sítio Belo

Site de página única, guiado pela rolagem, do projeto de uma casa de campo em Amargosa · BA (Vale do Jiquiriçá).
HTML, CSS e JavaScript puros, sem build e sem dependências.

**No ar:** https://bortoncelloeric-ops.github.io/sitio-belo/

## Como funciona

A rolagem percorre uma sequência contínua de 149 quadros (`assets/seq/`) desenhada num `<canvas>` em tela cheia:
dia claro → hora dourada na varanda → piscina ao pôr do sol → noite → vista aérea. O motor (`engine.js`) suaviza a
rolagem com interpolação (lerp) independente da taxa de quadros, mistura quadros vizinhos, carrega primeiro o quadro 0 e
um a cada 8, e transmite o resto em segundo plano.

| Arquivo | Função |
| --- | --- |
| `index.html` | Marcação, narrativa, painel final e modal de galeria/pranchas |
| `styles.css` | Visual editorial e responsividade |
| `engine.js` | Motor de quadros em canvas (`window.SBFilm`) |
| `app.js` | Sincronia dos textos, indicador, painel final, galeria, pranchas e formulário |
| `assets/` | Sequência de quadros, renders, pranchas, miniaturas, PDF A3 e emblema |

## Ver no computador

```bash
python3 -m http.server 8000
```

Abra <http://localhost:8000>.

## Formulário

Por ser um site estático, o botão abre o aplicativo de e-mail do visitante com a mensagem pronta
(endereço em `CONTACT_EMAIL`, no início de `app.js`).
