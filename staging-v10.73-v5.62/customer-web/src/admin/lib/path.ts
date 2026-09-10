/** Dot paths and quoted bracket keys: assets["item.uuid"], copy.ar["nav.cart"]. */
function parts(path: string): string[] {
  const keys: string[] = [];
  const token = /([^.\[\]]+)|\["((?:\\.|[^"\\])*)"\]|\['([^']*)'\]|\[(\d+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = token.exec(path))) {
    const key = match[1] ?? (match[2] !== undefined ? JSON.parse('"' + match[2] + '"') : match[3] ?? match[4]);
    if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('Invalid configuration key');
    keys.push(key);
  }
  if (!keys.length) throw new Error('A configuration path is required');
  return keys;
}
export function getPath(obj: any, path: string): any {
  return parts(path).reduce((v, k) => (v == null ? v : v[k]), obj);
}

export function setPath<T>(obj: T, path: string, value: any): T {
  const keys = parts(path);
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
