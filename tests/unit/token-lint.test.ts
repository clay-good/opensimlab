/**
 * design/design-system → A decorative hue fails review, and Off-scale values fail lint.
 *
 * The lint runs on every build, but nothing checked the lint. It read only #rgb and
 * #rrggbb, so the same colour with alpha digits passed, and only `ms`, so `0.9s` passed
 * where `900ms` failed.
 */
import { describe, expect, it } from 'vitest';
import { lintSource } from '../../scripts/token-lint';

const flagged = (source: string) => lintSource('example.css', source).map((violation) => violation.value);

describe('the token lint', () => {
  it.each(['#f00', '#f00c', '#ff0000', '#ff0000cc'])('rejects the saturated colour %s', (color) => {
    expect(flagged(`a { color: ${color}; }`)).toEqual([color]);
  });

  it.each(['#888', '#888c', '#808080', '#80808080', '#FF3B3B'])('accepts the neutral or token colour %s', (color) => {
    expect(flagged(`a { color: ${color}; }`)).toEqual([]);
  });

  it('does not read a character reference as a colour', () => {
    expect(flagged('<code>&#8249;name&#8250;</code>')).toEqual([]);
  });

  it.each(['900ms', '0.9s', '.9s', '2s'])('rejects a transition of %s', (duration) => {
    expect(flagged(`a { transition: opacity ${duration} linear; }`)).toEqual([duration]);
  });

  it.each(['280ms', '0.28s', '.2s', '0s'])('accepts a transition of %s', (duration) => {
    expect(flagged(`a { transition: opacity ${duration} linear; }`)).toEqual([]);
  });

  it('rejects off-scale spacing and corner radii', () => {
    expect(flagged('a { padding: 13px; }')).toEqual(['13px']);
    expect(flagged('a { border-radius: 7px; }')).toEqual(['7px']);
  });
});
