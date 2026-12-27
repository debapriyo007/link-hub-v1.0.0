<p align="center">
  <picture>
    <source alt="LinkHub — Private, Smart Bookmark Vault" srcset="docs/assets/readme-banner.png">
    <img alt="LinkHub — Private, Smart Bookmark Vault" src="docs/assets/readme-banner.png" width="100%">
  </picture>
</p>

<div align="center">

# LinkHub

</div>

<div align="center">

  LinkHub is a fast, private, cloud-synced bookmark vault without clutter or ads. Save any URL with AI-powered metadata autofill, organize with categories and tags, lock your vault with a 6-digit PIN, and beam links across devices via QR code.<br>
  Works seamlessly across desktop, tablet, and mobile browsers.

</div>

## Screenshots

<p align="center">
  <img src="docs/assets/dashboard-main.png" alt="LinkHub — Main Dashboard" width="100%">
</p>

LinkHub features a refined **Obsidian Amber** dark interface with a collapsible sidebar, hover actions, and optional seasonal **Winter & Holiday Effects** (snowfall, card snow caps, fairy lights, Santa-hat logos, and a 3D Santa sleigh flyby):

<p align="center">
  <img src="docs/assets/dashboard-main.png" alt="Expanded sidebar view" width="49%">
  <img src="docs/assets/dashboard-compact.png" alt="Collapsed sidebar with compact Lh mark and hover actions" width="49%">
</p>

| | |
|:---:|:---:|
| ![Spotlight command palette search](docs/assets/spotlight-search.png) | ![Add bookmark with AI metadata autofill](docs/assets/add-bookmark.png) |
| Spotlight command palette (`Cmd+K`) | Add bookmark with AI autofill |
| ![Share bookmark via QR code](docs/assets/share-qr.png) | ![6-digit Security PIN lock screen](docs/assets/security-pin.png) |
| Share bookmark via QR code | 6-digit Security PIN lock screen |
| ![Settings — Account and profile details](docs/assets/settings-account.png) | ![Settings — Obsidian Amber theme and holiday effects](docs/assets/settings-themes.png) |
| Account & profile settings | Obsidian Amber & holiday effects controls |
| ![Sign in screen with email and Google OAuth](docs/assets/login-screen.png) | ![Collapsed sidebar with category quick actions](docs/assets/dashboard-compact.png) |
| Sign in with Email or Google | Collapsed sidebar & category quick actions |

Take LinkHub anywhere with a responsive mobile interface and bottom quick-add bar:

<p align="center">
  <img src="docs/assets/mobile-app.png" alt="LinkHub mobile responsive interface" width="300">
</p>

## Platforms & Deployment

Run LinkHub in the browser or deploy your own private instance with zero hassle.

| Platform | Support |
|----------|---------|
| Desktop Web | Chrome, Edge, Brave, Arc, Safari, Firefox |
| Mobile Web | Responsive touch UI with bottom quick-action bar |
| Self-Hosted | Express + Vite server (`node server.ts`) |
| Serverless | Netlify build + Netlify Functions (`netlify.toml`) |

## Features

- Save bookmarks with automatic **AI metadata autofill** (title, description, tags, and preview thumbnail)
- Organize links into custom **categories**, **favorites**, and **#tags** with grid and list views
- Instant **Spotlight command palette** (`Cmd+K` / `Ctrl+K`) searching titles, domains, tags, and categories
- **6-digit Security PIN** vault lock with optional recovery question and re-authentication reset
- **QR Beam sharing** with scannable QR codes, share codes, copyable URLs, PNG download, and server-side revocation
- **Collapsible sidebar** with drag-to-resize width, hover expansion, and compact `Lh` monogram logo
- **Firebase Authentication** (Email/Password + Google OAuth) and real-time **Cloud Firestore** sync
- **Obsidian Amber** signature dark theme with toggleable **Winter & Holiday Effects**, **Snowfall Animation**, intensity presets, interactive card snow caps, fairy lights, Santa-hat branding (expanded & collapsed logos), and a lightweight 3D Santa sleigh flyby
- **Backups & import/export** tools for migrating bookmarks across browsers
- **Hardened security defaults** including CSP headers, SSRF checks, rate limiting, and optional Firebase App Check

