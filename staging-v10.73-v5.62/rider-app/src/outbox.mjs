// Persist first, publish second. All state/cache writes share one serialized lane.
// Network waits do not hold that lane: another order can still be queued safely.
export class Outbox {
  constructor({ items = [], persist, send, changed = (_items) => {} }) {
    this.items = items; this.persist = persist; this.send = send; this.changed = changed;
    this.running = false; this.writes = Promise.resolve();
  }
  commit(transform) {
    const work = this.writes.then(async () => {
      const next = transform(this.items);
      await this.persist(next);
      this.items = next; this.changed(this.items);
    });
    this.writes = work.catch(() => {}); return work;
  }
  // Cache refresh must join this lane instead of persisting an old queue snapshot.
  checkpoint() { return this.commit(items => items); }
  enqueue(command) {
    return this.commit(items => {
      if (items.some(x => x.data.orderId === command.data.orderId)) throw new Error('ORDER_ACTION_PENDING');
      if (items.length >= 100) throw new Error('OUTBOX_FULL');
      return [...items, { ...command, state: 'pending' }];
    });
  }
  async flush() {
    if (this.running) return; this.running = true;
    try {
      await this.writes;
      // Snapshot IDs avoids skipping items while completed commands are removed.
      for (const id of this.items.filter(x => x.state === 'pending').map(x => x.data.requestId)) {
        const item = this.items.find(x => x.data.requestId === id); if (!item) continue;
        let result;
        try { result = await this.send(item.action, item.data); }
        catch { break; } // Unknown outcome: retain the original command for a safe retry.
        if (result.retryable || result.code === 'RATE_LIMITED') break;
        await this.commit(items => result.ok
          ? items.filter(x => x.data.requestId !== id)
          : items.map(x => x.data.requestId === id ? { ...x, state: 'review', code: result.code || 'ACTION_REJECTED' } : x));
        // A failed persistence keeps the original command in memory as well.
      }
    } finally { this.running = false; }
  }
  dismiss(id) {
    // An ambiguous/network-pending action cannot be discarded and recreated.
    return this.commit(items => {
      const found = items.find(x => x.data.requestId === id);
      if (!found || found.state !== 'review') throw new Error('ACTION_STILL_PENDING');
      return items.filter(x => x !== found);
    });
  }
}

export function parseReceipt(value) {
  return /^ccr1:staging:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value) ? value : null;
}
export function canAct(order, action, pending) {
  if (pending) return false;
  return action === 'dispatch' ? order.status === 'accepted' && !order.pendingChange
    : ['deliver', 'fail'].includes(action) && order.status === 'dispatched';
}
