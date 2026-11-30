import type { CustomerHistoryCursor } from '../api/cityCenterGateway';

export const ORDER_HISTORY_PAGE_SIZE = 50;

type HistoryEntry = {
  no: string;
  stateUpdatedAt?: string | null;
  historyPosition?: CustomerHistoryCursor;
};

function comparePositions(a?: CustomerHistoryCursor, b?: CustomerHistoryCursor) {
  if (!a || !b) return 0;
  const difference = Date.parse(b.at) - Date.parse(a.at);
  if (difference) return difference;
  if (a.at !== b.at) return a.at < b.at ? 1 : -1;
  if (a.source !== b.source) return b.source - a.source;
  return a.id === b.id ? 0 : a.id < b.id ? 1 : -1;
}

export function mergeOrderHistory<T extends HistoryEntry>(existing: T[], incoming: T[], updates: T[], older: boolean): T[] {
  const order = older ? [...existing, ...incoming] : [...incoming, ...existing];
  const merged = new Map(order.map(row => [row.no, row]));
  const newest = new Map(existing.map(row => [row.no, row]));
  for (const row of [...incoming, ...updates]) {
    if (!merged.has(row.no)) continue;
    const cached = newest.get(row.no);
    if (!cached || !(Date.parse(cached.stateUpdatedAt ?? '') > Date.parse(row.stateUpdatedAt ?? ''))) {
      newest.set(row.no, row);
    }
  }
  return [...merged.values()].map(row => newest.get(row.no) ?? row)
    .sort((a, b) => comparePositions(a.historyPosition, b.historyPosition));
}
