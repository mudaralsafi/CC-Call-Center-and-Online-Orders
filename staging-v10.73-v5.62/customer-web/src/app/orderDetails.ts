export interface ConfirmedOrderLine {
  title: string;
  modifiers: { name: string; quantity: number }[];
  note: string;
}

interface CatalogLabels {
  name: string;
  modifierName: (id: string) => string;
}

const text = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

/** Read the saved selection, with catalog names only for older records that contain IDs alone. */
export function snapshotOrderLines(
  items: unknown[],
  labelsFor: (sku: string) => CatalogLabels | undefined,
): ConfirmedOrderLine[] {
  return items.flatMap(raw => {
    const item = record(raw);
    const sku = text(item.sku) || text(item.itemSku);
    const name = text(item.name) || text(item.name_snapshot) || (sku && labelsFor(sku)?.name) || sku;
    if (!name) return [];

    const quantity = Number(item.qty ?? item.quantity);
    const modifiers = new Map<string, ConfirmedOrderLine['modifiers'][number]>();
    const options = item.modifiers ?? item.modifiers_snapshot;
    if (Array.isArray(options)) {
      for (const rawOption of options) {
        const option = record(rawOption);
        const id = text(option.optionId) || text(option.option_id);
        const label = text(rawOption) || text(option.name) || text(option.name_snapshot) ||
          (id && labelsFor(sku)?.modifierName(id));
        const count = Number(option.quantity ?? option.qty ?? 1);
        if (!label || !Number.isSafeInteger(count) || count < 1) continue;
        const key = id ? 'id:' + id : 'name:' + label;
        const existing = modifiers.get(key);
        if (existing) existing.quantity += count;
        else modifiers.set(key, { name: label, quantity: count });
      }
    }
    return [{
      title: Number.isSafeInteger(quantity) && quantity > 1 ? `${quantity}× ${name}` : name,
      modifiers: [...modifiers.values()],
      note: text(item.note ?? item.itemNote ?? item.item_note),
    }];
  });
}
