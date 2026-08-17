import { index, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
    id: uuid("id").primaryKey().defaultRandom(),
    fullName: varchar("full_name", { length: 255 }).notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    password: text("password"),
    role: varchar("role", { length: 50 }).$type<"USER" | "PLATFORM">().default("USER").notNull(),
    avatar: text("avatar").notNull().default(""),
    about: text("about"),
    lastSeenAt: timestamp("last_seen_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).notNull().defaultNow().$onUpdateFn(() => new Date(Date.now()))
})

export const tokensTable = pgTable("tokens", {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => usersTable.id, { onDelete: "cascade" }).notNull(),
    refreshToken: text("refresh_token").notNull(),
    revokedAt: timestamp("revoked_at", { mode: "date", withTimezone: true }),
    userAgent: text("user_agent").notNull(),
    ipAddr: text("ip_address").notNull(),
    expiresAt: timestamp("expires_at", { mode: "date", withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
}, (table) => [
    uniqueIndex("tokens_refresh_token_idx").on(table.refreshToken),
    index("tokens_user_id_idx").on(table.userId),
])

export const messageTable = pgTable("messages", {
    id: uuid("id").primaryKey().defaultRandom(),
    senderId: uuid("sender_id").references(() => usersTable.id, { onDelete: "cascade" }).notNull(),
    receiverId: uuid("receiver_id").references(() => usersTable.id, { onDelete: "cascade" }).notNull(),
    content: text("content"),
    attachmentUrl: text("attachment_url"),
    readAt: timestamp("read_at", { mode: "date", withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { mode: "date", withTimezone: true }),
    deletedAt: timestamp("deleted_at", { mode: "date", withTimezone: true }),
    createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).notNull().defaultNow().$onUpdateFn(() => new Date(Date.now()))
}, (table) => [
    index("messages_sender_id_idx").on(table.senderId),
    index("messages_receiver_id_idx").on(table.receiverId),
    // Serves the thread read: both directions of a pair, newest first.
    index("messages_pair_created_at_idx").on(table.senderId, table.receiverId, table.createdAt),
])

export type User = typeof usersTable.$inferSelect
export type NewUser = typeof usersTable.$inferInsert

export type Message = typeof messageTable.$inferSelect
export type NewMessage = typeof messageTable.$inferInsert