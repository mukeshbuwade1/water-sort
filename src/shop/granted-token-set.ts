import { MAX_GRANTED_TOKENS } from '@/shop/token-rules';

/**
 * The granted purchase tokens of one Shop session, in memory: a set for lookups plus the order,
 * oldest first, for the cap. It is loaded from storage before any purchase is processed.
 */
export class GrantedTokenSet {
  private order: readonly string[];
  private lookup: ReadonlySet<string>;

  constructor(tokens: readonly string[]) {
    this.order = tokens.slice(-MAX_GRANTED_TOKENS);
    this.lookup = new Set(this.order);
  }

  has(token: string): boolean {
    return this.lookup.has(token);
  }

  /** The tokens, oldest first. */
  list(): readonly string[] {
    return this.order;
  }

  /**
   * Adds `token` (dropping the oldest past the cap) and writes the whole list with `write`. When the
   * write rejects, the in-memory change is rolled back and the returned promise rejects.
   */
  async record(token: string, write: (tokens: readonly string[]) => Promise<void>): Promise<void> {
    if (this.lookup.has(token)) {
      return;
    }
    const previous = this.order;
    const next = [...previous, token].slice(-MAX_GRANTED_TOKENS);
    this.replace(next);
    try {
      await write(next);
    } catch (error: unknown) {
      this.replace(previous);
      throw error;
    }
  }

  private replace(tokens: readonly string[]): void {
    this.order = tokens;
    this.lookup = new Set(tokens);
  }
}
