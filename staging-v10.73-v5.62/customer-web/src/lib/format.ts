/**
 * Money and number formatting.
 * City Center always renders Western numerals (0-9), never Arabic-Indic (٠-٩),
 * in both languages. Prices are whole IQD — no decimals.
 */
export function money(value: number | undefined | null): string {
  return Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, k) => String(vars[k] ?? ''));
}
