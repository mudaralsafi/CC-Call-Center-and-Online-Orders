import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { loadTS } from './support/load-ts.mjs';

const handoff = new URL('../../../design-handoff/customer-web/', import.meta.url);
const runtimeFonts = new URL('../public/menu-style/fonts/', import.meta.url);
const referenceFonts = new URL('design/src/fonts/', handoff);

test('the runtime uses the original handoff tokens and local font files', () => {
  assert.deepEqual(
    readFileSync(new URL('../src/styles/handoff-tokens.css', import.meta.url)),
    readFileSync(new URL('tokens/tokens.css', handoff)),
  );
  const files = readdirSync(referenceFonts).filter((name) => name.endsWith('.woff2'));
  assert.equal(files.length, 12);
  for (const name of files) {
    assert.deepEqual(readFileSync(new URL(name, runtimeFonts)), readFileSync(new URL(name, referenceFonts)), name);
  }
});

test('IQD and Iraqi mobile phone displays use Western digits', () => {
  const { money, formatIraqiPhone, westernDigits } = loadTS('src/lib/format.ts');
  assert.equal(money(14750), '14,750');
  for (const input of ['07701234567', '+964 770 123 4567', '009647701234567', '٠٧٧٠١٢٣٤٥٦٧', '۰۷۷۰۱۲۳۴۵۶۷']) {
    assert.equal(formatIraqiPhone(input), '+964 770 123 4567');
  }
  assert.equal(formatIraqiPhone('+44 20 1234 5678'), '+44 20 1234 5678');
  assert.equal(westernDigits('٣٠ دقيقة'), '30 دقيقة');
});
