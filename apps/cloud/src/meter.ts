import type { Site } from "./sites";

export interface Totals {
  loads: number;
  newImages: number;
}

/** Adds to a site's month and returns the totals. `Usage.add` in production. */
export type Report = (site: string, month: string, counts: Totals) => Promise<Totals>;

interface Count {
  month: string;
  pending: Totals;
  /** The site's totals when this isolate last reported, with what it has sent since. */
  known: Totals;
  /** When the latest report was due. Undefined before the first. */
  dueAt?: number;
  scheduled: boolean;
}

/** Long enough for the images of one page to share the first report. */
const firstDelayMs = 1_000;

/** The calendar month in UTC, such as `2027-01`. */
export const monthOf = (time: number) => new Date(time).toISOString().slice(0, 7);

/**
 * Counts in memory and reports every `delayMs`, because one report per load would cost about as
 * much as the load. The first report goes out after `firstDelayMs`: its answer is how an isolate
 * learns that a site is already over its limit. A site can therefore pass its limit by what every isolate
 * serves between two reports, and an isolate that is shut down loses what it had not reported.
 */
export class Meter {
  readonly #counts = new Map<string, Count>();

  constructor(
    private readonly report: Report,
    private readonly delayMs = 10_000
  ) {}

  #count(site: string): Count {
    const month = monthOf(Date.now());
    const key = `${site}/${month}`;
    let count = this.#counts.get(key);

    if (!count) {
      count = {
        month,
        pending: { loads: 0, newImages: 0 },
        known: { loads: 0, newImages: 0 },
        scheduled: false,
      };
      this.#counts.set(key, count);
    }

    return count;
  }

  isOver(site: Site, kind: keyof Totals): boolean {
    const { pending, known } = this.#count(site.id);
    const limit = kind === "loads" ? site.monthlyLoads : site.monthlyNewImages;

    return known[kind] + pending[kind] >= limit;
  }

  /** `waitUntil` keeps the isolate alive until the report is sent. */
  add(site: string, kind: keyof Totals, waitUntil: (work: Promise<void>) => void): void {
    const count = this.#count(site);
    const now = Date.now();
    count.pending[kind]++;

    // A report a whole period late died with its request, so this one replaces it.
    if (count.scheduled && now < count.dueAt! + this.delayMs) {
      return;
    }

    const delay = count.dueAt === undefined ? firstDelayMs : this.delayMs;
    count.dueAt = now + delay;
    count.scheduled = true;
    waitUntil(this.#send(site, count, delay));
  }

  async #send(site: string, count: Count, delay: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, delay));

    const sent = count.pending;
    count.pending = { loads: 0, newImages: 0 };
    count.scheduled = false;
    count.known.loads += sent.loads;
    count.known.newImages += sent.newImages;

    try {
      const totals = await this.report(site, count.month, sent);
      // replies can arrive out of order, and a month's totals only grow
      count.known.loads = Math.max(count.known.loads, totals.loads);
      count.known.newImages = Math.max(count.known.newImages, totals.newImages);
    } catch (error) {
      count.known.loads -= sent.loads;
      count.known.newImages -= sent.newImages;
      count.pending.loads += sent.loads;
      count.pending.newImages += sent.newImages;
      console.error("usage was not reported and will be retried", error);
    }
  }
}
