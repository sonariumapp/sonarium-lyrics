import type { LyricsSource } from './types';

export const LYRICS_USER_AGENT = 'Sonarium/1.0';

/** lyrics.ovh sometimes prefixes responses with "Paroles de la chanson ...". */
export const cleanOvhLyrics = (value: unknown): string => {
  const text = String(value ?? '').replace(/\r\n?/g, '\n');
  return text
    .replace(/^\uFEFF/, '')
    .replace(/^\s*Paroles de la chanson[^\n]*(?:\n|$)/i, '')
    .replace(/^\n+/, '')
    .trim();
};

export type LyricsProviderDefinition = {
  id: LyricsSource;
  name: string;
  /** `plugin` runs inside the installed lyrics plugin host. */
  transport: 'plugin' | 'http';
  endpoint?: string;
  /** Fixed headers for the provider's requests. No cookies or tokens. */
  headers?: Record<string, string>;
  synced: boolean;
  notes: string;
};

/**
 * The order is intentional: installed Nuclear/Sonarium lyrics plugins first,
 * then LRCLIB (synced, no auth), then community fallbacks.
 */
export const LYRICS_PROVIDER_ORDER: LyricsSource[] = [
  'nuclear',
  'lrclib',
  'netease',
  'kugou',
  'ovh',
];

export const LYRICS_PROVIDERS: LyricsProviderDefinition[] = [
  {
    id: 'nuclear',
    name: 'Installed lyrics plugin',
    transport: 'plugin',
    synced: true,
    notes:
      'Uses the host lyricsHost API. The best attributed result is normalized before it reaches the engine.',
  },
  {
    id: 'lrclib',
    name: 'LRCLIB',
    transport: 'http',
    endpoint: 'https://lrclib.net/api',
    headers: { 'User-Agent': LYRICS_USER_AGENT },
    synced: true,
    notes:
      'Primary no-auth source. Uses /search with track_name, artist_name and duration. Respect cooldown/backoff.',
  },
  {
    id: 'netease',
    name: 'NetEase Cloud Music',
    transport: 'http',
    endpoint: 'https://music.163.com/api',
    headers: {
      'User-Agent': LYRICS_USER_AGENT,
      Referer: 'https://music.163.com/',
    },
    synced: true,
    notes:
      'GET /search/get?s=artist+title&type=1&limit=8, matching name, artists[].name and duration (ms), then GET /song/lyric?id=...&lv=1&kv=1&tv=-1. pureMusic means instrumental, nolyric means no result. No account required.',
  },
  {
    id: 'kugou',
    name: 'Kugou',
    transport: 'http',
    endpoint: 'https://krcs.kugou.com',
    synced: true,
    notes:
      'Search by keyword, then download the KRC/LRC candidate. Decode base64 payloads safely.',
  },
  {
    id: 'ovh',
    name: 'OVH lyrics',
    transport: 'http',
    endpoint: 'https://api.lyrics.ovh',
    headers: { 'User-Agent': LYRICS_USER_AGENT },
    synced: false,
    notes:
      'Plain fallback. GET /v1/{artist}/{title} with parenthetical title suffixes removed, and strip the "Paroles de la chanson ..." prefix. No auth, but aggressively rate-limited.',
  },
];

export const getLyricsProvider = (
  id: LyricsSource,
): LyricsProviderDefinition | undefined =>
  LYRICS_PROVIDERS.find((provider) => provider.id === id);