## Backend API

LinkHub runs an Express server in development (`server.ts`) and deploys cleanly via Netlify Functions (`netlify/functions`).

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/ai/link-metadata` | Server-side Gemini metadata & tag extraction |
| `POST` | `/api/links/thumbnail` | Fetch and validate link preview thumbnails |
| `POST` | `/api/stealth/reader` | Clean reader-mode content fetch with SSRF protection |
| `POST` | `/api/shares` | Create a QR / link share bundle |
| `GET` | `/api/shares/mine` | List authenticated user's active shares |
| `GET` | `/api/shares/:token` | Fetch public metadata for a share token |
| `POST` | `/api/shares/:token/resolve` | Resolve and import shared bookmarks |
| `POST` | `/api/shares/:token/revoke` | Revoke an existing share link |
| `POST` | `/api/auth/cleanup-unverified` | Rate-limited cleanup for unverified auth accounts |

## Security & Architecture

- **Client**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, Three.js (lazy-loaded seasonal sleigh overlay)
- **Backend**: Express 4 (mounted with Vite in dev; bundled to `netlify/functions` in production)
- **Data & Auth**: Firebase Auth + Cloud Firestore with strict security rules (`firestore.rules` + ESLint rules check)
- **AI Integration**: `@google/genai` kept strictly server-side behind `/api/ai/link-metadata` (never exposed in client bundles)
- **Headers & Protection**: `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Cache-Control: no-store` on `/api/*`

## Development

LinkHub uses Vite, React 19, TypeScript, and an Express entry point (`server.ts`).

### Prerequisites

- Node.js >= 20
- npm (or bun)
- A Firebase project with Authentication & Firestore enabled
- A Gemini API key (optional, required for server-side AI metadata autofill)

### Getting started

```bash
git clone https://github.com/debapriyo007/linkhub.git
cd linkhub
npm install
cp .env.example .env
npm run dev
```

The development server runs at `http://localhost:3000`.

### Environment variables

Configure secrets in `.env` (never commit real keys — see `.env.example` for the full list):

```env
# Server-side only (NEVER prefix with VITE_)
GEMINI_API_KEY="your_gemini_api_key"
PORT=3000
ALLOWED_ORIGINS="http://localhost:3000"
FIREBASE_PROJECT_ID="your_firebase_project_id"
FIRESTORE_DATABASE_ID=""
FIREBASE_SERVICE_ACCOUNT_JSON=""
APPCHECK_ENFORCE="false"

# Public client configuration
VITE_FIREBASE_APPCHECK_SITE_KEY=""
VITE_APPCHECK_PROVIDER="enterprise"
VITE_ENABLE_E2E_HOOK="false"
```

### Useful commands

```bash
npm run dev            # Start Express + Vite dev server on port 3000
npm run build          # Build production client bundle to dist/
npm start              # Run production server (node server.ts)
npm run lint           # TypeScript type-check (tsc --noEmit)
npm run lint:rules     # Validate Firestore security rules with ESLint
npm test               # Run unit, crypto, backend SSRF, and rules tests
npm run test:emulator  # Run Firestore emulator integration tests
```

## Community

- [GitHub](https://github.com/debapriyo007)
- [X (Twitter)](https://x.com/Debapri28540147)
- [Instagram](https://www.instagram.com/debu_21_21)

## Security & Privacy Policy

LinkHub keeps sensitive API keys strictly on the server and isolates each user's bookmarks behind Firebase Authentication and Firestore security rules.

- Maintainer & reviewer: [debapriyo007](https://github.com/debapriyo007)
- Vulnerability reporting: email `debapriyo00@gmail.com` or open a private security advisory on GitHub

---

<p align="center">
  © 2026 <strong>LINKHUB</strong>. Designed &amp; engineered by <a href="https://github.com/debapriyo007">debapriyo007</a>.
</p>
