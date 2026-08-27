import fs from 'fs';
import path from 'path';
import type { CardSeedItem } from './enrich-seed';

const TONE_REGEX = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i;
const NEUTRAL_TONE_WORDS = new Set([
  'de', 'le', 'ma', 'ne', 'ba', 'zhe', 'guo', 'a', 'ya', 'en', 'la', 'o', 'wa', 'men'
]);

export function validateSeedFiles() {
  console.log('Running validation on HSK seed datasets (data/seed/hsk[1-6].json)...');

  const rootDir = process.cwd();
  const seedDir = path.join(rootDir, 'data', 'seed');

  let totalCards = 0;
  let totalErrors = 0;
  let totalWarnings = 0;

  const expectedCounts: Record<number, number> = {
    1: 150,
    2: 150,
    3: 300,
    4: 600,
    5: 1300,
    6: 2584,
  };

  for (let lvl = 1; lvl <= 6; lvl++) {
    const filePath = path.join(seedDir, `hsk${lvl}.json`);
    console.log(`\nValidating HSK ${lvl} (${filePath})...`);

    if (!fs.existsSync(filePath)) {
      console.error(`❌ ERROR: File not found: ${filePath}`);
      totalErrors++;
      continue;
    }

    let items: CardSeedItem[];
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      items = JSON.parse(content);
    } catch (err: any) {
      console.error(`❌ ERROR: Failed to parse JSON in ${filePath}:`, err.message);
      totalErrors++;
      continue;
    }

    if (!Array.isArray(items)) {
      console.error(`❌ ERROR: Root element in ${filePath} must be an array.`);
      totalErrors++;
      continue;
    }

    const expectedCount = expectedCounts[lvl];
    if (items.length !== expectedCount) {
      console.warn(
        `⚠️ WARNING: HSK ${lvl} card count is ${items.length}, expected ${expectedCount}.`
      );
      totalWarnings++;
    }

    let levelErrors = 0;

    items.forEach((card, index) => {
      const cardRef = `HSK${lvl}[#${index} '${card.character || 'UNKNOWN'}']`;

      // 1. Character check
      if (!card.character || typeof card.character !== 'string' || card.character.trim() === '') {
        console.error(`❌ ${cardRef}: Missing or invalid 'character'.`);
        levelErrors++;
      }

      // 2. Pinyin check
      if (!card.pinyin || typeof card.pinyin !== 'string' || card.pinyin.trim() === '') {
        console.error(`❌ ${cardRef}: Missing or invalid 'pinyin'.`);
        levelErrors++;
      } else {
        const hasTone = TONE_REGEX.test(card.pinyin);
        const isNeutral = NEUTRAL_TONE_WORDS.has(card.pinyin.toLowerCase().trim());
        if (!hasTone && !isNeutral) {
          console.warn(`⚠️ ${cardRef}: Pinyin '${card.pinyin}' might be missing Unicode tone marks.`);
          totalWarnings++;
        }
      }

      // 3. Pinyin clean check
      if (!card.pinyin_clean || typeof card.pinyin_clean !== 'string') {
        console.error(`❌ ${cardRef}: Missing or invalid 'pinyin_clean'.`);
        levelErrors++;
      } else if (TONE_REGEX.test(card.pinyin_clean)) {
        console.error(`❌ ${cardRef}: 'pinyin_clean' ('${card.pinyin_clean}') must not contain tone marks.`);
        levelErrors++;
      }

      // 4. Meaning EN check
      if (!card.meaning_en || typeof card.meaning_en !== 'string' || card.meaning_en.trim() === '') {
        console.error(`❌ ${cardRef}: Missing or empty 'meaning_en'.`);
        levelErrors++;
      }

      // 5. Meaning ID check
      if (!card.meaning_id || typeof card.meaning_id !== 'string' || card.meaning_id.trim() === '') {
        console.error(`❌ ${cardRef}: Missing or empty 'meaning_id' (Indonesian translation).`);
        levelErrors++;
      }

      // 6. Category check
      if (!card.category || typeof card.category !== 'string') {
        console.error(`❌ ${cardRef}: Missing 'category'.`);
        levelErrors++;
      }

      // 7. HSK level check
      if (card.hsk_level !== lvl) {
        console.error(`❌ ${cardRef}: 'hsk_level' is ${card.hsk_level}, expected ${lvl}.`);
        levelErrors++;
      }

      // 8. Example sentences check
      if (!Array.isArray(card.example_sentences)) {
        console.error(`❌ ${cardRef}: 'example_sentences' must be an array.`);
        levelErrors++;
      } else {
        card.example_sentences.forEach((ex, exIdx) => {
          if (!ex.cn || !ex.pinyin || !ex.en || !ex.id) {
            console.error(`❌ ${cardRef} example #${exIdx}: Missing required bilingual fields.`);
            levelErrors++;
          }
        });
      }

      // 9. Grammar notes check
      if (!Array.isArray(card.grammar_notes)) {
        console.error(`❌ ${cardRef}: 'grammar_notes' must be an array.`);
        levelErrors++;
      } else {
        card.grammar_notes.forEach((gn, gnIdx) => {
          if (!gn.title || !gn.structure || !gn.explanation_en || !gn.explanation_id) {
            console.error(`❌ ${cardRef} grammar note #${gnIdx}: Missing required explanation fields.`);
            levelErrors++;
          }
        });
      }
    });

    if (levelErrors === 0) {
      console.log(`✓ HSK ${lvl} PASS: ${items.length} cards validated with 0 errors.`);
    } else {
      console.error(`❌ HSK ${lvl} FAIL: Found ${levelErrors} errors.`);
      totalErrors += levelErrors;
    }

    totalCards += items.length;
  }

  console.log('\n=========================================');
  console.log(`Validation Summary:`);
  console.log(`Total Cards Validated: ${totalCards}`);
  console.log(`Total Errors: ${totalErrors}`);
  console.log(`Total Warnings: ${totalWarnings}`);
  console.log('=========================================');

  if (totalErrors > 0) {
    console.error(`\n❌ Validation FAILED with ${totalErrors} errors.`);
    return false;
  }

  console.log('\n✅ All HSK seed datasets are valid and strictly compliant with @mao/shared schema!');
  return true;
}

if (import.meta.main) {
  const success = validateSeedFiles();
  process.exit(success ? 0 : 1);
}
