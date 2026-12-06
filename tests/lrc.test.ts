import { describe, expect, it } from 'vitest';

import {
  findCurrentLyricIndex,
  isInstrumentalLyrics,
  parseLrc,
  stripLrcTimestamps,
} from '../src/lrc';

describe('lrc', () => {
  it('parses multiple timestamps on one line', () => {
    expect(
      parseLrc('[00:01.00][00:03.50]Same line\n[00:05.25]Next line'),
    ).toEqual([
      { timeSec: 1, text: 'Same line' },
      { timeSec: 3.5, text: 'Same line' },
      { timeSec: 5.25, text: 'Next line' },
    ]);
  });

  it('applies the LRC offset', () => {
    expect(parseLrc('[offset:-500]\n[00:02.00]Late')).toEqual([
      { timeSec: 2.5, text: 'Late' },
    ]);
  });

  it('strips timestamps for plain display', () => {
    expect(stripLrcTimestamps('[00:01.00]One\n[00:02.00]Two')).toBe(
      'One\nTwo',
    );
  });

  it('finds the active line with a lead-in', () => {
    const lines = parseLrc('[00:01.00]One\n[00:05.00]Two\n[00:09.00]Three');
    expect(findCurrentLyricIndex(lines, 4.8, 250)).toBe(1);
    expect(findCurrentLyricIndex(lines, 0.5)).toBe(-1);
  });

  it('recognizes instrumental markers', () => {
    expect(isInstrumentalLyrics('♪ Instrumental ♪')).toBe(true);
    expect(isInstrumentalLyrics('[Instrumental]')).toBe(true);
    expect(isInstrumentalLyrics('A real line')).toBe(false);
  });
});
