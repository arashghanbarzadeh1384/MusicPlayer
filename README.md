<div align="center">

# NOIR

**A private, local-first music library and listening experience.**

Import your own collection, keep it in your browser, and listen through a
persistent audio engine with a real equalizer, visualizer, playlists, and
instant search.

[![Next.js](https://img.shields.io/badge/Next.js-16.5-black?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/tests-33_passing-2ea44f?style=flat-square&logo=vitest&logoColor=white)](./tests)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Adding Music](#adding-music)
- [Where Data Is Stored](#where-data-is-stored)
- [Audio Engine](#audio-engine)
- [Playlists](#playlists)
- [Search](#search)
- [Integrations](#integrations)
- [Settings](#settings)
- [Backup and Restore](#backup-and-restore)
- [Architecture](#architecture)
- [Testing and Quality](#testing-and-quality)
- [Browser Support](#browser-support)
- [Troubleshooting](#troubleshooting)

---

## Overview

NOIR is a local-first music player built for people who own their music. Files
are imported directly from your computer and stored in IndexedDB, so the
library survives page reloads and browser restarts without a server.

The interface is intentionally minimal and premium: deep black surfaces, soft
graphite layers, off-white typography, and a restrained gold accent. The entire
UI is in English and LTR.

> **Local-first by design.** No account is required. No audio is uploaded. The
> optional Spotify integration only reads account metadata and never downloads
> or copies Spotify audio.

---

## Features

### Library

- Import single files, multiple files, drag-and-drop, or an entire folder
- File System Access API folder picker with `webkitdirectory` fallback
- Metadata and embedded artwork extraction
- Supported formats: MP3, WAV, FLAC, M4A, AAC, OGG, OPUS
- Duplicate detection using content hashes
- Per-file import progress and a clear import summary
- Edit title, artist, album, album artist, genre, year, track/disc number, and lyrics
- Replace or remove artwork
- Delete tracks and remove them from playlists automatically
- Storage usage, quota, and persistent-storage status

### Playback

- Single persistent audio engine that survives route changes
- Play, pause, previous, next, seek, volume, mute
- Shuffle, repeat one, repeat all
- Queue loops back to the first track by default, with a Loop queue toggle on the Queue page
- Queue management: add to queue, play next, remove, clear
- Resume last session, playback position, volume, and rate
- Play counts and listening history
- Favorites and recently played
- Playback speed control

### Now Playing

- Large high-resolution artwork
- Track, artist, and album details
- Full transport controls and progress bar
- Queue panel, lyrics panel, and track information
- Favorite toggle
- Live Web Audio visualizer

### Audio Processing

- Real 5-band peaking equalizer applied to the output signal
- Equalizer presets and per-band control
- Spectrum, mirrored spectrum, and waveform visualizations
- Audio-reactive canvas rendering driven by an `AnalyserNode`

### Playlists

- Create, rename, delete, and favorite playlists
- Add, remove, and reorder tracks
- Custom playlist cover and description
- Track count and total duration
- Recently played playlists
- Smart playlists: Recently Added, Most Played, Favorite Songs, Recently Played, Never Played
- Import and export JSON, M3U, and M3U8

### Search

- Instant, scored search across songs, artists, albums, and playlists
- Keyboard navigation and suggestions
- Recent searches and clear search
- Optimized for large libraries

### Experience

- Responsive desktop and mobile layouts
- Persistent sidebar and mobile navigation
- Persistent player bar and mobile player
- Dark and light themes
- Reduced-motion support
- Keyboard shortcuts
- Accessible focus states and labels

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS 4, custom CSS design tokens |
| State | Zustand |
| Persistence | Dexie.js + IndexedDB, localStorage |
| Audio | Web Audio API, single `HTMLAudioElement` |
| Metadata | `music-metadata-browser` |
| Animation | Framer Motion |
| Icons | Lucide React |
| Forms | React Hook Form + Zod |
| Virtualization | TanStack Virtual |
| Testing | Vitest, Testing Library, fake-indexeddb |

---

## Getting Started

### Requirements

- Node.js 20 or newer
- npm 10 or newer
- A modern browser (Chrome or Edge recommended for the best codec and folder-picker support)

### Install and Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
npm run start
```

### Environment Variables

Copy `.env.example` to `.env.local` if you want to enable the Spotify
integration:

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `SPOTIFY_CLIENT_ID` | No | Spotify app client ID. Enables the Spotify integration. |
| `SPOTIFY_CLIENT_SECRET` | No | Optional server-side secret for confidential Spotify apps. |
| `SPOTIFY_REDIRECT_URI` | No | Overrides the default `<origin>/api/integrations/spotify/callback`. |

Everything except Spotify works without any environment variables.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript with `--noEmit` |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run tests in watch mode |

---

## Adding Music

Open **Import music** from the Home page, the Library, or drag files anywhere
onto the app.

1. **Choose files** for one or more audio files.
2. **Choose folder** to import a directory recursively. NOIR uses
   `window.showDirectoryPicker()` when available and falls back to a standard
   directory input.
3. **Drag and drop** files onto the dropzone.

For each file NOIR:

- Validates the extension and file size
- Checks whether the browser can decode the format
- Computes a content hash to detect duplicates
- Extracts metadata, duration, lyrics, and embedded artwork
- Stores the audio blob and artwork in IndexedDB

Files that fail validation or metadata extraction are reported individually in
the import summary without stopping the rest of the batch.

---

## Where Data Is Stored

NOIR keeps all user data in the browser:

| Storage | Contents |
| --- | --- |
| IndexedDB `noir-music-library` | Audio blobs, artwork, track metadata, playlists, settings, play history |
| `localStorage` | Player state, UI preferences, recent searches |

Important details:

- Audio and artwork are never uploaded.
- Object URLs for artwork are cached and revoked when replaced or cleared.
- The browser may evict IndexedDB data under storage pressure. NOIR requests
  persistent storage when the browser supports it and shows usage/quota in
  Settings.
- Clearing site data for the origin removes the library. Export a backup first.

---

## Audio Engine

Playback is owned by a single `AudioEngine` singleton (`lib/audio/engine.ts`):

```text
HTMLAudioElement
      │
      ▼
MediaElementAudioSourceNode
      │
      ▼
5 × peaking BiquadFilterNode (60 / 230 / 910 / 3600 / 14000 Hz)
      │
      ▼
AnalyserNode
      │
      ▼
AudioContext.destination
```

- One `HTMLAudioElement` and one Web Audio graph are created for the whole app.
- The engine survives route changes; navigation never restarts playback.
- Volume, mute, playback rate, and equalizer settings are applied before or as
  soon as the audio element and graph exist.
- Audio blobs are loaded through temporary object URLs that are revoked when a
  new track loads or the engine is disposed.
- The equalizer is a real signal-chain effect, not a visual-only control.

---

## Playlists

Playlists are stored in IndexedDB and managed through
`lib/playlists/playlist-store.ts` and `lib/playlists/service.ts`.

- **Manual playlists** support reordering, custom covers, descriptions,
  favorites, and last-played tracking.
- **Smart playlists** are computed from real library data:
  - Recently Added
  - Most Played
  - Favorite Songs
  - Recently Played
  - Never Played
- **Export formats**
  - JSON: portable metadata with track references
  - M3U / M3U8: standard playlist text with `#EXTINF` entries and NOIR track IDs
- **Import** matches tracks by ID, file name, or title/artist metadata.

---

## Search

Search runs locally against the loaded library and ranks results by field
relevance:

- Exact match > prefix > word prefix > substring
- Songs score across title, artist, album, and genre
- Artists, albums, and playlists are searched in parallel
- Results support keyboard navigation, recent searches, and empty states

---

## Integrations

External services use a provider/adapter architecture under `lib/integrations/`.
External content is always kept separate from the local library.

### Spotify

Implemented with the official **OAuth 2.0 Authorization Code flow with PKCE**.

**Setup**

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. Add a redirect URI:
   - Local: `http://localhost:3000/api/integrations/spotify/callback`
   - Production: `https://your-domain.com/api/integrations/spotify/callback`
3. Set `SPOTIFY_CLIENT_ID` in `.env.local`.
4. Restart the server and open **Integrations**.

**Available**

- Connect and disconnect Spotify
- View connection status and profile
- Load your Spotify playlists (read-only)
- Open playlists in Spotify
- Server-side token refresh with HTTP-only cookies

**Limitations**

- Spotify audio cannot be downloaded or stored locally.
- In-app playback is not enabled. It requires the Spotify Web Playback SDK, a
  Premium account, and an active Spotify session. NOIR does not fake playback.
- Scopes are limited to profile and library read access.

### Apple Music

Status: **Coming Soon**. Requires a MusicKit developer token and an Apple
Developer Program membership. No connect button is shown.

### YouTube Music

Status: **Unsupported**. There is no official public API for library access or
playback, and NOIR does not use unofficial extraction methods.

---

## Settings

Settings are persisted and applied immediately:

- **Appearance**: dark/light theme, reduced motion
- **Playback**: resume session, seek step, playback speed
- **Audio**: 5-band equalizer with presets
- **Visualization**: style and sensitivity
- **Library**: stats, import, export, restore, clear
- **Storage**: usage, quota, persistent storage request
- **Keyboard shortcuts**: reference list
- **Connected accounts**: link to Integrations
- **Application information**

---

## Backup and Restore

**Export Library** downloads a JSON file containing:

- Track metadata
- Playlists
- Settings

Audio blobs and artwork are **not** embedded in the backup. On restore, NOIR
validates the file with Zod and merges metadata back into the library. If a
track ID already exists, its stored audio blob and artwork are preserved.

Playlists can also be exported and imported individually as JSON or M3U/M3U8.

---

## Architecture

```text
app/
  (routes)                 Home, Library, Songs, Albums, Artists, Playlists,
                           Favorites, Recent, Most Played, Now Playing,
                           Search, Queue, Integrations, Settings
  api/integrations/        Spotify OAuth and API route handlers
components/
  layout/                  App shell, sidebar, player bar, mobile nav, dropzone
  pages/                   Page-level views
  player/                  Visualizer and queue list
  library/                 Import and edit dialogs
  playlists/               Playlist modals
  ui/                      Design-system primitives
  providers/               Hydration and engine initialization
hooks/                     Reusable client hooks
lib/
  audio/                   Central AudioEngine and Web Audio graph
  player/                  Queue logic, persistence, Zustand player store
  library/                 Repository, metadata, import, duplicates, backup, selectors
  playlists/               Smart playlists and M3U/M3U8/JSON services
  search/                  Scored instant search
  settings/                Persisted preferences store
  integrations/            Provider registry and Spotify PKCE/server adapter
  validation/              Zod schemas
  config/                  Constants and navigation
  types.ts                 Domain models
tests/                     Vitest suites
```

### Design Principles

- **Separation of concerns** — UI components never touch IndexedDB directly.
- **Repository pattern** — `lib/library/repository.ts` isolates persistence.
- **Provider pattern** — external services are adapters, not core logic.
- **Pure business logic** — queue and playlist rules are framework-independent
  and unit-tested.
- **Single audio owner** — one engine manages all audio resources and listeners.
- **Explicit failure** — unsupported formats, storage errors, and failed imports
  surface clear English messages.

---

## Testing and Quality

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The test suite covers:

- Queue ordering, shuffle, repeat, insert, and removal
- Player state persistence and invalid-data recovery
- Duplicate hashing
- Playlist M3U/M3U8/JSON parsing and serialization
- Smart playlist generation
- Search ranking
- Library backup validation
- Repository CRUD, history, artwork, and playlist operations
- File import, duplicate detection, and batch error handling
- Spotify PKCE helpers

---

## Browser Support

| Capability | Notes |
| --- | --- |
| IndexedDB | Required. Available in all modern browsers. |
| Web Audio API | Required for equalizer and visualizer. |
| Audio codecs | Depends on the browser. Chromium has the broadest support. |
| File System Access API | Chromium only; other browsers use the directory input fallback. |
| Persistent storage | Requested when supported; eviction remains browser-controlled. |
| Autoplay | Playback must start from a user gesture. |

---

## Troubleshooting

**A file fails to import**

- Confirm the extension is one of MP3, WAV, FLAC, M4A, AAC, OGG, or OPUS.
- Try a Chromium-based browser if the file is FLAC, OGG, or OPUS.
- Check that the file is not empty or corrupted.

**No sound after pressing play**

- Click play again to resume the `AudioContext` after the browser suspends it.
- Check the volume and mute state in the player bar.
- Verify the track is not paused by the browser's autoplay policy.

**The library disappeared**

- Browser site data was likely cleared. Restore from a previous metadata export.
- Audio files cannot be recovered from a metadata-only backup.

**Spotify says "Not Configured"**

- Set `SPOTIFY_CLIENT_ID` in `.env.local` and restart the server.
- Confirm the redirect URI in the Spotify Dashboard matches exactly.

---

<div align="center">

**NOIR** — Your music. Your library. Your browser.

</div>
