import { Card, HSKLevel } from '@mao/shared';

export const MOCK_CARDS: Card[] = [
  // HSK 1
  {
    id: 101,
    hsk_level: 1,
    character: '猫',
    pinyin: 'māo',
    pinyin_clean: 'mao',
    meaning_en: 'cat',
    meaning_id: 'kucing',
    category: 'noun',
    example_sentences: [
      {
        cn: '我家有一只可爱的小猫。',
        pinyin: 'Wǒ jiā yǒu yī zhī kě’ài de xiǎomāo.',
        en: 'My family has a cute little cat.',
        id: 'Keluargaku punya seekor kucing kecil yang lucu.'
      },
      {
        cn: '那只猫正在桌子下面睡觉。',
        pinyin: 'Nà zhī māo zhèngzài zhuōzi xiàmiàn shuìjiào.',
        en: 'That cat is sleeping under the table.',
        id: 'Kucing itu sedang tidur di bawah meja.'
      }
    ],
    grammar_notes: [
      {
        title: 'Measure Word 只 (zhī)',
        structure: 'Number + 只 + Animal (e.g. 一只猫)',
        explanation_en: '只 (zhī) is the primary measure word for small animals, birds, and one of a pair.',
        explanation_id: '只 (zhī) adalah kata bantu bilangan utama untuk hewan kecil, burung, dan salah satu dari sepasang objek.'
      }
    ],
    created_at: new Date().toISOString()
  },
  {
    id: 102,
    hsk_level: 1,
    character: '你好',
    pinyin: 'nǐ hǎo',
    pinyin_clean: 'ni hao',
    meaning_en: 'hello; hi',
    meaning_id: 'halo; apa kabar',
    category: 'phrase',
    example_sentences: [
      {
        cn: '王老师，你好！',
        pinyin: 'Wáng lǎoshī, nǐ hǎo!',
        en: 'Hello, Teacher Wang!',
        id: 'Halo, Guru Wang!'
      },
      {
        cn: '你好，很高兴认识你。',
        pinyin: 'Nǐ hǎo, hěn gāoxìng rènshí nǐ.',
        en: 'Hello, very glad to meet you.',
        id: 'Halo, senang sekali berkenalan denganmu.'
      }
    ],
    grammar_notes: [
      {
        title: 'Basic Greeting & Tone Sandhi',
        structure: '你 (3rd tone) + 好 (3rd tone) -> Ní hǎo (2nd + 3rd tone)',
        explanation_en: 'When two 3rd tones appear consecutively, the first character is pronounced in the 2nd tone.',
        explanation_id: 'Ketika dua nada ke-3 muncul berurutan, karakter pertama diucapkan dengan nada ke-2.'
      }
    ],
    created_at: new Date().toISOString()
  },
  {
    id: 103,
    hsk_level: 1,
    character: '谢谢',
    pinyin: 'xièxie',
    pinyin_clean: 'xiexie',
    meaning_en: 'thank you; thanks',
    meaning_id: 'terima kasih',
    category: 'verb / phrase',
    example_sentences: [
      {
        cn: '谢谢你的帮助！',
        pinyin: 'Xièxie nǐ de bāngzhù!',
        en: 'Thank you for your help!',
        id: 'Terima kasih atas bantuanmu!'
      },
      {
        cn: '不客气，谢谢你送我回家。',
        pinyin: 'Bù kèqì, xièxie nǐ sòng wǒ huíjiā.',
        en: 'You are welcome, thanks for taking me home.',
        id: 'Sama-sama, terima kasih sudah mengantarku pulang.'
      }
    ],
    grammar_notes: [
      {
        title: 'Reduplication & Neutral Tone',
        structure: 'Verb Reduplication: AA',
        explanation_en: 'The second syllable in 谢谢 is unstressed and pronounced in the neutral tone.',
        explanation_id: 'Suku kata kedua pada 谢谢 tidak diberi penekanan dan diucapkan dengan nada netral.'
      }
    ],
    created_at: new Date().toISOString()
  },
  {
    id: 104,
    hsk_level: 1,
    character: '喝茶',
    pinyin: 'hē chá',
    pinyin_clean: 'he cha',
    meaning_en: 'to drink tea',
    meaning_id: 'minum teh',
    category: 'verb-object',
    example_sentences: [
      {
        cn: '你喜欢喝茶还是喝咖啡？',
        pinyin: 'Nǐ xǐhuan hē chá háishì hē kāfēi?',
        en: 'Do you prefer drinking tea or coffee?',
        id: 'Kamu lebih suka minum teh atau minum kopi?'
      }
    ],
    grammar_notes: [
      {
        title: 'Alternative Question with 还是 (háishì)',
        structure: 'Option A + 还是 + Option B ?',
        explanation_en: 'Use 还是 (háishì) to offer choices in questions.',
        explanation_id: 'Gunakan 还是 (háishì) untuk memberikan pilihan dalam kalimat tanya.'
      }
    ],
    created_at: new Date().toISOString()
  },
  {
    id: 105,
    hsk_level: 1,
    character: '中国',
    pinyin: 'Zhōngguó',
    pinyin_clean: 'Zhongguo',
    meaning_en: 'China',
    meaning_id: 'Tiongkok / China',
    category: 'noun',
    example_sentences: [
      {
        cn: '我想去中国学习汉语。',
        pinyin: 'Wǒ xiǎng qù Zhōngguó xuéxí Hànyǔ.',
        en: 'I want to go to China to study Chinese.',
        id: 'Saya ingin pergi ke Tiongkok untuk belajar bahasa Mandarin.'
      }
    ],
    grammar_notes: [
      {
        title: 'Sequential Action Sentences',
        structure: 'Subject + 去 + Place + Verb Phrase',
        explanation_en: 'Describes going somewhere in order to do something.',
        explanation_id: 'Menjelaskan pergi ke suatu tempat untuk melakukan suatu kegiatan.'
      }
    ],
    created_at: new Date().toISOString()
  },

  // HSK 2
  {
    id: 201,
    hsk_level: 2,
    character: '准备',
    pinyin: 'zhǔnbèi',
    pinyin_clean: 'zhunbei',
    meaning_en: 'to prepare; to get ready; preparation',
    meaning_id: 'mempersiapkan; persiapan',
    category: 'verb',
    example_sentences: [
      {
        cn: '明天有考试，你准备好了吗？',
        pinyin: 'Míngtiān yǒu kǎoshì, nǐ zhǔnbèi hǎo le ma?',
        en: 'There is an exam tomorrow, are you ready?',
        id: 'Besok ada ujian, apakah kamu sudah siap?'
      },
      {
        cn: '我们正在为旅行做准备。',
        pinyin: 'Wǒmen zhèngzài wèi lǚxíng zuò zhǔnbèi.',
        en: 'We are making preparations for the trip.',
        id: 'Kami sedang mempersiapkan perjalanan.'
      }
    ],
    grammar_notes: [
      {
        title: 'Resultative Complement 好 (hǎo)',
        structure: 'Verb + 好',
        explanation_en: 'Indicates that the action is completed successfully and satisfactorily.',
        explanation_id: 'Menunjukkan bahwa tindakan telah selesai dengan baik dan memuaskan.'
      }
    ],
    created_at: new Date().toISOString()
  },
  {
    id: 202,
    hsk_level: 2,
    character: '便宜',
    pinyin: 'piányi',
    pinyin_clean: 'pianyi',
    meaning_en: 'cheap; inexpensive',
    meaning_id: 'murah',
    category: 'adjective',
    example_sentences: [
      {
        cn: '这家商店的水果又新鲜又便宜。',
        pinyin: 'Zhè jiā shāngdiàn de shuǐguǒ yòu xīnxiān yòu piányi.',
        en: 'The fruit in this shop is both fresh and cheap.',
        id: 'Buah di toko ini segar dan juga murah.'
      }
    ],
    grammar_notes: [
      {
        title: 'Correlative Conjunction 又...又...',
        structure: '又 + Adj 1 + 又 + Adj 2',
        explanation_en: 'Used to combine two simultaneous qualities, usually both positive or both negative.',
        explanation_id: 'Digunakan untuk menggabungkan dua sifat sekaligus yang setara.'
      }
    ],
    created_at: new Date().toISOString()
  },
  {
    id: 203,
    hsk_level: 2,
    character: '跑步',
    pinyin: 'pǎobù',
    pinyin_clean: 'paobu',
    meaning_en: 'to run; to jog',
    meaning_id: 'berlari; jogging',
    category: 'verb',
    example_sentences: [
      {
        cn: '他每天早上都去公园跑步。',
        pinyin: 'Tā měitiān zǎoshang dōu qù gōngyuán pǎobù.',
        en: 'He goes running in the park every morning.',
        id: 'Dia pergi jogging di taman setiap pagi.'
      }
    ],
    grammar_notes: [
      {
        title: 'Frequency Pattern with 每...都...',
        structure: '每 + Time / Measure word + 都 + Verb',
        explanation_en: 'Emphasizes that an action happens without exception on every occasion.',
        explanation_id: 'Menekankan bahwa suatu tindakan dilakukan tanpa terkecuali setiap waktu.'
      }
    ],
    created_at: new Date().toISOString()
  },

  // HSK 3
  {
    id: 301,
    hsk_level: 3,
    character: '解决',
    pinyin: 'jiějué',
    pinyin_clean: 'jiejue',
    meaning_en: 'to solve; to resolve (a problem)',
    meaning_id: 'menyelesaikan; memecahkan (masalah)',
    category: 'verb',
    example_sentences: [
      {
        cn: '这个问题终于解决了！',
        pinyin: 'Zhège wèntí zhōngyú jiějué le!',
        en: 'This problem has finally been resolved!',
        id: 'Masalah ini akhirnya telah terselesaikan!'
      },
      {
        cn: '我们要想办法解决大家的困难。',
        pinyin: 'Wǒmen yào xiǎng bànfǎ jiějué dàjiā de kùnnan.',
        en: 'We must find a way to solve everyone’s difficulties.',
        id: 'Kita harus memikirkan cara untuk menyelesaikan kesulitan semua orang.'
      }
    ],
    grammar_notes: [
      {
        title: 'Adverb 终于 (zhōngyú)',
        structure: 'Subject + 终于 + Verb Phrase + 了',
        explanation_en: 'Expresses that a long-awaited result has finally been achieved after effort or time.',
        explanation_id: 'Menyatakan bahwa hasil yang dinanti akhirnya tercapai setelah usaha atau penantian.'
      }
    ],
    created_at: new Date().toISOString()
  },
  {
    id: 302,
    hsk_level: 3,
    character: '习惯',
    pinyin: 'xíguàn',
    pinyin_clean: 'xiguan',
    meaning_en: 'habit; custom; to be accustomed to',
    meaning_id: 'kebiasaan; terbiasa dengan',
    category: 'noun / verb',
    example_sentences: [
      {
        cn: '我已经习惯了这里的气候和生活。',
        pinyin: 'Wǒ yǐjīng xíguàn le zhèlǐ de qìhòu hé shēnghuó.',
        en: 'I have already gotten used to the climate and life here.',
        id: 'Saya sudah terbiasa dengan iklim dan kehidupan di sini.'
      }
    ],
    grammar_notes: [
      {
        title: 'Verb 习惯 + Object',
        structure: 'Subject + 习惯 + (Noun / Action)',
        explanation_en: 'Can function as both a verb ("to be used to") and a noun ("habit").',
        explanation_id: 'Dapat berfungsi sebagai kata kerja ("terbiasa") maupun kata benda ("kebiasaan").'
      }
    ],
    created_at: new Date().toISOString()
  },

  // HSK 4
  {
    id: 401,
    hsk_level: 4,
    character: '坚持',
    pinyin: 'jiānchí',
    pinyin_clean: 'jianchi',
    meaning_en: 'to persist; to persevere; to insist on',
    meaning_id: 'bertekun; bersikeras; mempertahankan',
    category: 'verb',
    example_sentences: [
      {
        cn: '只有坚持练习，才能把汉语学好。',
        pinyin: 'Zhǐyǒu jiānchí liànxí, cái néng bǎ Hànyǔ xué hǎo.',
        en: 'Only by persisting in practice can one master Chinese well.',
        id: 'Hanya dengan tekun berlatih kita dapat menguasai bahasa Mandarin dengan baik.'
      }
    ],
    grammar_notes: [
      {
        title: 'Conditional Pattern 只有...才...',
        structure: '只有 + Condition + 才 + Result',
        explanation_en: 'Indicates the sole necessary condition required to achieve a specific result.',
        explanation_id: 'Menunjukkan satu-satunya syarat mutlak untuk mencapai hasil tertentu.'
      }
    ],
    created_at: new Date().toISOString()
  },
  {
    id: 402,
    hsk_level: 4,
    character: '印象',
    pinyin: 'yìnxiàng',
    pinyin_clean: 'yinxiang',
    meaning_en: 'impression',
    meaning_id: 'kesan',
    category: 'noun',
    example_sentences: [
      {
        cn: '他对北京留下了非常深刻的印象。',
        pinyin: 'Tā duì Běijīng liúxià le fēicháng shēnkè de yìnxiàng.',
        en: 'He left with a very profound impression of Beijing.',
        id: 'Dia meninggalkan kesan yang sangat mendalam terhadap Beijing.'
      }
    ],
    grammar_notes: [
      {
        title: 'Prepositional Phrase 对...留下印象',
        structure: '对 + Person/Place + 留下 (深刻的) 印象',
        explanation_en: 'Standard idiomatic collocation meaning "to leave an impression on / of".',
        explanation_id: 'Pola baku yang berarti "memberikan / meninggalkan kesan terhadap".'
      }
    ],
    created_at: new Date().toISOString()
  },

  // HSK 5
  {
    id: 501,
    hsk_level: 5,
    character: '措施',
    pinyin: 'cuòshī',
    pinyin_clean: 'cuoshi',
    meaning_en: 'measure; step (taken to deal with a situation)',
    meaning_id: 'langkah; tindakan; kebijakan',
    category: 'noun',
    example_sentences: [
      {
        cn: '政府采取了一系列有效措施来保护环境。',
        pinyin: 'Zhèngfǔ cǎiqǔ le yī xìliè yǒuxiào cuòshī lái bǎohù huánjìng.',
        en: 'The government took a series of effective measures to protect the environment.',
        id: 'Pemerintah mengambil serangkaian langkah efektif untuk melindungi lingkungan.'
      }
    ],
    grammar_notes: [
      {
        title: 'Collocation 采取措施',
        structure: '采取 + (Adjective) + 措施',
        explanation_en: 'Standard formal collocation meaning "to adopt / take measures".',
        explanation_id: 'Kolokasi formal baku yang berarti "mengambil / menerapkan tindakan".'
      }
    ],
    created_at: new Date().toISOString()
  },

  // HSK 6
  {
    id: 601,
    hsk_level: 6,
    character: '潜移默化',
    pinyin: 'qián yí mò huà',
    pinyin_clean: 'qian yi mo hua',
    meaning_en: 'imperceptible influence; to exert a subtle, transforming influence',
    meaning_id: 'pengaruh halus tanpa disadari; perubahan bertahap secara alami',
    category: 'idiom (chengyu)',
    example_sentences: [
      {
        cn: '父母的言行举止对孩子起着潜移默化的作用。',
        pinyin: 'Fùmǔ de yánxíng jǔzhǐ duì háizi qǐzhe qiányímòhuà de zuòyòng.',
        en: 'Parents’ words and deeds exert a subtle, imperceptible influence on their children.',
        id: 'Perkataan dan perilaku orang tua memberikan pengaruh yang halus dan mendalam bagi anak.'
      }
    ],
    grammar_notes: [
      {
        title: 'Chengyu usage: 起着潜移默化的作用',
        structure: '对...起着潜移默化的作用 / 产生潜移默化的影响',
        explanation_en: 'Classical four-character idiom (成语) frequently used to denote profound subconscious influence.',
        explanation_id: 'Peribahasa 4 karakter (chengyu) yang sering digunakan untuk pengaruh bawah sadar yang mendalam.'
      }
    ],
    created_at: new Date().toISOString()
  }
];

