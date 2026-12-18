export type LyricsTrack = {
  title: string;
  artists?: Array<{ name: string }>;
  album?: {
    title?: string;
    artists?: Array<{ name: string }>;
  };
  durationMs?: number;
};

export type LyricsLine = {
  timeSec: number;
  text: string;
};

export type LyricsSource = 'nuclear' | 'lrclib' | 'netease' | 'kugou' | 'ovh';

export type LyricsResult = {
  source: string;
  synced: boolean;
  instrumental: boolean;
  lines: LyricsLine[];
  plainText: string;
  raw: string;
};

export type LyricsTarget = {
  artist: string;
  title: string;
  fullTitle: string;
  artistHint: string;
  durationSec: number;
};

export type LyricsProviderResult = {
  source: string;
  synced: string;
  plain: string;
  instrumental?: boolean;
};

export type LyricsFetchOptions = {
  track: LyricsTrack;
  preferSynced?: boolean;
  mainProvider?: LyricsSource | 'nuclear';
  fallbackProvider?: LyricsSource | 'none';
  signal?: AbortSignal;
  /** Skip the in-memory cache. */
  force?: boolean;
};

export type LyricsHttpResponse = {
  status: number;
  body: string;
};

export type LyricsHttpRequestInit = {
  headers?: Record<string, string>;
};

export type LyricsHttp = {
  fetch: (
    url: string,
    init?: LyricsHttpRequestInit,
  ) => Promise<LyricsHttpResponse>;
};

export type LyricsLogger = {
  debug?: (message: string) => void;
  warn?: (message: string) => void;
};

/**
 * Adapter for the host's installed lyrics plugins. The app provides this by
 * calling nuclearplugin-sdk `lyricsHost.getLyricsForTrack` and mapping the
 * best attributed result into the normalized provider result.
 */
export type NuclearLyricsLookup = (
  track: LyricsTrack,
  signal?: AbortSignal,
) => Promise<LyricsProviderResult | null>;

export type LyricsEngineDependencies = {
  http: LyricsHttp;
  nuclearLyrics?: NuclearLyricsLookup;
  logger?: LyricsLogger;
};
