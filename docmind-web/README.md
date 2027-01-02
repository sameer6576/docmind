# DocMind web

Frontend for `docmind-api`.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards `/api` to `http://localhost:8081`;
set `API_URL` to use another address.

`npm run build` writes a static site to `dist/`. Whatever serves it must forward `/api`
to the backend and return `index.html` for unknown paths.
