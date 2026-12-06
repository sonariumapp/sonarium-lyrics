# sonarium-lyrics

Everything Sonarium agrees on about lyrics: how a track is normalized for a
lookup, which providers run in which order, how LRC is parsed, and the exact
format used for lyrics saved next to an offline download.

The Android app consumes this format today; this repo is the source of truth
for the rules and the place where the runtime engine will live once it is
extracted from `sonarium-app/packages/player/src/services/mobileLyrics`.

## Rules

1. **Plugins first.** An installed lyrics plugin (`lyricsHost`) is always tried
   before the built-in HTTP providers.
2. **No auth, no accounts.** Built-in providers only need the cleaned track
   title, artist and duration.
3. **Synced wins when it fits.** Prefer line-synced lyrics whose duration is
   within 15 seconds of the track. A plain match is still better than nothing.
4. **Never show the wrong song.** Title must match; artist must share a
   meaningful token unless the duration is within 2 seconds.
5. **Cache is bounded.** The runtime keeps a small in-memory LRU and a
   cooldown/backoff for providers that rate-limit.
6. **Offline is a snapshot.** Downloading a track stores the lyrics that were
   available at download time. It never blocks or fails the audio download.

## Provider order

| Order | Provider | Transport | Synced | Notes |
| --- | --- | --- | --- | --- |
| 1 | Installed lyrics plugin | host | yes | normalized host result |
| 2 | LRCLIB | HTTP | yes | no auth, primary fallback |
| 3 | NetEase | HTTP | yes | search + lyric endpoint |
| 4 | Kugou | HTTP | yes | search + KRC/LRC candidate |
| 5 | Genius | HTTP | no | plain only |
| 6 | OVH | HTTP | no | plain fallback, rate-limited |

See `src/providers.ts` for endpoints and implementation notes.

## Offline lyrics

When a track is downloaded, the runtime fetches lyrics (8 second budget,
best-effort) and writes:

```
$APPDATA/downloads/<download-key>.lyrics.json
```

The payload is `OfflineLyrics` (`src/offline.ts`):

```json
{
  "version": 1,
  "source": "LRCLIB",
  "synced": true,
  "instrumental": false,
  "lines": [{ "timeSec": 5, "text": "Stored line" }],
  "plainText": "Stored line",
  "raw": "[00:05.00] Stored line",
  "fetchedAtIso": "2026-12-06T00:00:00.000Z"
}
```

Playback checks this file before hitting the network. Removing a download
removes both the audio file and the lyrics file. A missing lyrics file is not
an error; the player falls back to the normal provider lookup.

## Integration contract

The engine needs three injected dependencies:

```ts
type LyricsEngineDependencies = {
  http: { fetch(url: string): Promise<{ status: number; body: string }> };
  nuclearLyrics?: (track, signal) => Promise<LyricsProviderResult | null>;
  logger?: { debug?: (msg: string) => void; warn?: (msg: string) => void };
};
```

The Android host provides `http` through the Rust HTTP bridge (no CORS) and
`nuclearLyrics` through the installed plugin host.

## Testing

```sh
npm install
npm test
npm run type-check
```

The tests cover LRC edge cases, title/artist matching, and the offline payload
versioning rules.

## License

AGPL-3.0-only.
