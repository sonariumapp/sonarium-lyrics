import { describe, expect, it } from 'vitest';

import {
  LYRICS_PROVIDER_ORDER,
  LYRICS_PROVIDERS,
  LYRICS_USER_AGENT,
  cleanOvhLyrics,
  getLyricsProvider,
} from '../src/providers';

describe('lyrics providers', () => {
  it('has no genius built-in lookup provider', () => {
    expect([...LYRICS_PROVIDER_ORDER] as string[]).not.toContain('genius');
    expect(
      LYRICS_PROVIDERS.some(
        (provider) => (provider.id as string) === 'genius',
      ),
    ).toBe(false);
    expect(getLyricsProvider('genius' as never)).toBeUndefined();
  });

  it('declares static headers for netease and ovh', () => {
    expect(getLyricsProvider('netease')?.headers).toEqual({
      'User-Agent': LYRICS_USER_AGENT,
      Referer: 'https://music.163.com/',
    });
    expect(getLyricsProvider('ovh')?.headers).toEqual({
      'User-Agent': LYRICS_USER_AGENT,
    });
    expect(getLyricsProvider('netease')?.notes).toContain('pureMusic');
    expect(getLyricsProvider('netease')?.notes).toContain('nolyric');
  });

  it('strips the ovh prefix and normalizes line endings', () => {
    expect(
      cleanOvhLyrics(
        'Paroles de la chanson Song par Artist\r\n\r\nFirst line\r\nSecond line',
      ),
    ).toBe('First line\nSecond line');
    expect(cleanOvhLyrics('\uFEFF  Paroles de la chanson X par Y\nLine')).toBe(
      'Line',
    );
    expect(cleanOvhLyrics('  First line\nSecond line  ')).toBe(
      'First line\nSecond line',
    );
    expect(cleanOvhLyrics(undefined)).toBe('');
  });
});
