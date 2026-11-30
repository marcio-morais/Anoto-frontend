# Anotô – frontend

React + Vite + TypeScript, plain CSS (light/dark, mobile adjustments), tab navigation in state (no router). API in the `Anoto-backend` repository.

`VITE_API_URL` points to the API and is read at build time. Only public values may use the `VITE_` prefix.

Code, names and comments in English; user-facing text in Portuguese. Amounts are signed (negative = money out): format only, never flip.

The chat ("Perguntar", shown only when `meta.chatEnabled`) keeps the conversation in memory through `useChat` in `App`; signing out must clear it.

Resumo and Lançamentos share the account filter held in `App` (`?accounts=1,2` on `/summary` and `/transactions`; none selected means all).

When the API contract changes, update `src/api.ts` and `src/types.ts`. Before finishing a change: `npm run build`.
