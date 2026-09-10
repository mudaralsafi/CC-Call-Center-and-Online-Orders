// The adapter is Expo SecureStore (OS-encrypted storage), never AsyncStorage.
// Small chunks respect older devices' secure-value size limits. Manifest-last
// commits keep the previous complete snapshot intact if a write is interrupted.
export class Vault {
  constructor(store, id) { this.store = store; this.id = id; this.queue = Promise.resolve(); }
  async read() {
    const raw = await this.store.getItemAsync(this.id); if (!raw) return null;
    const meta = JSON.parse(raw);
    if (!/^[a-z0-9-]+$/.test(meta.g) || !Number.isInteger(meta.n) || meta.n < 1 || meta.n > 4096) throw new Error('CACHE_INVALID');
    let text = '';
    for (let i = 0; i < meta.n; i++) {
      const chunk = await this.store.getItemAsync(`${this.id}.${meta.g}.${i}`);
      if (chunk === null) throw new Error('CACHE_INCOMPLETE'); text += chunk;
    }
    const data=JSON.parse(text);this.lastText=text;return data;
  }
  write(data) {
    const text = JSON.stringify(data);
    const work = this.queue.then(async () => {
      if(text===this.lastText)return;
      if (text.length > 300 * 4096) throw new Error('CACHE_TOO_LARGE');
      const previous = await this.store.getItemAsync(this.id);
      const g = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      const n = Math.ceil(text.length / 300);
      for (let i = 0; i < n; i++) await this.store.setItemAsync(`${this.id}.${g}.${i}`, text.slice(i * 300, (i + 1) * 300));
      await this.store.setItemAsync(this.id, JSON.stringify({ g, n }));
      this.lastText=text;
      // Best-effort cleanup only after the new document is durably committed.
      if (previous) { const old = JSON.parse(previous); for (let i = 0; i < old.n; i++) {
        try { await this.store.deleteItemAsync(`${this.id}.${old.g}.${i}`); } catch { /* safe orphan; still OS encrypted */ }
      } }
    });
    this.queue = work.catch(() => {}); return work;
  }
}
