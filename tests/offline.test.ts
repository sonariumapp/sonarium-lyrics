import { describe, expect, it } from 'vitest';

import {
  OFFLINE_LYRICS_VERSION,
  offlineLyricsToResult,
  parseOfflineLyrics,
  toOfflineLyrics,
} from '../src/offline';
import type { LyricsResult } from '../src/types';

const result: LyricsResult = {
  source: 'LRCLIB',
  synced: true,
  instrumental: false,
  lines: [{ timeSec: 5, text: 'Stored line' }],
  plainText: 'Stored line',
  raw: '[00:05.00] Stored line',
};

describe('offline lyrics format', () => {
  it('round-trips the download payload', () => {
    const payload = toOfflineLyrics(result, new Date('2026-12-06T00:00:00Z'));
    expect(payload.version).toBe(OFFLINE_LYRICS_VERSION);
    expect(payload.fetchedAtIso).toBe('2026-12-06T00:00:00.000Z');

    const parsed = parseOfflineLyrics(JSON.stringify(payload));
    expect(parsed).toEqual(payload);
    expect(offlineLyricsToResult(parsed!)).toEqual(result);
  });

  it('rejects unknown versions and malformed lines', () => {
    expect(
      parseOfflineLyrics(JSON.stringify({ ...toOfflineLyrics(result), version: 2 })),
    ).toBeNull();
    expect(
      parseOfflineLyrics(
        JSON.stringify({
          ...toOfflineLyrics(result),
          lines: [{ timeSec: 'nope', text: 'bad' }],
        }),
      ),
    ).toBeNull();
  });

  it('returns null for empty or invalid JSON', () => {
    expect(parseOfflineLyrics(null)).toBeNull();
    expect(parseOfflineLyrics('')).toBeNull();
    expect(parseOfflineLyrics('{')).toBeNull();
  });
});
