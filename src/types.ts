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
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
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

export type LyricsTranslationProvider = 'libretranslate';

export type LyricsTranslationOptions = {
  /** Base URL or full `/translate` URL of the LibreTranslate instance. */
  endpoint: string;
  /** Sonarium locale (e.g. `he_IL`) or LibreTranslate language code. */
  targetLanguage: string;
  /** Source locale/code, or `auto` (default) to let LibreTranslate detect it. */
  sourceLanguage?: string;
  apiKey?: string;
  signal?: AbortSignal;
  /** Max lines per `/translate` request. Defaults to 20. */
  batchSize?: number;
};

export type LyricsTranslationInput = Pick<
  LyricsResult,
  'lines' | 'plainText' | 'instrumental'
>;

export type LyricsTranslationResult = {
  provider: LyricsTranslationProvider;
  sourceLanguage: string;
  targetLanguage: string;
  lines: LyricsLine[];
  plainText: string;
  /** False when the input was instrumental/empty, or already in the target language. */
  translated: boolean;
};

export type LyricsTranslationDependencies = {
  http: LyricsHttp;
  logger?: LyricsLogger;
};
