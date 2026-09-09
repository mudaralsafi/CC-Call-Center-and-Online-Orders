/** Immutable get/set by dot path, e.g. "theme.colors.accent" or "items.12.price". */
export function getPath(obj: any, path: string): any {
  return path.split('.').reduce((v, k) => (v == null ? v : v[k]), obj);
}

export function setPath<T>(obj: T, path: string, value: any): T {
  const keys = path.split('.');
  const clone: any = Array.isArray(obj) ? (obj as any).slice() : { ...(obj as any) };
  let cursor = clone;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    const next = cursor[k];
    cursor[k] = Array.isArray(next) ? next.slice() : { ...(next ?? {}) };
    cursor = cursor[k];
  }
  cursor[keys[keys.length - 1]] = value;
  return clone;
}
