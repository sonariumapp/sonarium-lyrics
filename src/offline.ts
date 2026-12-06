import type { LyricsLine, LyricsResult } from './types';

export const OFFLINE_LYRICS_VERSION = 1;

/**
 * The exact JSON payload Sonarium writes next to a downloaded audio file as
 * `<download-key>.lyrics.json`.
 */
export type OfflineLyrics = {
  version: typeof OFFLINE_LYRICS_VERSION;
  source: string;
  synced: boolean;
  instrumental: boolean;
  lines: LyricsLine[];
  plainText: string;
  raw: string;
  fetchedAtIso: string;
};

export const toOfflineLyrics = (
  result: LyricsResult,
  fetchedAt = new Date(),
): OfflineLyrics => ({
  version: OFFLINE_LYRICS_VERSION,
  source: result.source,
  synced: result.synced,
  instrumental: result.instrumental,
  lines: result.lines,
  plainText: result.plainText,
  raw: result.raw,
  fetchedAtIso: fetchedAt.toISOString(),
});

export const isOfflineLyrics = (value: unknown): value is OfflineLyrics => {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const data = value as Partial<OfflineLyrics>;
  return (
    data.version === OFFLINE_LYRICS_VERSION &&
    typeof data.source === 'string' &&
    typeof data.synced === 'boolean' &&
    typeof data.instrumental === 'boolean' &&
    Array.isArray(data.lines) &&
    data.lines.every(
      (line) =>
        Boolean(line) &&
        typeof line.timeSec === 'number' &&
        typeof line.text === 'string',
    ) &&
    typeof data.plainText === 'string' &&
    typeof data.raw === 'string' &&
    typeof data.fetchedAtIso === 'string'
  );
};

export const parseOfflineLyrics = (
  json: string | null | undefined,
): OfflineLyrics | null => {
  if (!json) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(json);
    return isOfflineLyrics(value) ? value : null;
  } catch {
    return null;
  }
};

export const offlineLyricsToResult = (
  data: OfflineLyrics,
): LyricsResult => ({
  source: data.source,
  synced: data.synced,
  instrumental: data.instrumental,
  lines: data.lines,
  plainText: data.plainText,
  raw: data.raw,
});
