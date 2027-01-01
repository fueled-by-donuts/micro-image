import { DurableObject } from "cloudflare:workers";
import type { Totals } from "./meter";

/** One site's counts, a row per month. There is one of these objects per site. */
export class Usage extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS usage (month TEXT PRIMARY KEY, loads INTEGER NOT NULL, new_images INTEGER NOT NULL) WITHOUT ROWID"
    );
  }

  add(month: string, { loads, newImages }: Totals): Totals {
    return this.ctx.storage.sql
      .exec<{ loads: number; newImages: number }>(
        `INSERT INTO usage (month, loads, new_images) VALUES (?, ?, ?)
         ON CONFLICT (month) DO UPDATE
         SET loads = loads + excluded.loads, new_images = new_images + excluded.new_images
         RETURNING loads, new_images AS newImages`,
        month,
        loads,
        newImages
      )
      .one();
  }

  /** Newest month first. */
  months(): { month: string; loads: number; newImages: number }[] {
    return this.ctx.storage.sql
      .exec<{ month: string; loads: number; newImages: number }>(
        "SELECT month, loads, new_images AS newImages FROM usage ORDER BY month DESC LIMIT 12"
      )
      .toArray();
  }
}
