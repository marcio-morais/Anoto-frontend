# Anotô – frontend

React + Vite + TypeScript, plain CSS (light/dark, mobile adjustments), tab navigation in state (no router). API in the `Anoto-backend` repository.

`VITE_API_URL` points to the API and is read at build time. Only public values may use the `VITE_` prefix.

Code, names and comments in English; user-facing text in Portuguese. Amounts are signed (negative = money out): format only, never flip.

The chat ("Perguntar", shown only when `meta.chatEnabled`) keeps the conversation in memory through `useChat` in `App`; signing out must clear it. Its layout is one centred column: the question box starts mid-screen and sticks to the foot once there is a conversation; Enter sends, Shift+Enter breaks the line; the note about what goes to the AI provider must stay visible. Answers may carry `files` (rows), turned into Excel, PDF, TXT or a summary picture on the device (`chatFiles.ts`, `chatImage.ts`; the Excel library loads on first use, PDF is written by hand to avoid a dependency). The microphone uses the browser's speech recognition (`useSpeech`), never sends by itself, and the screen says the audio goes to the browser's speech service.

Resumo and Lançamentos share the account filter held in `App` (collapsed into one button on phones): connection, then account type (`accountScope.ts` turns them into `?accounts=1,2` on `/summary` and `/transactions`; no ids means all). A change of filter shows skeletons; a change of month dims the old numbers. With only checking and savings selected (`bankOnly`) the Resumo becomes money in and out (`AccountSummary`) and transfers, card bill payments included, count; the installments card shows only when there are installments. With only cards selected (`cardOnly`), Lançamentos offers à vista / parcelado instead of entradas / saídas.

Lançamentos shows the bank's text cleaned (`cleanMerchant`: statement city suffix and middleman prefix) or the person's nickname (`NicknameBox`, listed in Ajustes). Display only. `NicknameBox` can ask the AI for the business name (only with `chatEnabled`; it fills the field, never saves) or open a Google search; the screen says what is sent.

Pull to refresh (`PullToRefresh`, on Resumo, Lançamentos and Conciliação) reloads `meta` and every mounted `useLoad`; the browser's own gesture is off.

When the API contract changes, update `src/api.ts` and `src/types.ts`. Before finishing a change: `npm run build`.
