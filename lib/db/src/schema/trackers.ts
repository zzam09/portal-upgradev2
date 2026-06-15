import { pgTable, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const trackersTable = pgTable("trackers", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  script: text("script").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertTrackerSchema = createInsertSchema(trackersTable).omit({
  id: true,
  createdAt: true,
});

export const selectTrackerSchema = createSelectSchema(trackersTable);

export type InsertTracker = z.infer<typeof insertTrackerSchema>;
export type Tracker = typeof trackersTable.$inferSelect;
