import fs from 'fs';
import path from 'path';

interface ExampleSentence {
  cn: string;
  pinyin: string;
  en: string;
  id: string;
}

interface GrammarNote {
  title: string;
  content: string;
}

interface CardSeed {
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

const TONE_CHARS = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/i;

async function auditLinguistics() {
  console.log('🔍 Starting Deep Linguistic & Data Audit of HSK 1-6...\n');

  const seedDir = path.resolve(__dirname, '../data/seed');
  let totalCards = 0;
  let missingDiacriticCount = 0;
  let missingIdMeaningCount = 0;
  let missingEnMeaningCount = 0;
  let missingCleanPinyinCount = 0;
  let emptySentencesCount = 0;
  const levelCounts: Record<number, number> = {};

  const issues: string[] = [];

  for (let lvl = 1; lvl <= 6; lvl++) {
    const file = path.join(seedDir, `hsk${lvl}.json`);
    if (!fs.existsSync(file)) {
      issues.push(`File missing: hsk${lvl}.json`);
      continue;
    }

    const cards: CardSeed[] = JSON.parse(fs.readFileSync(file, 'utf-8'));
    levelCounts[lvl] = cards.length;
    totalCards += cards.length;

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];

      // Check level match
      if (c.hsk_level !== lvl) {
        issues.push(`Level mismatch in HSK ${lvl} item ${i}: got ${c.hsk_level} for "${c.character}"`);
      }

      // Check tone diacritics
      // Some neutral tone particles like "de", "le", "ma", "ba", "ne", "men" might not have tone marks, but majority must
      const isNeutralParticle = /^(de|le|ma|ba|ne|men|zhe|zi|tou|me)$/i.test(c.pinyin_clean);
      if (!TONE_CHARS.test(c.pinyin) && !isNeutralParticle) {
        missingDiacriticCount++;
      }

      // Check Indonesian translation
      if (!c.meaning_id || c.meaning_id.trim() === '') {
        missingIdMeaningCount++;
        issues.push(`Missing meaning_id for "${c.character}" in HSK ${lvl}`);
      }

      // Check English translation
      if (!c.meaning_en || c.meaning_en.trim() === '') {
        missingEnMeaningCount++;
        issues.push(`Missing meaning_en for "${c.character}" in HSK ${lvl}`);
      }

      // Check pinyin_clean
      if (!c.pinyin_clean || c.pinyin_clean.trim() === '') {
        missingCleanPinyinCount++;
        issues.push(`Missing pinyin_clean for "${c.character}" in HSK ${lvl}`);
      }

      // Check example sentences
      if (!c.example_sentences || c.example_sentences.length === 0) {
        emptySentencesCount++;
      } else {
        for (const ex of c.example_sentences) {
          if (!ex.cn || !ex.pinyin || !ex.en || !ex.id) {
            issues.push(`Incomplete example sentence for "${c.character}" (HSK ${lvl}): ${JSON.stringify(ex)}`);
          }
        }
      }
    }
  }

  console.log(`Total Cards Analyzed: ${totalCards}`);
  console.log('Breakdown by Level:', levelCounts);
  console.log(`Cards with missing tone diacritics (excluding neutral particles): ${missingDiacriticCount}`);
  console.log(`Cards with missing Indonesian meaning: ${missingIdMeaningCount}`);
  console.log(`Cards with missing English meaning: ${missingEnMeaningCount}`);
  console.log(`Cards with missing pinyin_clean: ${missingCleanPinyinCount}`);
  console.log(`Cards with 0 example sentences: ${emptySentencesCount}`);

  if (issues.length > 0) {
    console.log('\n❌ Issues Detected:');
    issues.slice(0, 10).forEach(iss => console.log(' - ' + iss));
    if (issues.length > 10) console.log(` ... and ${issues.length - 10} more`);
  } else {
    console.log('\n✅ Data & Linguistic Quality is pristine!');
  }
}

auditLinguistics().catch(console.error);
