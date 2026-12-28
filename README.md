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
  <img src="docs/assets/dashboard-main.png" alt="LinkHub — Main Dashboard with collapsible sidebar, categories, and bookmark cards" width="100%">
</p>

LinkHub features a refined **Obsidian Amber** dark interface with a collapsible sidebar, rich thumbnail previews, instant `Cmd+K` search, and curated starter bookmarks for students and developers:

<p align="center">
  <img src="docs/assets/dashboard-footer.png" alt="LinkHub — Dashboard cards, pagination controls, and footer" width="100%">
</p>

### Core Workflows

<table align="center">
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/add-bookmark.png" alt="Add Bookmark modal with AI metadata autofill and tags" width="100%"><br>
      <sub><strong>Add Bookmark</strong> — AI metadata autofill, category &amp; tags</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/new-category.png" alt="New Category modal with 225+ icon picker, accent colors, and privacy lock" width="100%"><br>
      <sub><strong>New Category</strong> — 225+ icons, accent colors &amp; encryption lock</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/share-qr.png" alt="Share Category via QR Code modal with copyable share code and PNG download" width="100%"><br>
      <sub><strong>Share via QR</strong> — Scannable QR code, short code &amp; PNG export</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/security-pin.png" alt="6-digit Security PIN lock screen" width="100%"><br>
      <sub><strong>Security PIN</strong> — 6-digit vault lock screen</sub>
    </td>
  </tr>
</table>

### Account &amp; Authentication

<table align="center">
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/settings-account.png" alt="Settings — Account and profile photo management" width="100%"><br>
      <sub><strong>Settings</strong> — Account, profile photo &amp; preferences</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/login-screen.png" alt="Sign in screen with Email and Google OAuth" width="100%"><br>
      <sub><strong>Sign In</strong> — Email/Password &amp; Google OAuth</sub>
    </td>
  </tr>
</table>

### Mobile Experience

Take LinkHub anywhere with a responsive mobile layout, rounded photo-only avatar, slide-out navigation drawer, and bottom quick-add bar:

<p align="center">
  <img src="docs/assets/mobile-home.png" alt="LinkHub mobile home view with category bar, cards, and bottom navigation" width="280">
  &nbsp;&nbsp;&nbsp;
  <img src="docs/assets/mobile-drawer.png" alt="LinkHub mobile navigation drawer" width="280">
</p>
<p align="center">
  <sub><strong>Mobile Home &amp; Navigation Drawer</strong> — Touch-friendly categories, quick add &amp; slide-out menu</sub>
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
