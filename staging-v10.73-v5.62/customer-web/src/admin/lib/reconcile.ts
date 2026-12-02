interface SettingsObject { [key: string]: unknown }

export interface SettingConflict {
  path: string[];
  published: unknown;
  draft: unknown;
}

function isObject(value: unknown): value is SettingsObject {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, index) => equal(value, b[index]));
  }
  if (isObject(a) && isObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && equal(a[key], b[key]));
  }
  return false;
}

export function reconcileSettings<T extends object>(
  base: T,
  draft: T,
  published: T,
  choices: Record<string, 'draft' | 'published'> = {},
) {
  const conflicts: SettingConflict[] = [];

  function visit(before: unknown, edited: unknown, current: unknown, path: string[]): unknown {
    if (equal(before, edited)) return current;
    if (equal(before, current) || equal(edited, current)) return edited;
    if (isObject(edited) && isObject(current) && (before === undefined || isObject(before))) {
      const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(edited), ...Object.keys(current)]);
      return Object.fromEntries(Array.from(keys, (key) => [
        key, visit(before?.[key], edited[key], current[key], [...path, key]),
      ]).filter(([, value]) => value !== undefined));
    }
    const key = JSON.stringify(path);
    if (choices[key] === 'draft') return edited;
    if (!choices[key]) conflicts.push({ path, published: current, draft: edited });
    return current;
  }

  return { settings: visit(base, draft, published, []) as T, conflicts };
}
