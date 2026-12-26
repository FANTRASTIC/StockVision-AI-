/**
 * Daily limit on AI use, to protect a small budget without a database. It counts each
 * visitor in a cookie and by address, and all visitors together. The address and total
 * counts live in the server's memory, so each server copy has its own. This stops casual
 * overuse, not a determined person: the firm limit is the one set on the Google project.
 */
export class DailyQuota {
  private day = '';
  private total = 0;
  private byVisitor = new Map<string, number>();

  constructor(
    readonly perVisitor: number,
    readonly overall: number,
    private now: () => Date = () => new Date(),
  ) {}

  today() {
    return this.now().toISOString().slice(0, 10);
  }

  private roll() {
    if (this.day !== this.today()) {
      this.day = this.today();
      this.total = 0;
      this.byVisitor.clear();
    }
  }

  /** `cookie` looks like "2026-12-26:3". An old or damaged one counts as zero. */
  private used(visitor: string, cookie?: string): number {
    this.roll();
    const [day, count] = cookie?.split(':') ?? [];
    const fromCookie = day === this.day ? Math.max(0, Number.parseInt(count, 10) || 0) : 0;
    return Math.max(fromCookie, this.byVisitor.get(visitor) ?? 0);
  }

  remaining(visitor: string, cookie?: string): number {
    const used = this.used(visitor, cookie);
    return Math.max(0, Math.min(this.perVisitor - used, this.overall - this.total));
  }

  /** Counts one use and returns the cookie to store. Call only when `remaining` is above 0. */
  use(visitor: string, cookie?: string): string {
    const used = this.used(visitor, cookie) + 1;
    this.byVisitor.set(visitor, used);
    this.total += 1;
    return `${this.day}:${used}`;
  }
}

const limit = (value: string | undefined, fallback: number) => {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

export const quota = new DailyQuota(
  limit(process.env.AI_DAILY_LIMIT_PER_VISITOR, 10),
  limit(process.env.AI_DAILY_LIMIT_TOTAL, 200),
);
