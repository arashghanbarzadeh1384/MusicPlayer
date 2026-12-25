# NOIR

NOIR is a private, local-first music library and player. Import your own audio
files, keep them in the browser's IndexedDB, and listen through a persistent
audio engine with queue management, playlists, search, a Now Playing view, a real
Web Audio equalizer, and an audio visualizer. The entire interface is in
English and LTR.

## Tech Stack

- Next.js 16 (App Router) + React 19 + TypeScript (strict)
- Tailwind CSS 4
- Zustand for state management
- Dexie.js + IndexedDB for persistent local storage
- Web Audio API for playback, equalizer, and visualization
- Framer Motion, Lucide React
- React Hook Form + Zod for validation
- Vitest + Testing Library for tests

## Getting Started

Requirements: Node.js 20+ and a modern Chromium-based browser (Chrome or Edge)
for the best codec and File System Access support.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript in strict mode |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run tests in watch mode |

## Adding Music

Open **Import music** from the Home page, Library, or the global dropzone.

- Choose one or more files, drag and drop files, or choose a folder.
- Folder selection uses the File System Access API when available, with a
  `<input webkitdirectory>` fallback in other browsers.
- Supported extensions: MP3, WAV, FLAC, M4A, AAC, OGG, OPUS.
- Metadata and embedded artwork are read with `music-metadata-browser`.
- Duplicate files are detected by content hash (SHA-256, with an FNV fallback).
- Import shows per-file progress and a summary of imported, duplicate, and
  failed files.
- Tracks can be edited (title, artist, album, year, track/disc number, genre,
  lyrics), have their artwork replaced, or be removed from the library.

If the browser cannot decode a format (for example FLAC on some browsers), NOIR
shows a clear error instead of silently failing.

## Where Data Is Stored

Everything is local to the browser:

- **IndexedDB** database `noir-music-library` (via Dexie) stores audio blobs,
  artwork, track metadata, playlists, settings, and play history.
- **localStorage** stores player state (queue, volume, repeat, shuffle, resume
  position), settings preferences, and recent searches.
- Audio and artwork are exposed to the UI through temporary object URLs that are
  revoked when replaced.

Clearing site data for the origin removes the library. Use **Settings → Library
Management → Export** for a backup first.

## Backup and Restore

- **Export** downloads a JSON file containing track metadata, playlists, and
  settings. Audio blobs and artwork are **not** embedded in the backup.
- **Restore** validates the JSON with Zod and merges the metadata back into the
  library. Existing audio blobs are preserved when a track id already exists.
- Playlists can be exported/imported individually as JSON or M3U/M3U8.

## Spotify Integration

NOIR includes a provider/adapter architecture for external services. Spotify is
implemented with the official OAuth 2.0 Authorization Code flow with PKCE.

1. Create an app at https://developer.spotify.com/dashboard.
2. Add `http://localhost:3000/api/integrations/spotify/callback` (or your
   production URL) to the app's Redirect URIs.
3. Copy `.env.example` to `.env.local` and set `SPOTIFY_CLIENT_ID`.
4. Restart the server and open **Integrations**.

What works:

- Connect/disconnect Spotify, view connection status and profile.
- Load your Spotify playlists (read-only) and open them on Spotify.
- Tokens are stored in HTTP-only cookies and refreshed server-side. The client
  secret, if provided, never reaches the browser.

Limitations:

- Spotify audio cannot be downloaded or stored locally.
- In-app Spotify playback is not enabled. It requires the Spotify Web Playback
  SDK, a Premium account, and an active Spotify session; NOIR does not fake it.
- Spotify content is kept separate from your local library.

Apple Music is marked **Coming Soon** (requires a MusicKit developer token) and
YouTube Music is marked **Unsupported** (no official public API). No fake
connect buttons are shown for either.

## Browser Limitations

- **Codec support** depends on the browser. Chromium supports MP3, WAV, FLAC,
  M4A/AAC, OGG, and OPUS in most builds; Firefox and Safari vary, especially for
  FLAC/OPUS.
- **File System Access API** (`showDirectoryPicker`) is Chromium-only. Other
  browsers fall back to a directory file input.
- **Persistent storage**: NOIR requests persistent storage when supported, but
  the browser may evict data under storage pressure. Storage usage and quota are
  shown in Settings.
- **Web Audio**: the equalizer and visualizer require a user gesture to start
  the AudioContext, which happens on the first play.
- **Autoplay**: playback must be started by a user action.

## Architecture

```
app/                     Next.js App Router routes and API route handlers
components/
  layout/                App shell, sidebar, persistent player, mobile nav
  pages/                 Page-level views
  player/                Visualizer, queue list
  library/               Import and edit dialogs
  playlists/             Playlist modals
  ui/                    Design-system primitives
  providers/             App hydration provider
hooks/                   Custom hooks (artwork, media queries, etc.)
lib/
  audio/                 Central AudioEngine (single audio element + Web Audio)
  player/                Pure queue logic, persistence, Zustand player store
  library/               Repository, metadata, import, duplicates, backup, selectors
  playlists/             Smart playlists, M3U/M3U8/JSON import/export
  search/                Scored instant search
  settings/              Persisted preferences store
  integrations/          Provider registry + Spotify PKCE/server adapter
  validation/            Zod schemas
  config/                Constants and navigation
  types.ts               Domain models
tests/                   Vitest unit and integration tests
```

Key design decisions:

- **Repository pattern** isolates IndexedDB access from UI and stores.
- **Provider pattern** in `lib/integrations` keeps external services separate
  from the local library and the audio engine.
- **Single audio engine** owns one `HTMLAudioElement` and one Web Audio graph so
  playback survives route changes and object URLs are managed in one place.
- **Pure queue and playlist logic** is separated from React and covered by tests.

## Testing

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The test suite covers queue management, playback state persistence, duplicate
hashing, playlist parsing/serialization, smart playlists, search, selectors,
backup validation, repository CRUD/history, file import, and Spotify PKCE
helpers.
