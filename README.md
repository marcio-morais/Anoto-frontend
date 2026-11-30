# Anotô – interface

Interface web (React + Vite + TypeScript) do Anotô, app de finanças para quem divide gastos em casa.

A apresentação, as capturas de tela e o passo a passo para rodar estão no repositório da API: [Anoto-backend](https://github.com/marcio-morais/Anoto-backend).

```bash
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:3000
npm run dev
npm run build          # gera dist/
```

## Publicar no Cloudflare (Workers Builds)

| Campo | Valor |
|---|---|
| Comando de build | `npm run build` |
| Comando de implantação | `npx wrangler deploy --assets=dist --name=anoto-frontend --compatibility-date=2026-11-01` |
| Variável de build | `VITE_API_URL` com o endereço da sua API, sem barra no final |

Troque `anoto-frontend` pelo nome do seu Worker. `VITE_API_URL` é lida no build: se mudar, faça um novo build.

Qualquer outra hospedagem de site estático também serve: publique a pasta `dist`.

## Licença

[AGPL-3.0](LICENSE).
