# Allana Souza QA - Site Local

Site one-page de portfólio e serviços QA.

## Rodar localmente

1. Abra o terminal na pasta do projeto `c:\dev\SiteAllanaSouzaQA`
2. Execute:

```bash
npm start
```

3. Para desenvolvimento com live reload automático, execute:

```bash
npm run dev
```

4. Para iniciar o servidor local em HTTPS, execute:

```bash
npm run https
```

5. Acesse em:

```
http://localhost:3000
```

ou, se estiver usando HTTPS:

```
https://localhost:3443
```

## Arquivos principais

- `index.html` — versão em português
- `index_en.html` — versão em inglês
- `styles.css` — estilo global
- `favicon.svg` — ícone do site
- `server.js` — servidor local estático

## Personalização

- Ajuste o número da porta em `server.js` via `PORT` se precisar:

```bash
PORT=4000 npm start
```
