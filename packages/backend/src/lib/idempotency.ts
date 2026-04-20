// packages/backend/src/lib/idempotency.ts
export class IdempotencyStore {
  private keys = new Map<string, number>();

  constructor(private ttlMs: number) {}

  isDuplicate(key: string): boolean {
    this.cleanup();
    if (this.keys.has(key)) return true;
    this.keys.set(key, Date.now());
    return false;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, timestamp] of this.keys) {
      if (now - timestamp > this.ttlMs) this.keys.delete(key);
    }
  }
}
