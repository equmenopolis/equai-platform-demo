# EQU AI Platform Demo — stress-test harness

A static React SPA that opens InteLLA conversations against langx-backend. Built to
drive a **5000-concurrent-conversation stress test** from a fleet of VMs, all
pointing at one URL.

There is no backend in this repository. The browser talks to the EQU AI Platform
directly.

> **Read [Security posture](#security-posture) before deploying.** This app ships an
> API key inside its JavaScript bundle, deliberately. That is only acceptable with a
> throwaway staging key that is rotated after the test.

## Architecture

```
Browser (static files on Firebase Hosting)
  │
  ├─ POST https://stg.api.equ.ai/v1/sessions
  │      Authorization: Bearer <VITE_EQU_AI_PLATFORM_API_KEY>
  │      { scenario_id, user_id, dummy_intella: false }
  │   ← { session: { id }, nonce, conversation_url }
  │
  └─ <iframe src={conversation_url}>  ── learner-webapp
                  │
                  └─ postMessage: SESSION_STARTED / SESSION_ENDED /
                     SESSION_CANCELED / SESSION_ERROR / SESSION_REPORTING /
                     SESSION_REPORTED   →  drives every UI state transition
```

No server, no webhook receiver, no SSE, no polling. The iframe's `postMessage`
events are the only session signal.

**Why no webhooks.** An earlier version of this demo ran a Next.js server whose job
was to hold the API key, receive platform webhooks, and bridge them to the browser
over SSE. For a stress test that server was pure overhead — it needed capacity
planning of its own, and its webhook store was in-memory and capped. Since this
harness does not display assessment results, the webhook path had no remaining
purpose. It was removed along with the server.

**What was given up.** Assessment results are not fetched or rendered. If you need
them, `GET /v1/sessions/:id/results` returns the same payload the
`assessment_completed` webhook carried (same `buildResultData` source), with an
`isFinished` flag to poll on.

## Security posture

**The API key is compiled into the JavaScript bundle and is readable by anyone who
loads the page.** This is a deliberate trade, not an oversight. A browser cannot
hold a secret — any scheme to hide one ships its own defeat alongside it.

Rules for operating this harness:

1. **Use a dedicated key created only for the test run.** Never a shared key, never
   a production key.
2. **Staging only.** `VITE_EQU_AI_PLATFORM_URL` must point at `stg.api.equ.ai`.
   This one is enforced, not just documented: `src/lib/platform.ts` refuses to
   create a session when the resolved base URL is `https://api.equ.ai`, since
   building against production would publish a production credential.
3. **Rotate immediately after the run.** Revoke the key the moment the test ends.
4. **Do not leave the site deployed** once testing is done. Hosting serves
   `X-Robots-Tag: noindex, nofollow` so the site is at least not indexed while
   it is up.

An EQU platform API key is broadly scoped. Anyone who extracts it from the bundle
can, against staging:

| Endpoint | Exposure |
|---|---|
| `GET /v1/sessions` | List every session and `user_id` under the customer |
| `GET /v1/sessions/:id/transcripts` | Read full conversation transcripts |
| `GET /v1/sessions/:id/audios` | Retrieve session audio |
| `POST /v1/webhooks` | Repoint webhook delivery to an attacker's URL |
| `DELETE /v1/users/:userId/data` | **Irreversibly** delete user data |

There is also no rate limiting on `POST /v1/sessions`, so a leaked key has no brake
on session creation.

If you ever need this app with a key that matters, put a server back in front of it
— that is the only thing that actually works.

## URL parameters

The automation contract. Each VM drives one browser per conversation and sets these
per run.

| Param | Default | Purpose |
|---|---|---|
| `userId` | `stress-<uuid>` | Identifier sent as `user_id`. Sanitised to `^[A-Za-z0-9._-]{1,100}$`; invalid input falls back to a generated id |
| `scenario` | first entry in `DEMO_SCENARIOS` | Select a scenario by id, skipping the dropdown |
| `autostart` | off | `autostart=1` creates the session on mount, no click needed |

```
https://equai-stress-demo.web.app/?autostart=1&userId=vm03-conv07&scenario=develop/speaking-test-1
```

**Give every concurrent conversation a distinct `userId`.** langx-backend
auto-creates unknown users, but its find-or-create is not transactional — two
simultaneous first-time requests carrying the *same* id can collide on a unique
constraint and return 500. Unique ids per conversation avoid this entirely.

## Environment variables

Vite only exposes variables prefixed `VITE_`. Values are read at **build** time and
baked into `dist/` — changing one requires a rebuild, not just a restart.

| Variable | Required | Example | Description |
|---|---|---|---|
| `VITE_EQU_AI_PLATFORM_API_KEY` | ✓ | `gm_…` | Bearer token. **Ships to the browser** |
| `VITE_EQU_AI_PLATFORM_URL` | ✓ | `https://stg.api.equ.ai` | Platform base URL |
| `VITE_LEARNER_WEBAPP_URL` | — | `https://develop-langx-learner-webapp-2aru7nyvta8n.web.app` | Overrides the origin of the platform-issued `conversation_url`, preserving its path and nonce |
| `VITE_SCENARIO_ID_FREE_CONVERSATION` | — | `develop/con-school-10min-gemini-1` | Override the built-in scenario id |
| `VITE_SCENARIO_ID_SPEAKING_TEST` | — | `develop/speaking-test-1` | ↑ |
| `VITE_SCENARIO_ID_CAN_DO_LESSON` | — | `develop/S1_T1_about-me` | ↑ |

`.env.develop` is loaded by `--mode develop`. Copy `.env.sample` to start.
Neither `.env.develop` nor `.env.local` is committed.

## Local development

```bash
cp .env.sample .env.develop     # fill in the key
pnpm install
pnpm dev                        # http://localhost:3000
pnpm typecheck                  # tsc
```

`pnpm dev` runs `vite --mode develop`, so dev and build read the same
`.env.develop` — there is only ever one environment here.

No tunnel required. Nothing needs to reach this machine from the internet.

## Deployment

Firebase Hosting, project `langx-develop`, site `equai-stress-demo` — separate from
`equai-platform-develop`, which serves a different app.

```bash
pnpm build:develop                          # tsc && vite build --mode develop
firebase deploy --only hosting:stress       # → https://equai-stress-demo.web.app
```

The build output in `dist/` is plain static files. Any static host works; Firebase
is chosen to match how `langx-learner-webapp` already deploys.

## Session lifecycle

The parent listens on `window.message` and **validates `event.origin` against the
iframe `src`** before trusting any message — see
`src/components/EquAIPlatform/IntellaFrame.tsx`.

| Type | Trigger | Effect |
|---|---|---|
| `SESSION_ID_ASSIGNED` | InteLLA assigns a session id | — |
| `SESSION_STARTED` | Learner enters the active conversation | — |
| `SESSION_ENDED` | Conversation completed normally | Close iframe, show end panel |
| `SESSION_CANCELED` | Manual stop, or exit from a pre-conversation screen | Close iframe, show "ended early" |
| `SESSION_ERROR` | Timeout or in-session platform error | Close iframe, show "ended early" |
| `SESSION_REPORTING` | Learner opened the in-call problem report | Keep iframe open — it owns the lifecycle |
| `SESSION_REPORTED` | Learner finished the report | Close iframe, show "ended early" |

## Scenarios

Defined in `src/lib/scenarios.ts`. Scenario ids differ per environment, so each
row resolves in this order: the env var, then the staging id (because
`VITE_EQU_AI_PLATFORM_URL` is not production), then the production id.

| Label | Staging id (used) | Production id | Env var | Produces assessment |
|---|---|---|---|---|
| Free conversation | `develop/con-school-10min-gemini-1` | `conversation-school-10min-6` | `VITE_SCENARIO_ID_FREE_CONVERSATION` | No |
| Speaking test | `develop/speaking-test-1` | `speaking-test-2` | `VITE_SCENARIO_ID_SPEAKING_TEST` | Yes (not rendered here) |
| Can-Do lesson | `develop/S1_T1_about-me` | `HS1_my-house1` | `VITE_SCENARIO_ID_CAN_DO_LESSON` | Yes (not rendered here) |

The staging ids are what `?scenario=` must match — the dropdown and the table
under it both show the resolved id.

## Known limits

- **InteLLA agent pool.** Each session reserves an agent. Whether the pool sustains
  5000 concurrent reservations is unverified and is likely the real ceiling of the
  test — confirm before the run.
- **No rate limiting** on `POST /v1/sessions`.
- **Non-transactional user auto-create** — see the `userId` note above.
- **Results are not rendered.** By design; see [Architecture](#architecture).

## Stack

React 19 · Vite · Tailwind CSS 4 + shadcn/ui + Base UI · Framer Motion · Sonner · Zod

Mirrors the toolchain of `langx-learner-webapp/apps/langx-frontend`.
