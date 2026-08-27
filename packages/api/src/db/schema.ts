import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  smallint,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
  serial,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import type { ExampleSentence, GrammarNote } from '@mao/shared';

// 1. Users Table
export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 255 }),
    avatar_url: text('avatar_url'),
    oauth_provider: varchar('oauth_provider', { length: 50 }).notNull().default('guest'),
    oauth_id: varchar('oauth_id', { length: 255 }).notNull(),
    preferred_language: varchar('preferred_language', { length: 10 }).notNull().default('en'),
    tts_provider: varchar('tts_provider', { length: 50 }).notNull().default('edge_tts'),
    daily_new_cards_limit: integer('daily_new_cards_limit').notNull().default(20),
    daily_review_limit: integer('daily_review_limit').notNull().default(100),
    timezone: varchar('timezone', { length: 100 }).notNull().default('UTC'),
    password_hash: text('password_hash'),
    has_custom_llm: boolean('has_custom_llm').notNull().default(false),
    encrypted_llm_config: text('encrypted_llm_config'),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('users_email_idx').on(table.email),
    index('users_oauth_idx').on(table.oauth_provider, table.oauth_id),
  ]
);

// 2. Cards Table
export const cards = pgTable(
  'cards',
  {
    id: serial('id').primaryKey(),
    hsk_level: smallint('hsk_level').notNull(),
    character: varchar('character', { length: 100 }).notNull(),
    pinyin: varchar('pinyin', { length: 150 }).notNull(),
    pinyin_clean: varchar('pinyin_clean', { length: 150 }).notNull(),
    meaning_en: text('meaning_en').notNull(),
    meaning_id: text('meaning_id').notNull(),
    category: varchar('category', { length: 100 }),
    example_sentences: jsonb('example_sentences').$type<ExampleSentence[]>().notNull().default([]),
    grammar_notes: jsonb('grammar_notes').$type<GrammarNote[]>().notNull().default([]),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('cards_hsk_level_idx').on(table.hsk_level),
    index('cards_character_idx').on(table.character),
    index('cards_pinyin_clean_idx').on(table.pinyin_clean),
    index('cards_category_idx').on(table.category),
  ]
);

// 3. User Card Progress Table
export const user_card_progress = pgTable(
  'user_card_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    user_id: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    card_id: integer('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    direction: varchar('direction', { length: 30 }).notNull(), // 'cn_to_target' | 'target_to_cn'
    state: varchar('state', { length: 30 }).notNull().default('new'), // 'new' | 'learning' | 'review' | 'relearning'
    easiness_factor: doublePrecision('easiness_factor').notNull().default(2.5),
    repetitions: integer('repetitions').notNull().default(0),
    interval_days: doublePrecision('interval_days').notNull().default(0),
    step_index: integer('step_index').notNull().default(0),
    next_review: timestamp('next_review', { withTimezone: true }).notNull().defaultNow(),
    last_reviewed: timestamp('last_reviewed', { withTimezone: true }),
    lapses: integer('lapses').notNull().default(0),
    total_reviews: integer('total_reviews').notNull().default(0),
    correct_reviews: integer('correct_reviews').notNull().default(0),
  },
  (table) => [
    uniqueIndex('user_card_dir_idx').on(table.user_id, table.card_id, table.direction),
    index('ucp_user_dir_review_idx').on(table.user_id, table.direction, table.next_review),
    index('ucp_user_state_idx').on(table.user_id, table.state),
    index('ucp_card_idx').on(table.card_id),
  ]
);

// 4. Review Logs Table
export const review_logs = pgTable(
  'review_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    user_id: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    card_id: integer('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    direction: varchar('direction', { length: 30 }).notNull(),
    rating: integer('rating').notNull(),
    review_duration_ms: integer('review_duration_ms'),
    state_before: varchar('state_before', { length: 30 }).notNull(),
    state_after: varchar('state_after', { length: 30 }).notNull(),
    interval_before: doublePrecision('interval_before').notNull(),
    interval_after: doublePrecision('interval_after').notNull(),
    easiness_factor_before: doublePrecision('easiness_factor_before').notNull(),
    easiness_factor_after: doublePrecision('easiness_factor_after').notNull(),
    step_index_before: integer('step_index_before').notNull().default(0),
    step_index_after: integer('step_index_after').notNull().default(0),
    reviewed_at: timestamp('reviewed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('review_logs_user_reviewed_idx').on(table.user_id, table.reviewed_at),
    index('review_logs_user_card_idx').on(table.user_id, table.card_id),
  ]
);

// 5. AI Chat Sessions Table
export const ai_chat_sessions = pgTable(
  'ai_chat_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    user_id: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull().default('New Conversation'),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updated_at: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('ai_chat_sessions_user_updated_idx').on(table.user_id, table.updated_at),
  ]
);

// 6. AI Chat Messages Table
export const ai_chat_messages = pgTable(
  'ai_chat_messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    session_id: uuid('session_id')
      .notNull()
      .references(() => ai_chat_sessions.id, { onDelete: 'cascade' }),
    role: varchar('role', { length: 30 }).notNull(), // 'user' | 'assistant' | 'system'
    content: text('content').notNull(),
    referenced_card_ids: jsonb('referenced_card_ids').$type<number[] | null>(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('ai_chat_messages_session_created_idx').on(table.session_id, table.created_at),
  ]
);

// Define Relations
export const usersRelations = relations(users, ({ many }) => ({
  cardProgress: many(user_card_progress),
  reviewLogs: many(review_logs),
  chatSessions: many(ai_chat_sessions),
}));

export const cardsRelations = relations(cards, ({ many }) => ({
  progress: many(user_card_progress),
  reviewLogs: many(review_logs),
}));

export const userCardProgressRelations = relations(user_card_progress, ({ one }) => ({
  user: one(users, {
    fields: [user_card_progress.user_id],
    references: [users.id],
  }),
  card: one(cards, {
    fields: [user_card_progress.card_id],
    references: [cards.id],
  }),
}));

export const reviewLogsRelations = relations(review_logs, ({ one }) => ({
  user: one(users, {
    fields: [review_logs.user_id],
    references: [users.id],
  }),
  card: one(cards, {
    fields: [review_logs.card_id],
    references: [cards.id],
  }),
}));

export const aiChatSessionsRelations = relations(ai_chat_sessions, ({ one, many }) => ({
  user: one(users, {
    fields: [ai_chat_sessions.user_id],
    references: [users.id],
  }),
  messages: many(ai_chat_messages),
}));

export const aiChatMessagesRelations = relations(ai_chat_messages, ({ one }) => ({
  session: one(ai_chat_sessions, {
    fields: [ai_chat_messages.session_id],
    references: [ai_chat_sessions.id],
  }),
}));
