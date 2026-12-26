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

TxnNova case study: `/projects/txnnova` (Vercel already rewrites unknown paths to `index.html`).

## Deploy to Vercel (free)

1. Push this repo to GitHub (e.g. `byakshendra-in`).
2. In [Vercel](https://vercel.com), **Add New Project** and import the repo (separate from the TxnNova / wealthflow project).
3. Framework preset: **Vite**. Build command: `npm run build`. Output: `dist`.
4. Add custom domains:
   - `byakshendra.in` (apex)
   - `www.byakshendra.in` → redirect to apex (optional)

### DNS (at your domain registrar)

| Record | Name | Value |
|--------|------|--------|
| A or ALIAS | `@` | Vercel apex IP / ALIAS (shown in Vercel dashboard) |
| CNAME | `www` | `cname.vercel-dns.com` |

Leave existing subdomain records alone (e.g. `txnnova` → wealthflow frontend project).

## Build

```bash
npm run build
npm run preview
```

## Stack

- Vite + React 19 + TypeScript
- CSS Modules + design tokens (no UI framework)
- Static SPA — no backend
