import type { CSSProperties } from 'react';

/**
 * sx() — compiles one CSS declaration string into a React style object.
 *
 * The approved design was authored as inline CSS text. Keeping that exact text and
 * compiling it here is deliberate: it guarantees the ported markup carries the approved
 * values character for character, with no chance of a hand-transcription drift.
 * Results are cached and frozen, so repeated renders reuse one object.
 */
const cache = new Map<string, CSSProperties>();

export function sx(css: string): CSSProperties {
  const hit = cache.get(css);
  if (hit) return hit;
  const out: Record<string, string> = {};
  for (const decl of css.split(';')) {
    const i = decl.indexOf(':');
    if (i < 0) continue;
    const prop = decl.slice(0, i).trim();
    const value = decl.slice(i + 1).trim();
    if (!prop || !value) continue;
    out[prop.startsWith('--') ? prop : prop.replace(/-([a-z])/g, (_m, c) => c.toUpperCase())] = value;
  }
  const frozen = Object.freeze(out) as CSSProperties;
  cache.set(css, frozen);
  return frozen;
}
