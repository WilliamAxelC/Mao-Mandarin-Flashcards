import fs from 'fs';
import path from 'path';
import { db, client, cards, users } from './index';
import { eq, and } from 'drizzle-orm';
import type { ExampleSentence, GrammarNote } from '@mao/shared';

interface CardSeedItem {
  character: string;
  pinyin: string;
  pinyin_clean: string;
  meaning_en: string;
  meaning_id: string;
  category?: string;
  hsk_level: number;
  example_sentences: ExampleSentence[];
  grammar_notes: GrammarNote[];
}

export async function runSeed() {
  console.log('Starting seed process...');

  const rootSeedDir = path.resolve(__dirname, '../../../../data/seed');
  const fallbackSeedDir = path.resolve(process.cwd(), 'data/seed');
  const seedDir = fs.existsSync(rootSeedDir) ? rootSeedDir : fallbackSeedDir;

  console.log(`Loading seed data from ${seedDir}...`);

  let totalInserted = 0;
  let totalSkipped = 0;

  for (let level = 1; level <= 6; level++) {
    const filePath = path.join(seedDir, `hsk${level}.json`);
    if (!fs.existsSync(filePath)) {
      console.log(`Seed file for HSK ${level} not found at ${filePath}, skipping.`);
      continue;
    }

    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const items: CardSeedItem[] = JSON.parse(fileContent);

    for (const item of items) {
      // Check if card exists
      const existing = await db
        .select({ id: cards.id })
        .from(cards)
        .where(
          and(
            eq(cards.character, item.character),
            eq(cards.hsk_level, item.hsk_level)
          )
        )
        .limit(1);

      if (existing.length === 0) {
        await db.insert(cards).values({
          hsk_level: item.hsk_level,
          character: item.character,
          pinyin: item.pinyin,
          pinyin_clean: item.pinyin_clean,
          meaning_en: item.meaning_en,
          meaning_id: item.meaning_id,
          category: item.category || 'General',
          example_sentences: item.example_sentences || [],
          grammar_notes: item.grammar_notes || [],
        });
        totalInserted++;
      } else {
        await db
          .update(cards)
          .set({
            meaning_en: item.meaning_en,
            meaning_id: item.meaning_id,
            category: item.category || 'General',
            pinyin: item.pinyin,
            pinyin_clean: item.pinyin_clean,
            example_sentences: item.example_sentences || [],
            grammar_notes: item.grammar_notes || [],
          })
          .where(eq(cards.id, existing[0].id));
        totalSkipped++;
      }
    }
  }

  console.log(`Cards seed finished: ${totalInserted} inserted, ${totalSkipped} existing/synced.`);

  // Create default guest user
  const defaultGuestEmail = 'guest@mao.local';
  const existingUser = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, defaultGuestEmail))
    .limit(1);

  if (existingUser.length === 0) {
    const [guestUser] = await db
      .insert(users)
      .values({
        email: defaultGuestEmail,
        name: 'Guest Learner',
        oauth_provider: 'guest',
        oauth_id: 'guest_default',
        preferred_language: 'en',
        tts_provider: 'edge_tts',
        daily_new_cards_limit: 20,
        daily_review_limit: 100,
        timezone: 'UTC',
        has_custom_llm: false,
      })
      .returning();

    console.log(`Created default guest user: ${guestUser.id} (${guestUser.email})`);
  } else {
    console.log(`Default guest user already exists: ${existingUser[0].id}`);
  }

  console.log('Seed completed successfully!');
}

if (import.meta.main) {
  try {
    await runSeed();
    await client.end();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    await client.end();
    process.exit(1);
  }
}
