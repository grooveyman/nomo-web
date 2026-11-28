# Nomo Web Dashboard

Oversight dashboard and public appeal page for **MoMo Fraud Shield (Nomo)**. React + TypeScript + Vite, styled with Tailwind CSS v4 and [shadcn/ui](https://ui.shadcn.com) (Radix, neutral theme, Geist font), talking only to the Nomo backend's `/v1` endpoints.

Light mode is the default; the theme toggle (header, or the user menu in the sidebar) switches to dark and is remembered per browser. Add more shadcn components with `npx shadcn@latest add <name>`.

- Live backend: https://nomo-backend-9bcg.onrender.com (Swagger UI at `/docs`)
- The free Render instance sleeps after 15 min idle; the app shows a "Waking the server…" banner until `GET /v1/health` answers. Open the site a minute before a demo.

## Run locally

```bash
npm install
cp .env.example .env.local   # VITE_API_BASE_URL=https://nomo-backend-9bcg.onrender.com
npm run dev                  # http://localhost:5173
```

Point `VITE_API_BASE_URL` at `http://localhost:8080` to use a local backend.

## Demo accounts

| Role | E-mail | Password |
| --- | --- | --- |
| ADMIN | admin@demo.momoshield | Admin123! |
| REVIEWER | reviewer@demo.momoshield | Review123! |
| PARTNER (MTN) | mtn@demo.momoshield | Partner123! |

## Pages

| Route | Roles | Notes |
| --- | --- | --- |
| `/login` | everyone | |
| `/` | all | Tiles, 14-day chart, top signatures; refreshes every 10 s |
| `/alerts` | all (PARTNER: own provider) | Polls every 3 s with `since`; new alerts slide in and flash for 5 s |
| `/numbers`, `/numbers/:number` | all; actions ADMIN/REVIEWER | Confirm / Put under review / Clear with a required reason |
| `/review` | ADMIN, REVIEWER | Numbers under review, corrections, tactic candidates, appeals; refreshes every 5 s |
| `/sequences` | ADMIN, REVIEWER | |
| `/tactics` | all; edit ADMIN/REVIEWER | Active toggle, bonus 20/40, new tactic |
| `/exports` | all | Confirmed numbers CSV |
| `/audit` | ADMIN | |
| `/demo` | ADMIN | Reset, simulate reports / missed scams / false alarms |
| `/appeal` | public | No sign-in |

## Deploy

`VITE_*` variables are baked in at build time, so rebuild after changing them.

- **Vercel**: framework Vite, build `npm run build`, output `dist`, env `VITE_API_BASE_URL`. `vercel.json` already has the SPA rewrite.
- **Netlify**: build `npm run build`, publish `dist`, env `VITE_API_BASE_URL`. `public/_redirects` already has the SPA rewrite.
- **Render static site**: build `npm ci && npm run build`, publish `dist`, env `VITE_API_BASE_URL`, rewrite `/*` → `/index.html`.

## Structure

```
src/
  config.ts            API_BASE_URL
  api/                 client.ts (fetch, JWT, errors, 401), types.ts, endpoints.ts
  auth/                AuthContext.tsx, RequireRole.tsx
  components/          Layout (sidebar shell), badges, ChainChips, StatTile, ReasonDialog, TacticForm, theme, …
  components/ui/       shadcn/ui primitives (generated)
  pages/               one file per route
  lib/                 labels.ts (chain item labels, colours), format.ts (Ghana time, masking), utils.ts (cn)
```
