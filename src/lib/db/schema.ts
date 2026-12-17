import {
  bigint,
  bigserial,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uuid,
  boolean,
} from "drizzle-orm/pg-core";

/** Public reports. Holds no personal data: leads live in their own table. */
export const reports = pgTable("reports", {
  id: text("id").primaryKey(),
  lines: jsonb("lines").notNull(),
  result: jsonb("result").notNull(),
  priceChecked: text("price_checked").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  weeklySummary: boolean("weekly_summary").notNull().default(true),
  priceAlerts: boolean("price_alerts").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Never shown on the public report link. */
export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    company: text("company"),
    role: text("role"),
    spendBand: text("spend_band"),
    reportId: text("report_id").references(() => reports.id, { onDelete: "set null" }),
    emailedAt: timestamp("emailed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("leads_email_idx").on(t.email)],
);

export const signInLinks = pgTable("sign_in_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  /** SHA-256 of the one-time token. The raw token only ever appears in the email. */
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const usageConnections = pgTable("usage_connections", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), // "openai" | "anthropic"
  /** AES-256-GCM: "v1.<iv>.<tag>.<ciphertext>", all base64url, fresh IV per row. */
  encryptedKey: text("encrypted_key").notNull(),
  last4: text("last4").notNull(),
  status: text("status").notNull().default("active"), // active | invalid
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const usageDaily = pgTable(
  "usage_daily",
  {
    connectionId: uuid("connection_id")
      .notNull()
      .references(() => usageConnections.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    model: text("model").notNull(),
    /** null when the provider's usage API does not report a request count. */
    requests: integer("requests"),
    inputTokens: bigint("input_tokens", { mode: "number" }).notNull(),
    cachedTokens: bigint("cached_tokens", { mode: "number" }).notNull().default(0),
    outputTokens: bigint("output_tokens", { mode: "number" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.connectionId, t.day, t.model] })],
);

export const proxyKeys = pgTable("proxy_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  keyHash: text("key_hash").notNull().unique(),
  last4: text("last4").notNull(),
  /** { enabled, maxInputTokens, targetModelId } or null */
  routingRule: jsonb("routing_rule"),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Token counts and cost only. Prompt and response text are never stored. */
export const proxyRequests = pgTable(
  "proxy_requests",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    proxyKeyId: uuid("proxy_key_id")
      .notNull()
      .references(() => proxyKeys.id, { onDelete: "cascade" }),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    routedFrom: text("routed_from"),
    inputTokens: integer("input_tokens").notNull(),
    cachedTokens: integer("cached_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull(),
    latencyMs: integer("latency_ms").notNull(),
    /** Millionths of a US dollar, so sums stay exact integers. */
    costMicros: bigint("cost_micros", { mode: "number" }),
    status: integer("status").notNull(),
  },
  (t) => [index("proxy_requests_key_at_idx").on(t.proxyKeyId, t.at)],
);

/** Fixed one-minute (or one-hour) windows. */
export const rateLimits = pgTable(
  "rate_limits",
  {
    bucket: text("bucket").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.bucket, t.windowStart] })],
);

/** Dollars spent on intake LLM calls per UTC day, in millionths of a dollar. */
export const llmSpend = pgTable("llm_spend", {
  day: date("day").primaryKey(),
  spentMicros: bigint("spent_micros", { mode: "number" }).notNull().default(0),
});

