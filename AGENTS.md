# equai-platform-demo

Static React 19 + Vite SPA. **No backend, no server, no API routes.** Read
`README.md` before changing anything — it is the architecture contract this repo
is checked against.

## Non-negotiables

- **Never reintroduce a server.** No Next.js, no API routes, no SSR, no webhook
  receiver. The iframe's `postMessage` lifecycle is the only session signal.
- **Every `VITE_*` value ships to the browser.** Vite inlines them at build time.
  Never put a value here that would matter if it leaked — see README
  "Security posture".
- **Staging only.** `VITE_EQU_AI_PLATFORM_URL` points at `stg.api.equ.ai`.

## Layout

`src/lib/platform.ts` is the only module that talks to the EQU AI Platform.
`src/lib/runParams.ts` owns the URL-parameter contract the stress-test VMs drive.
`src/consts.ts` holds the InteLLA `postMessage` types.

## Commands

```bash
pnpm dev              # vite, http://localhost:5173
pnpm typecheck        # tsc
pnpm build:develop    # tsc && vite build --mode develop
pnpm preview          # serve dist/
```
