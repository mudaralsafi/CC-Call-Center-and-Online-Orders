/**
 * Money and number formatting.
 * City Center always renders Western numerals (0-9), never Arabic-Indic (٠-٩),
 * in both languages. Prices are whole IQD — no decimals.
 */
export function money(value: number | undefined | null): string {
  return Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function westernDigits(value: string): string {
  return value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
}

export const PHONE_CODE_LENGTH = 6;

export function normalizeIraqiMobile(value: string): string {
  const local = /^(?:(?:\+|00)?964|0)?(7[0-9]{9})$/.exec(westernDigits(value).replace(/[\s()-]/g, ''))?.[1];
  return local ? '+964' + local : '';
}

/** Format an Iraqi mobile for display. Keep the original value for checkout and storage. */
export function formatIraqiPhone(value: string): string {
  const local = normalizeIraqiMobile(value).slice(4);
  return local ? `+964 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}` : westernDigits(value);
}

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, k) => String(vars[k] ?? ''));
}
