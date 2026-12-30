# BU Stranger

Anonymous stranger chat for Bangla and English speakers, plus a viral **Year Recap** card generator.

- **Text Stranger**: instant anonymous 1:1 chat, matched by language (বাংলা / English) and topic.
- **Voice Stranger**: peer-to-peer WebRTC voice calls with live chat on the side.
- **Year Recap**: ~1 minute of questions → an HD card (Bangla or English) with a share link for Facebook.

No sign-up. Users land straight on the dashboard.

## Stack

| Layer | Tech |
| --- | --- |
| Web | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4, Motion |
| Realtime | Socket.IO (matchmaking, chat relay, WebRTC signaling) |
| API | Node.js, Express 5, Zod, Pino |
| Database | MongoDB (Mongoose): recaps and moderation reports |
| Share cards | Skia via `@napi-rs/canvas` (HarfBuzz shaping, so Bangla conjuncts render correctly) |

## Project layout

```
bu-stranger/
├── backend/                     # API + realtime gateway
│   └── src/
│       ├── config/              # env validation (zod), MongoDB connection
│       ├── core/                # logger, errors, token-bucket rate limiter
│       ├── middleware/          # error handling
│       ├── shared/contracts.ts  # socket event contract (mirrored in frontend)
│       ├── socket/              # Socket.IO server + gateway wiring
│       └── modules/
│           ├── matchmaking/     # pure queue service (language = hard, topic = soft) + gateway
│           ├── session/         # live sessions, lifecycle orchestration, aliases
│           ├── chat/            # message relay (never stored)
│           ├── call/            # WebRTC signaling relay + ICE server config route
│           ├── moderation/      # reports (hashed IPs), cooldown after repeated reports
│           ├── presence/        # online / waiting counters, throttled broadcast
│           ├── recap/           # schema → service → repository → controller → routes
│           └── health/
└── frontend/                    # Next.js app
    ├── assets/fonts/            # card fonts (Jakarta, Hind Siliguri, Noto Color Emoji)
    └── src/
        ├── app/                 # routes only (thin)
        │   ├── (dashboard)/     # /, /chat, /call, /recap  (shared shell + socket provider)
        │   ├── r/[id]/          # public share page with Open Graph tags
        │   └── api/recap/[id]/image/  # PNG card renderer
        ├── modules/
        │   ├── home/            # dashboard
        │   ├── stranger/        # session state machine hook + chat UI
        │   ├── call/            # WebRTC hook + call UI
        │   └── recap/           # wizard, card renderer, share actions, API clients
        └── shared/              # UI kit, layout, socket singleton, contracts, utils
```

## Run locally

Requirements: Node 20+ (24 recommended). MongoDB is optional in development: without it the API falls back to in-memory storage.

```bash
npm run setup          # installs root, backend and frontend deps
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
npm run dev            # API on :5050, web on :3030
```

Open http://localhost:3030. To test matching, open two browser windows (or one normal + one private window).

Other scripts: `npm test` (backend unit tests), `npm run typecheck`, `npm run lint`, `npm run build`.

### Test from a phone (same Wi-Fi)

```bash
npm run dev:lan
```

Prints an `https://<lan-ip>:3443` link and a QR code. One HTTPS proxy ([scripts/dev-lan.mjs](scripts/dev-lan.mjs)) serves the web app, API and websockets on a single origin with a self-signed certificate (kept in `.certs/`, regenerated when your IP changes). HTTPS is what lets the phone use its microphone. Accept the certificate warning once.

### With Docker

```bash
docker compose up --build    # MongoDB + API + web
```

## Configuration

**backend/.env**

| Var | Purpose |
| --- | --- |
| `PORT` | API port (default 5050) |
| `CORS_ORIGINS` | Comma-separated web origins allowed to call the API |
| `MONGODB_URI`, `MONGODB_DB` | MongoDB connection (required in production) |
| `TRUST_PROXY` | Number of reverse proxies in front of the API (for correct client IPs) |
| `STUN_URLS`, `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` | WebRTC ICE servers |

**frontend/.env.local**

| Var | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Public API URL (browser + Socket.IO) |
| `NEXT_PUBLIC_SITE_URL` | Public site URL, used in share links and OG tags |
| `API_URL_INTERNAL` | Optional API URL reachable from the Next.js server (e.g. inside Docker) |

## Going to production

- **HTTPS is required** for microphone access on any host other than `localhost`.
- **Add a TURN server** (e.g. coturn or a managed one). STUN alone fails on some mobile carriers and strict NATs, and those calls show "Audio could not connect".
- **Facebook previews** need a public `NEXT_PUBLIC_SITE_URL`. Facebook cannot fetch `localhost`. Use the [Sharing Debugger](https://developers.facebook.com/tools/debug/) to refresh a cached preview.
- **Scaling the realtime API**: matchmaking state is in memory, so run a single API instance, or move queues/sessions to Redis and add the Socket.IO Redis adapter with sticky sessions before scaling out.
- Chat messages and audio are never stored. Only recaps and (hashed) reports go to MongoDB; reports expire after 30 days.

## How matching works

1. A user picks a mode (text/voice), a language and a topic.
2. They join the `mode:language` queue. Language is never mixed.
3. An exact topic match is preferred. "Anything" matches any topic, and after 15 s of waiting different topics may be paired.
4. The last partner and anyone you reported are skipped, so "Next" really gives you someone new.
5. In voice mode the longer-waiting peer sends the WebRTC offer, and signaling flows through the session only.

## Year Recap cards

Three post styles, rendered server-side as 1080×1350 PNGs (`/api/recap/:id/image?style=poster|spotlight|stats`) plus a 1200×630 link preview (`format=og`):

- **Headline (poster):** a big headline (user-written or one of the mood's ready-made lines) with a mood illustration.
- **Spotlight:** the illustration takes centre stage, with the persona title.
- **Stats:** every answer, ratings and score.

The illustration follows the mood ([card/scenes.ts](frontend/src/modules/recap/card/scenes.ts)): a tough year shows a person with their head in their hand, a breakthrough a celebration, a peaceful year someone meditating, and so on. Grind and growth years pick a person by role or strongest rating.

## Credits

- Illustrations: [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji), MIT license (copy in `frontend/assets/illustrations/`).
- University of Barishal colours, logo and campus photo are taken from [bu.ac.bd](https://www.bu.ac.bd/). This is an unofficial student project, so get permission from the university before using its logo publicly.
