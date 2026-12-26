# By Akshendra — Studio Hub

Personal hub at **byakshendra.in**. Apple-style bento grid linking to subdomain products (TxnNova, MyProfile, and more).

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Adding a new subdomain product

Edit **one file**: `src/data/projects.ts`.

```ts
{
  slug: 'myapp',
  name: 'My App',
  tagline: 'One-line description.',
  subdomain: 'myapp',        // → https://myapp.byakshendra.in
  status: 'soon',              // 'soon' | 'live'
  accent: '#2563eb',
}
```

- Set `status: 'soon'` until the app is deployed (tile shows “Coming soon”, no link).
- Set `status: 'live'` when ready; the tile links to the case study at `/projects/{slug}` if one exists, otherwise to `https://{subdomain}.byakshendra.in`.
- Optional: add `featured: true` to make a project the large 2×2 hero tile (only one at a time).

Site copy (about, contact email, GitHub) is also in `src/data/projects.ts` under `site`. Case study copy lives in `caseStudies`.

TxnNova case study: `/projects/txnnova`. GitHub Pages serves `404.html` (a copy of `index.html`) so client routes still load.

## Deploy to GitHub Pages

Pushes to `main` run `.github/workflows/pages.yml`: install, `npm run build`, copy `index.html` to `404.html`, publish `dist`.

Custom domain: `byakshendra.in` (apex). `www` should CNAME to `akshendra17.github.io` so GitHub can redirect it to the apex.

### DNS (at GoDaddy)

Leave existing subdomain records alone (e.g. `txnnova` → Vercel).

| Record | Name | Value |
|--------|------|--------|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME | `www` | `akshendra17.github.io` |

Remove the GoDaddy parking A records on `@` before adding the GitHub ones.

## Build

```bash
npm run build
npm run preview
```

## Stack

- Vite + React 19 + TypeScript
- CSS Modules + design tokens (no UI framework)
- Static SPA — no backend
