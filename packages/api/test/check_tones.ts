import { loadLocalSeedCards } from '../src/routes/cards';

const cards = loadLocalSeedCards();
console.log('Total loaded seed cards:', cards.length);

const requiredToneMarks = [
  'ā', 'á', 'ǎ', 'à',
  'ē', 'é', 'ě', 'è',
  'ī', 'í', 'ǐ', 'ì',
  'ō', 'ó', 'ǒ', 'ò',
  'ū', 'ú', 'ǔ', 'ù',
  'ǖ', 'ǘ', 'ǚ', 'ǜ'
];

const foundMarks = new Set<string>();
let cardsWithTones = 0;
let cardsWithoutPinyin = 0;

for (const card of cards) {
  if (!card.pinyin) {
    cardsWithoutPinyin++;
    continue;
  }
  let hasTone = false;
  for (const mark of requiredToneMarks) {
    if (card.pinyin.includes(mark)) {
      foundMarks.add(mark);
      hasTone = true;
    }
  }
  if (hasTone) cardsWithTones++;
}

console.log('Cards with tones:', cardsWithTones, 'out of', cards.length);
console.log('Cards without pinyin:', cardsWithoutPinyin);
console.log('Found tone marks count:', foundMarks.size, 'out of', requiredToneMarks.length);

const missing = requiredToneMarks.filter((m) => !foundMarks.has(m));
console.log('Missing tone marks:', missing);

// Check sample words with rare tones like ü
const uTones = cards.filter((c) => /[ǖǘǚǜ]/.test(c.pinyin));
console.log('Found cards with ü umlaut tones:', uTones.length);
console.log('Sample ü cards:', uTones.slice(0, 5).map((c) => `${c.character} (${c.pinyin})`));
