# changelog

all notable changes to `@sonarium/lyrics`. format follows keep a changelog.

## [Unreleased]

### Added

- LibreTranslate-backed lyric translation engine (`createLyricsTranslationEngine`):
  maps Sonarium locales/codes to LibreTranslate codes, translates plain and
  line-synced lyrics while preserving timestamps, batches unique lines with a
  per-line fallback for flattened responses, caches translations with a bounded
  in-memory cache, and returns sanitized errors that never include lyrics, API
  keys or request URLs.
- translation tests covering locale mapping, synced/plain text, blank-line
  preservation, deduplication/batching, cache/clear, abort signals and error
  sanitization.

### Changed

- `LyricsHttpRequestInit` now supports optional `method`, `body` and `signal`
  fields for POST-based translation requests.

## [0.1.0] - 2026-12-06

### Added

- Initial lyrics contract: lookup normalization, LRC parsing, provider order,
  match scoring and the offline `.lyrics.json` payload.
