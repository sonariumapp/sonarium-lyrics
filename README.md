# sonarium-lyrics

the lyrics rules for sonarium: how a track is normalized, which providers we
try, how lrc is parsed, and the exact payload we keep with an offline download.

this repo is the contract. the android app still carries the runtime copy at
`sonarium-app/packages/player/src/services/mobileLyrics`; the two must not
drift. when a rule changes here, change the app and its tests in the same pass.

## what lives here

- `src/metadata.ts` — title/artist cleanup and the match scorer
- `src/lrc.ts` — lrc parsing, timestamp stripping, active-line lookup
- `src/offline.ts` — the `.lyrics.json` payload and its version guard
- `src/providers.ts` — provider order, endpoints and transport
- `src/types.ts` — shared track/result/provider types

## lookup order

1. installed lyrics plugin (`lyricsHost`)
2. lrclib
3. netease
4. kugou
5. genius
6. ovh

rules:

- built-in providers need no account and no api key.
- prefer synced lyrics whose duration is within 15s of the track. plain lyrics
  are still better than nothing.
- the title must match. the artist must share a meaningful token, unless the
  duration is within 2s.
- never guess a different recording. a miss is better than wrong lyrics.
- keep the in-memory cache bounded and honour provider cooldowns.

## offline lyrics

when a track is downloaded, fetch lyrics with an 8 second budget and write them
next to the audio file:

```
$APPDATA/downloads/<download-key>.lyrics.json
```

playback reads this file before any network request. a missing or invalid file
is not an error; the app falls back to the normal provider lookup. removing a
download removes both the audio and the lyrics.

payload:

```json
{
  "version": 1,
  "source": "LRCLIB",
  "synced": true,
  "instrumental": false,
  "lines": [{ "timeSec": 5, "text": "stored line" }],
  "plainText": "stored line",
  "raw": "[00:05.00] stored line",
  "fetchedAtIso": "2026-12-06T00:00:00.000Z"
}
```

the shape lives in `src/offline.ts`. bump `OFFLINE_LYRICS_VERSION` when it
changes and keep a reader for the previous version; downloaded files outlive
the app version that wrote them.

## integration

the engine takes its side effects as dependencies:

```ts
import type { LyricsEngineDependencies } from '@sonarium/lyrics';

const deps: LyricsEngineDependencies = {
  http: {
    // prefer the rust http bridge on android; no cors, no browser fetch
    fetch: (url) => invoke('http_fetch', { request: { url, method: 'GET' } }),
  },
  nuclearLyrics: async (track, signal) => {
    // adapt the installed lyrics plugin host into one normalized result
    const results = await lyricsHost.getLyricsForTrack(track);
    return pickBestAttributed(results, signal);
  },
  logger: {
    warn: (message) => Logger.lyrics.warn(message),
  },
};
```

the pure helpers are safe to use on their own:

```ts
import { buildLyricsTarget, parseLrc, pickBestMatch } from '@sonarium/lyrics';

const target = buildLyricsTarget(track);
const lines = parseLrc(rawLrc);
```

## testing

```sh
npm ci
npm test
npm run type-check
```

every matching or provider change needs a test. every payload change needs a
version bump and a reader test.

## rules for changes

- no accounts, tokens, cookies or scraped web-player sessions.
- don't log lyrics, search URLs or credentials.
- keep provider requests to the cleaned title, artist and duration.
- plain text is a fallback, not a reason to skip a synced result that fits.

## license

AGPL-3.0-only.
