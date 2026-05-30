# DataLy Frontend

Next.js 15 (App Router) + TypeScript + Tailwind CSS. Databricks-inspired SaaS dashboard.

**Does not process CSVs in the browser** — all dataset work goes through FastAPI (`services/` + `lib/api.ts`).

## Stack

- **Next.js App Router** — Server Components for data pages; Client Components for upload, charts, chat, SQL
- **Tailwind CSS** — Databricks-style dark sidebar, light workspace
- **Mock data** — `lib/mock-data.ts` until backend is connected

## Structure

```
frontend/
├── app/
│   ├── (auth)/          # Login, signup, forgot password
│   └── (dashboard)/     # Sidebar + topbar shell
├── components/          # UI, layout, datasets, dashboards, ai, jobs
├── lib/                 # api, auth, constants, mock data
├── services/            # Placeholder API layer (swap for FastAPI)
├── hooks/               # Client data hooks
└── types/               # TypeScript contracts
```

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → redirects to `/workspace`.

## FastAPI integration

1. Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local`
2. Replace mock returns in `services/*.ts` with `lib/api.ts` helpers
3. Enable `rewrites` in `next.config.ts` for local proxy (optional)
4. Wire `lib/auth.ts` to JWT endpoints
