import { describe, expect, it } from 'vitest';

import {
  artistMatches,
  buildLyricsTarget,
  cleanArtistForLookup,
  cleanMetadataForLookup,
  cleanTitleForOvh,
  pickBestMatch,
  titleMatches,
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

  it('does not match an artist on a filler word alone', () => {
    expect(artistMatches('A Somebody', { artistHint: 'A Perfect Circle' })).toBe(
      false,
    );
    expect(
      artistMatches('Perfect Circle', { artistHint: 'A Perfect Circle' }),
    ).toBe(true);
  });

  it('keeps a synced match inside the 15s window and rejects beyond it', () => {
    const target = {
      title: 'Song',
      fullTitle: 'Song',
      artistHint: 'Artist',
      durationSec: 200,
    };
    const candidate = (durationSec: number) => [
      {
        title: 'Song',
        artist: 'Artist',
        durationSec,
        hasSynced: true,
        value: durationSec,
      },
    ];

    expect(pickBestMatch(candidate(215), target)?.syncFits).toBe(true);
    const beyond = pickBestMatch(candidate(216), target);
    expect(beyond?.syncFits).toBe(false);
    expect(beyond?.item.value).toBe(216);
  });

  it('matches titles with accents, punctuation and edition markers', () => {
    expect(
      titleMatches('Beyoncé (Live)', { title: 'Beyonce', fullTitle: 'Beyonce' }),
    ).toBe(true);
    expect(
      titleMatches('Completely Different', {
        title: 'Song',
        fullTitle: 'Song',
      }),
    ).toBe(false);
  });

  it('cleans parenthetical suffixes for ovh lookups', () => {
    expect(cleanTitleForOvh('Song (Live at Wembley)')).toBe('Song');
    expect(cleanTitleForOvh('Song (2019 Remaster) (Remix)')).toBe('Song');
    expect(cleanTitleForOvh('Song')).toBe('Song');
  });
});