export const HSK_DESCRIPTIONS: Record<HSKLevel, { title: string; subtitle: string; totalWords: number; color: string; badgeBg: string }> = {
  1: {
    title: 'HSK 1 · Beginner',
    subtitle: '150 Core Vocabulary · Daily greetings & basics',
    totalWords: 150,
    color: 'from-amber-400 to-orange-500',
    badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
  },
  2: {
    title: 'HSK 2 · Elementary',
    subtitle: '300 Vocabulary · Everyday conversations & simple tasks',
    totalWords: 300,
    color: 'from-emerald-400 to-teal-600',
    badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
  },
  3: {
    title: 'HSK 3 · Intermediate',
    subtitle: '600 Vocabulary · Work, school & travel communication',
    totalWords: 600,
    color: 'from-sky-400 to-blue-600',
    badgeBg: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300'
  },
  4: {
    title: 'HSK 4 · Upper-Intermediate',
    subtitle: '1,200 Vocabulary · Fluency in varied topics & discussions',
    totalWords: 1200,
    color: 'from-indigo-400 to-purple-600',
    badgeBg: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300'
  },
  5: {
    title: 'HSK 5 · Advanced',
    subtitle: '2,500 Vocabulary · Read newspapers & appreciate films',
    totalWords: 2500,
    color: 'from-rose-400 to-pink-600',
    badgeBg: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
  },
  6: {
    title: 'HSK 6 · Mastery',
    subtitle: '5,000+ Vocabulary · Native-level nuance & literature',
    totalWords: 5000,
    color: 'from-fuchsia-500 to-purple-800',
    badgeBg: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300'
  }
};
