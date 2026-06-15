import { pgTable, text, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tierEnum = pgEnum("tier", ["Explorer", "Pioneer", "Vanguard"]);
export const statusEnum = pgEnum("status", ["ACTIVE", "PENDING"]);

export const membersTable = pgTable("members", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull(),
  tier: tierEnum("tier").notNull().default("Explorer"),
  clearance: text("clearance").notNull().default("INTERNAL"),
  status: statusEnum("status").notNull().default("PENDING"),
  joined: text("joined").notNull(),
  avatarUrl: text("avatar_url"),
  backgroundUrl: text("background_url"),
  welcomeEmailSent: boolean("welcome_email_sent").notNull().default(false),
  upgradeEmailSent: text("upgrade_email_sent"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMemberSchema = createInsertSchema(membersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectMemberSchema = createSelectSchema(membersTable);

export type InsertMember = z.infer<typeof insertMemberSchema>;
export type Member = typeof membersTable.$inferSelect;
