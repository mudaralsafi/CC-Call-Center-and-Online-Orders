import type { ItemConfig, L10n } from '../config/schema';

type Size = 'small' | 'medium' | 'large';
const sizes: readonly { key: Size; label: L10n; arabic: RegExp; english: RegExp }[] = [
  { key: 'small', label: { ar: 'صغير', en: 'Small' }, arabic: /\s+صغير$/u, english: /\s+small$/iu },
  { key: 'medium', label: { ar: 'وسط', en: 'Medium' }, arabic: /\s+وسط$/u, english: /\s+medium$/iu },
  { key: 'large', label: { ar: 'كبير', en: 'Large' }, arabic: /\s+كبير$/u, english: /\s+large$/iu },
];

export interface CatalogProduct {
  item: ItemConfig;
  title: L10n;
  variants: { item: ItemConfig; label: L10n }[];
}

/** Group the handoff's named sizes for display while keeping every order on its original SKU. */
export function groupCatalogProducts(items: ItemConfig[]): CatalogProduct[] {
  const candidates = new Map<string, { item: ItemConfig; rank: number }[]>();
  const keyForItem = new Map<string, string>();
  for (const item of items) {
    const rank = sizes.findIndex(({ arabic }) => arabic.test(item.name.ar.trim()));
    if (rank < 0) continue;
    const key = JSON.stringify([item.category, item.name.ar.trim().replace(sizes[rank].arabic, '')]);
    const options = candidates.get(key) ?? [];
    options.push({ item, rank });
    candidates.set(key, options);
    keyForItem.set(item.key, key);
  }

  const emitted = new Set<string>();
  return items.flatMap((item): CatalogProduct[] => {
    const key = keyForItem.get(item.key);
    const options = key ? candidates.get(key) : undefined;
    if (!key || !options || options.length < 2 || new Set(options.map(({ rank }) => rank)).size !== options.length) {
      return [{ item, title: item.name, variants: [] }];
    }
    if (emitted.has(key)) return [];
    emitted.add(key);
    const ordered = options.slice().sort((a, b) => a.rank - b.rank);
    const preferred = ordered.find(({ rank }) => sizes[rank].key === 'medium') ?? ordered[Math.floor(ordered.length / 2)];
    const strip = sizes[preferred.rank];
    return [{
      item: preferred.item,
      title: { ar: preferred.item.name.ar.trim().replace(strip.arabic, ''), en: preferred.item.name.en.trim().replace(strip.english, '') },
      variants: ordered.map(({ item: variant, rank }) => ({ item: variant, label: sizes[rank].label })),
    }];
  });
}
