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
- `src/translate.ts` — LibreTranslate-backed lyric translations
- `src/types.ts` — shared track/result/provider/translation types

## lookup order

1. installed lyrics plugin (`lyricsHost`)
2. lrclib
3. netease
4. kugou
5. ovh

rules:

- built-in providers need no account and no api key.
- prefer synced lyrics whose duration is within 15s of the track. plain lyrics
  are still better than nothing.
- the title must match. the artist must share a meaningful token, unless the
  duration is within 2s.
- never guess a different recording. a miss is better than wrong lyrics.
- keep the in-memory cache bounded and honour provider cooldowns.
- provider fixes must not log lyrics, search URLs or credentials.

provider rules:

- netease sends `User-Agent` and `Referer: https://music.163.com/` on both
  requests. search uses `/api/search/get?s=<artist> <title>&type=1&limit=8`
  with `name`, `artists[].name` and `duration` (ms), then
  `/api/song/lyric?id=...&lv=1&kv=1&tv=-1`. `pureMusic` means instrumental;
  `nolyric` means no result.
- ovh sends `User-Agent`, drops parenthetical suffixes from the title and
  strips the `Paroles de la chanson ...` prefix some responses carry.
- genius is not a built-in lookup provider. the official api needs a user
  token and genius blocks lyric page fetches, so no automatic genius request
  runs during playback. if genius is ever added, it is an explicit user action
  that opens `https://genius.com/search?q=<artist> <title>` in the browser.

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

the engine takes its side effects as dependencies, so it stays testable and
never reaches for a browser global:

```ts
import type { LyricsEngineDependencies } from '@sonarium/lyrics';
```

- `http.fetch(url, init)` — the app passes the rust http bridge on android.
  `init.headers` carries the static provider headers. no cors, no browser
  fetch, no cookies or tokens.
- `nuclearLyrics(track, signal)` — the app adapts the installed lyrics plugin
  host (`lyricsHost.getLyricsForTrack`) and returns one normalized
  `LyricsProviderResult` (`source`, `synced`, `plain`, optional
  `instrumental`). the adapter lives in `mobileLyrics/providers.ts`.
- `logger` — optional; never pass lyrics or tokens to it.

the pure helpers are safe to use on their own:

```ts
import { buildLyricsTarget, parseLrc, pickBestMatch } from '@sonarium/lyrics';

const target = buildLyricsTarget(track);
const lines = parseLrc(rawLrc);
```

## lyric translation (LibreTranslate)

`createLyricsTranslationEngine` translates synced lines or plain lyrics with a
LibreTranslate `/translate` endpoint. It keeps each synced line's `timeSec`,
preserves blank lines in plain text, skips empty/symbol-only lines, dedupes
repeated lines, batches requests, and keeps a bounded in-memory cache.

Sonarium locales map to LibreTranslate codes through
`SONARIUM_TRANSLATION_LANGUAGES` / `toLibreTranslateLanguage`:

| Sonarium | LibreTranslate |
| --- | --- |
| `en_US` | `en` |
| `de_DE` | `de` |
| `es_ES` | `es` |
| `fr_FR` | `fr` |
| `he_IL` | `he` |
| `it_IT` | `it` |
| `ja_JP` | `ja` |
| `pl_PL` | `pl` |
| `pt_BR` | `pt` |
| `ru_RU` | `ru` |
| `zh_CN` | `zh` |

```ts
import { createLyricsTranslationEngine } from '@sonarium/lyrics';

const translator = createLyricsTranslationEngine({ http });

const translated = await translator.translateLyrics(lyricsResult, {
  endpoint: 'https://libretranslate.example.com',
  targetLanguage: 'he_IL',
  // sourceLanguage: 'en',    // optional; defaults to auto-detect
  // apiKey: '...',           // optional; only for instances that require it
  // signal, batchSize: 20,
});
```

translation rules:

- LibreTranslate is contacted with `POST <endpoint>/translate`,
  `Content-Type: application/json`, a `User-Agent`, and
  `{ q, source, target, format: 'text', api_key? }`. `q` is a single string for
  one line and an array for a batch. No cookies, browser globals, or custom
  headers are required.
- The app passes its rust/browser HTTP adapter as `http.fetch(url, init)`;
  `init` includes `method: 'POST'`, `headers`, `body`, and optional `signal`.
- `sourceLanguage` defaults to `auto`; pass a Sonarium locale/code when known.
  If the source and target normalize to the same code, no request is made.
- Instrumental/empty lyrics are returned unchanged with `translated: false`.
- Any response is treated as untrusted: HTTP errors, invalid JSON, missing
  `translatedText`, and mismatched batches throw `LyricsTranslationError`
  without lyrics, API keys, or request URLs in the message. A flattened batch
  response falls back to per-line requests so lines stay aligned.
- LibreTranslate is a third-party service (use a self-hosted instance or the
  instance you trust); lyrics text is sent to the configured endpoint. Never
  log lyrics, API keys, or translation request bodies.
- text-only lyrics become plain text; synced results return translated `lines`
  with the same timings and a matching `plainText`.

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
