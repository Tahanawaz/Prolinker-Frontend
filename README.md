# ProLinker website

React + Vite + TypeScript + Tailwind. It talks only to the ProLinker API.

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:5173
```

`VITE_API_URL` is the only setting that matters in production. Everything in it is public.

## Validation rules

`src/shared/` is a copy of the API's Zod schemas. Do not edit it here: change
`backend/shared`, then run `npm run sync:shared`. A test fails while the copy is out of date
(it is skipped when the backend folder is not next to this one).

## Look and feel

Colours, fonts and shadows are defined in `tailwind.config.ts` (`brand` is the green).
Small-screen rules (touch targets, tables as cards) are at the end of `src/styles/index.css`.

## Checks

`npm run check` runs formatting, lint, type-check and tests; `npm run build` builds.
