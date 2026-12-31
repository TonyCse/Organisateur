import type { PGlite } from "@electric-sql/pglite";

export function startLocalDb(options: {
  dataDir?: string;
  port: number;
}): Promise<{ pg: PGlite; url: string; stop(): Promise<void> }>;
