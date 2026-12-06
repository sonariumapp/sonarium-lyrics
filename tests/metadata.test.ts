import { describe, expect, it } from 'vitest';

import {
  buildLyricsTarget,
  cleanArtistForLookup,
  cleanMetadataForLookup,
  pickBestMatch,
} from '../src/metadata';

describe('lyrics metadata', () => {
  it('cleans YouTube-style titles and artist suffixes', () => {
    expect(
      cleanMetadataForLookup(
        'Song Name (Official Lyric Video) [HD] | Topic',
      ),
    ).toBe('Song Name');
    expect(cleanArtistForLookup('Artist - Topic')).toBe('Artist');
    expect(cleanArtistForLookup('Artist VEVO')).toBe('Artist');
  });

  it('builds an artist/title target from a combined title', () => {
    const target = buildLyricsTarget({
      title: 'Artist - Song (Remastered 2011)',
      artists: [{ name: 'Artist' }],
      durationMs: 245_000,
    });

    expect(target.title).toBe('Song');
    expect(target.artist).toBe('Artist');
    expect(target.durationSec).toBe(245);
  });

  it('prefers a synced result with a close duration', () => {
    const result = pickBestMatch(
      [
        {
          title: 'Song',
          artist: 'Someone Else',
          durationSec: 200,
          hasSynced: true,
          value: 'wrong artist',
        },
        {
          title: 'Song',
          artist: 'Artist',
          durationSec: 245,
          hasSynced: true,
          value: 'right',
        },
      ],
      {
        title: 'Song',
        fullTitle: 'Song',
        artistHint: 'Artist',
        durationSec: 245,
      },
    );

    expect(result?.item.value).toBe('right');
    expect(result?.syncFits).toBe(true);
  });

  it('rejects another artist with the same title and a distant duration', () => {
    const result = pickBestMatch(
      [
        {
          title: 'Song',
          artist: 'Someone Else',
          durationSec: 200,
          hasSynced: true,
          value: 'wrong',
        },
      ],
      {
        title: 'Song',
        fullTitle: 'Song',
        artistHint: 'Artist',
        durationSec: 245,
      },
    );

    expect(result).toBeNull();
  });
});
