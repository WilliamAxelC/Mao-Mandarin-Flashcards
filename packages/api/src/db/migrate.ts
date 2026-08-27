import { client } from './index';

export async function runMigrations() {
  console.log('Running database migrations...');

  const migrationStatements = [
    // 1. Users Table
    `CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) NOT NULL UNIQUE,
      name VARCHAR(255),
      avatar_url TEXT,
      oauth_provider VARCHAR(50) NOT NULL DEFAULT 'guest',
      oauth_id VARCHAR(255) NOT NULL,
      preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
      tts_provider VARCHAR(50) NOT NULL DEFAULT 'edge_tts',
      daily_new_cards_limit INTEGER NOT NULL DEFAULT 20,
      daily_review_limit INTEGER NOT NULL DEFAULT 100,
      timezone VARCHAR(100) NOT NULL DEFAULT 'UTC',
      password_hash TEXT,
      has_custom_llm BOOLEAN NOT NULL DEFAULT false,
      encrypted_llm_config TEXT,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;`,
    `CREATE INDEX IF NOT EXISTS users_email_idx ON users (email);`,
    `CREATE INDEX IF NOT EXISTS users_oauth_idx ON users (oauth_provider, oauth_id);`,

    // 2. Cards Table
    `CREATE TABLE IF NOT EXISTS cards (
      id SERIAL PRIMARY KEY,
      hsk_level SMALLINT NOT NULL,
      character VARCHAR(100) NOT NULL,
      pinyin VARCHAR(150) NOT NULL,
      pinyin_clean VARCHAR(150) NOT NULL,
      meaning_en TEXT NOT NULL,
      meaning_id TEXT NOT NULL,
      category VARCHAR(100),
      example_sentences JSONB NOT NULL DEFAULT '[]'::jsonb,
      grammar_notes JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );`,
    `CREATE INDEX IF NOT EXISTS cards_hsk_level_idx ON cards (hsk_level);`,
    `CREATE INDEX IF NOT EXISTS cards_character_idx ON cards (character);`,
    `CREATE INDEX IF NOT EXISTS cards_pinyin_clean_idx ON cards (pinyin_clean);`,
    `CREATE INDEX IF NOT EXISTS cards_category_idx ON cards (category);`,

    // 3. User Card Progress Table
    `CREATE TABLE IF NOT EXISTS user_card_progress (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
      direction VARCHAR(30) NOT NULL,
      state VARCHAR(30) NOT NULL DEFAULT 'new',
      easiness_factor DOUBLE PRECISION NOT NULL DEFAULT 2.5,
      repetitions INTEGER NOT NULL DEFAULT 0,
      interval_days DOUBLE PRECISION NOT NULL DEFAULT 0,
      step_index INTEGER NOT NULL DEFAULT 0,
      next_review TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      last_reviewed TIMESTAMP WITH TIME ZONE,
      lapses INTEGER NOT NULL DEFAULT 0,
      total_reviews INTEGER NOT NULL DEFAULT 0,
      correct_reviews INTEGER NOT NULL DEFAULT 0
    );`,
    `CREATE UNIQUE INDEX IF NOT EXISTS user_card_dir_idx ON user_card_progress (user_id, card_id, direction);`,
    `CREATE INDEX IF NOT EXISTS ucp_user_dir_review_idx ON user_card_progress (user_id, direction, next_review);`,
    `CREATE INDEX IF NOT EXISTS ucp_user_state_idx ON user_card_progress (user_id, state);`,
    `CREATE INDEX IF NOT EXISTS ucp_card_idx ON user_card_progress (card_id);`,

    // 4. Review Logs Table
    `CREATE TABLE IF NOT EXISTS review_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id INTEGER NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
      direction VARCHAR(30) NOT NULL,
      rating INTEGER NOT NULL,
      review_duration_ms INTEGER,
      state_before VARCHAR(30) NOT NULL,
      state_after VARCHAR(30) NOT NULL,
      interval_before DOUBLE PRECISION NOT NULL,
      interval_after DOUBLE PRECISION NOT NULL,
      easiness_factor_before DOUBLE PRECISION NOT NULL,
      easiness_factor_after DOUBLE PRECISION NOT NULL,
      step_index_before INTEGER NOT NULL DEFAULT 0,
      step_index_after INTEGER NOT NULL DEFAULT 0,
      reviewed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );`,
    `CREATE INDEX IF NOT EXISTS review_logs_user_reviewed_idx ON review_logs (user_id, reviewed_at);`,
    `CREATE INDEX IF NOT EXISTS review_logs_user_card_idx ON review_logs (user_id, card_id);`,

    // 5. AI Chat Sessions Table
    `CREATE TABLE IF NOT EXISTS ai_chat_sessions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL DEFAULT 'New Conversation',
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );`,
    `CREATE INDEX IF NOT EXISTS ai_chat_sessions_user_updated_idx ON ai_chat_sessions (user_id, updated_at);`,

    // 6. AI Chat Messages Table
    `CREATE TABLE IF NOT EXISTS ai_chat_messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      session_id UUID NOT NULL REFERENCES ai_chat_sessions(id) ON DELETE CASCADE,
      role VARCHAR(30) NOT NULL,
      content TEXT NOT NULL,
      referenced_card_ids JSONB,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );`,
    `CREATE INDEX IF NOT EXISTS ai_chat_messages_session_created_idx ON ai_chat_messages (session_id, created_at);`
  ];

  for (const sql of migrationStatements) {
    await client.unsafe(sql);
  }

  console.log('Database migrations completed successfully!');
}

if (import.meta.main) {
  try {
    await runMigrations();
    await client.end();
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    await client.end();
    process.exit(1);
  }
}
