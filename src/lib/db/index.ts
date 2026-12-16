import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cached: ReturnType<typeof create> | undefined;

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return drizzle(neon(url), { schema });
}

/** Lazy, so importing a route never needs a database at build time. */
export function db() {
  return (cached ??= create());
}

export type Db = ReturnType<typeof db>;
export * as tables from "./schema";
