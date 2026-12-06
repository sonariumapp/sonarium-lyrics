import type { LyricsSource } from './types';

export type LyricsProviderDefinition = {
  id: LyricsSource;
  name: string;
  /** `plugin` runs inside the installed lyrics plugin host. */
  transport: 'plugin' | 'http';
  endpoint?: string;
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
  'genius',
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
    synced: true,
    notes:
      'Primary no-auth source. Uses /search with track_name, artist_name and duration. Respect cooldown/backoff.',
  },
  {
    id: 'netease',
    name: 'NetEase Cloud Music',
    transport: 'http',
    endpoint: 'https://music.163.com/api',
    synced: true,
    notes:
      'Search then /song/lyric. Deduplicate by title, artist and duration. No account required.',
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
    id: 'genius',
    name: 'Genius',
    transport: 'http',
    endpoint: 'https://genius.com/api',
    synced: false,
    notes:
      'Plain lyrics only. Search by cleaned title and artist, then fetch the song page.',
  },
  {
    id: 'ovh',
    name: 'OVH lyrics',
    transport: 'http',
    endpoint: 'https://api.lyrics.ovh',
    synced: false,
    notes:
      'Plain fallback. GET /v1/{artist}/{title}. No auth, but aggressively rate-limited.',
  },
];

export const getLyricsProvider = (
  id: LyricsSource,
): LyricsProviderDefinition | undefined =>
  LYRICS_PROVIDERS.find((provider) => provider.id === id);
