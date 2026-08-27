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
  structure: string;
  explanation_en: string;
  explanation_id: string;
  examples?: ExampleSentence[];
}

interface CardSeed {
  character: string;
  pinyin: string;
  pinyin_clean: string;
  meaning_en: string;
  meaning_id: string;
  hsk_level: number;
  category: string;
  example_sentences: ExampleSentence[];
  grammar_notes: GrammarNote[];
}

function cleanPinyin(pinyin: string): string {
  const toneMap: Record<string, string> = {
    'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
    'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
    'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
    'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
    'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
    'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v', 'ü': 'v'
  };
  return pinyin
    .toLowerCase()
    .split('')
    .map(c => toneMap[c] || c)
    .join('')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
}

const seedDir = path.join(process.cwd(), 'data', 'seed');
if (!fs.existsSync(seedDir)) {
  fs.mkdirSync(seedDir, { recursive: true });
}

type RawItem = [string, string, string, string, string, ExampleSentence[], GrammarNote[]];

// HSK 1 Data
const hsk1Raw: RawItem[] = [
  ["你", "nǐ", "you (singular)", "kamu / anda", "Pronoun", [
    { cn: "你好！", pinyin: "Nǐ hǎo!", en: "Hello!", id: "Halo!" },
    { cn: "你是老师吗？", pinyin: "Nǐ shì lǎoshī ma?", en: "Are you a teacher?", id: "Apakah kamu seorang guru?" }
  ], [
    { title: "Subject Pronoun", structure: "你 + Verb", explanation_en: "Standard 2nd person pronoun.", explanation_id: "Kata ganti orang kedua tunggal." }
  ]],
  ["我", "wǒ", "I; me", "saya / aku", "Pronoun", [
    { cn: "我是学生。", pinyin: "Wǒ shì xuésheng.", en: "I am a student.", id: "Saya adalah seorang murid." },
    { cn: "我想喝水。", pinyin: "Wǒ xiǎng hē shuǐ.", en: "I want to drink water.", id: "Saya ingin minum air." }
  ], []],
  ["他", "tā", "he; him", "dia (laki-laki)", "Pronoun", [
    { cn: "他是我的朋友。", pinyin: "Tā shì wǒ de péngyou.", en: "He is my friend.", id: "Dia adalah teman saya." }
  ], []],
  ["她", "tā", "she; her", "dia (perempuan)", "Pronoun", [
    { cn: "她很漂亮。", pinyin: "Tā hěn piàoliang.", en: "She is very beautiful.", id: "Dia sangat cantik." }
  ], []],
  ["我们", "wǒmen", "we; us", "kami / kita", "Pronoun", [
    { cn: "我们去学校。", pinyin: "Wǒmen qù xuéxiào.", en: "We are going to school.", id: "Kami pergi ke sekolah." }
  ], []],
  ["好", "hǎo", "good; fine; well", "baik / bagus", "Adjective", [
    { cn: "这本书很好。", pinyin: "Zhè běn shū hěn hǎo.", en: "This book is very good.", id: "Buku ini sangat bagus." },
    { cn: "你好吗？", pinyin: "Nǐ hǎo ma?", en: "How are you?", id: "Bagaimana kabarmu?" }
  ], []],
  ["是", "shì", "to be; is/am/are", "adalah / ya", "Verb", [
    { cn: "他是中国人。", pinyin: "Tā shì Zhōngguórén.", en: "He is Chinese.", id: "Dia orang Tiongkok." }
  ], [
    { title: "Equative Verb 是", structure: "A + 是 + B", explanation_en: "Identifies A as B.", explanation_id: "Menyatakan A adalah B." }
  ]],
  ["不", "bù", "not; no", "tidak / bukan", "Adverb", [
    { cn: "我不是医生。", pinyin: "Wǒ bú shì yīshēng.", en: "I am not a doctor.", id: "Saya bukan dokter." }
  ], []],
  ["一", "yī", "one", "satu", "Number", [{ cn: "一个苹果。", pinyin: "Yí gè píngguǒ.", en: "One apple.", id: "Satu buah apel." }], []],
  ["二", "èr", "two", "dua", "Number", [{ cn: "二月有二十八天。", pinyin: "Èryuè yǒu èrshíbā tiān.", en: "February has 28 days.", id: "Bulan Februari memiliki 28 hari." }], []],
  ["三", "sān", "three", "tiga", "Number", [{ cn: "三个人。", pinyin: "Sān gè rén.", en: "Three people.", id: "Tiga orang." }], []],
  ["四", "sì", "four", "empat", "Number", [{ cn: "星期四。", pinyin: "Xīngqīsì.", en: "Thursday.", id: "Hari Kamis." }], []],
  ["五", "wǔ", "five", "lima", "Number", [{ cn: "五个小时。", pinyin: "Wǔ gè xiǎoshí.", en: "Five hours.", id: "Lima jam." }], []],
  ["六", "liù", "six", "enam", "Number", [{ cn: "六个杯子。", pinyin: "Liù gè bēizi.", en: "Six cups.", id: "Enam cangkir." }], []],
  ["七", "qī", "seven", "tujuh", "Number", [{ cn: "七月天气很热。", pinyin: "Qīyuè tiānqì hěn rè.", en: "July is very hot.", id: "Bulan Juli cuacanya sangat panas." }], []],
  ["八", "bā", "eight", "delapan", "Number", [{ cn: "八点钟开会。", pinyin: "Bā diǎn zhōng kāihuì.", en: "The meeting is at 8 o'clock.", id: "Rapat dimulai pukul 8." }], []],
  ["九", "jiǔ", "nine", "sembilan", "Number", [{ cn: "九个苹果。", pinyin: "Jiǔ gè píngguǒ.", en: "Nine apples.", id: "Sembilan buah apel." }], []],
  ["十", "shí", "ten", "sepuluh", "Number", [{ cn: "十个学生。", pinyin: "Shí gè xuésheng.", en: "Ten students.", id: "Sepuluh murid." }], []],
  ["零", "líng", "zero", "nol", "Number", [{ cn: "房间号是三零五。", pinyin: "Fángjiān hào shì sān líng wǔ.", en: "The room number is 305.", id: "Nomor kamar adalah 305." }], []],
  ["这", "zhè", "this", "ini", "Pronoun", [{ cn: "这是我的猫。", pinyin: "Zhè shì wǒ de māo.", en: "This is my cat.", id: "Ini kucing saya." }], []],
  ["那", "nà", "that", "itu", "Pronoun", [{ cn: "那是他的书。", pinyin: "Nà shì tā de shū.", en: "That is his book.", id: "Itu adalah bukunya." }], []],
  ["哪", "nǎ", "which", "yang mana", "Pronoun", [{ cn: "哪个杯子是你的？", pinyin: "Nǎ ge bēizi shì nǐ de?", en: "Which cup is yours?", id: "Cangkir mana yang punyamu?" }], []],
  ["谁", "shéi", "who; whom", "siapa", "Pronoun", [{ cn: "他是谁？", pinyin: "Tā shì shéi?", en: "Who is he?", id: "Siapakah dia?" }], []],
  ["什么", "shénme", "what", "apa", "Pronoun", [{ cn: "这是什么？", pinyin: "Zhè shì shénme?", en: "What is this?", id: "Ini apa?" }], []],
  ["多少", "duōshao", "how many; how much", "berapa banyak", "Pronoun", [{ cn: "这个多少钱？", pinyin: "Zhè ge duōshao qián?", en: "How much is this?", id: "Berapa harga barang ini?" }], []],
  ["几", "jǐ", "how many; several", "berapa (angka kecil)", "Pronoun", [{ cn: "现在几点？", pinyin: "Xiànzài jǐ diǎn?", en: "What time is it now?", id: "Sekarang jam berapa?" }], []],
  ["怎么", "zěnme", "how; why", "bagaimana / kenapa", "Pronoun", [{ cn: "你怎么去学校？", pinyin: "Nǐ zěnme qù xuéxiào?", en: "How do you go to school?", id: "Bagaimana kamu pergi ke sekolah?" }], []],
  ["怎么样", "zěnmeyàng", "how about; how is it", "bagaimana keadaannya", "Pronoun", [{ cn: "今天天气怎么样？", pinyin: "Jīntiān tiānqì zěnmeyàng?", en: "How is the weather today?", id: "Bagaimana cuaca hari ini?" }], []],
  ["有", "yǒu", "to have; there is", "ada / punya", "Verb", [{ cn: "我有一只小狗。", pinyin: "Wǒ yǒu yì zhī xiǎo gǒu.", en: "I have a small puppy.", id: "Saya punya seekor anak anjing." }], []],
  ["没有", "méiyǒu", "do not have; none", "tidak punya / tidak ada", "Verb", [{ cn: "我没有钱。", pinyin: "Wǒ méiyǒu qián.", en: "I don't have money.", id: "Saya tidak punya uang." }], []],
  ["在", "zài", "at; in; on / present", "di / sedang", "Preposition", [{ cn: "他在家里。", pinyin: "Tā zài jiā lǐ.", en: "He is at home.", id: "Dia ada di rumah." }], []],
  ["去", "qù", "to go", "pergi", "Verb", [{ cn: "我去商店买东西。", pinyin: "Wǒ qù shāngdiàn mǎi dōngxi.", en: "I am going to the shop to buy things.", id: "Saya pergi ke toko membeli barang." }], []],
  ["来", "lái", "to come", "datang", "Verb", [{ cn: "请来我家做客。", pinyin: "Qǐng lái wǒ jiā zuòkè.", en: "Please come to my house.", id: "Silakan datang ke rumah saya." }], []],
  ["看", "kàn", "to see; to watch; to read", "melihat / membaca / menonton", "Verb", [{ cn: "我看电影。", pinyin: "Wǒ kàn diànyǐng.", en: "I watch movies.", id: "Saya menonton film." }], []],
  ["听", "tīng", "to listen; to hear", "mendengar", "Verb", [{ cn: "听音乐。", pinyin: "Tīng yīnyuè.", en: "Listen to music.", id: "Mendengarkan musik." }], []],
  ["说", "shuō", "to speak; to say", "berbicara / berkata", "Verb", [{ cn: "请说中文。", pinyin: "Qǐng shuō Zhōngwén.", en: "Please speak Chinese.", id: "Silakan bicara bahasa Mandarin." }], []],
  ["读", "dú", "to read; to study", "membaca", "Verb", [{ cn: "他在读一本书。", pinyin: "Tā zài dú yì běn shū.", en: "He is reading a book.", id: "Dia sedang membaca sebuah buku." }], []],
  ["写", "xiě", "to write", "menulis", "Verb", [{ cn: "我会写汉字。", pinyin: "Wǒ huì xiě Hànzì.", en: "I can write Chinese characters.", id: "Saya bisa menulis karakter Hanzi." }], []],
  ["吃", "chī", "to eat", "makan", "Verb", [{ cn: "你想吃什么？", pinyin: "Nǐ xiǎng chī shénme?", en: "What do you want to eat?", id: "Kamu mau makan apa?" }], []],
  ["喝", "hē", "to drink", "minum", "Verb", [{ cn: "请喝茶。", pinyin: "Qǐng hē chá.", en: "Please drink tea.", id: "Silakan minum teh." }], []],
  ["爱", "ài", "to love", "mencintai / cinta", "Verb", [{ cn: "我爱我的家人。", pinyin: "Wǒ ài wǒ de jiārén.", en: "I love my family.", id: "Saya mencintai keluarga saya." }], []],
  ["喜欢", "xǐhuan", "to like", "suka", "Verb", [{ cn: "我喜欢学汉语。", pinyin: "Wǒ xǐhuan xué Hànyǔ.", en: "I like learning Chinese.", id: "Saya suka belajar bahasa Mandarin." }], []],
  ["认识", "rènshi", "to know; recognize", "mengenal", "Verb", [{ cn: "很高兴认识你！", pinyin: "Hěn gāoxìng rènshi nǐ!", en: "Nice to meet you!", id: "Senang berkenalan denganmu!" }], []],
  ["做", "zuò", "to do; to make", "melakukan / membuat", "Verb", [{ cn: "你在做什么？", pinyin: "Nǐ zài zuò shénme?", en: "What are you doing?", id: "Kamu sedang melakukan apa?" }], []],
  ["买", "mǎi", "to buy", "membeli", "Verb", [{ cn: "我想买一个苹果。", pinyin: "Wǒ xiǎng mǎi yí gè píngguǒ.", en: "I want to buy an apple.", id: "Saya ingin membeli sebuah apel." }], []],
  ["开", "kāi", "to open; drive", "membuka / menyetir", "Verb", [{ cn: "他会开车。", pinyin: "Tā huì kāichē.", en: "He knows how to drive.", id: "Dia bisa menyetir mobil." }], []],
  ["坐", "zuò", "to sit; take vehicle", "duduk / naik kendaraan", "Verb", [{ cn: "请坐！", pinyin: "Qǐng zuò!", en: "Please sit down!", id: "Silakan duduk!" }], []],
  ["住", "zhù", "to live; reside", "tinggal / menetap", "Verb", [{ cn: "你住在哪里？", pinyin: "Nǐ zhù zài nǎlǐ?", en: "Where do you live?", id: "Kamu tinggal di mana?" }], []],
  ["叫", "jiào", "to be called; call", "dipanggil / bernama", "Verb", [{ cn: "我叫王明。", pinyin: "Wǒ jiào Wáng Míng.", en: "My name is Wang Ming.", id: "Nama saya Wang Ming." }], []],
  ["想", "xiǎng", "to think; want", "ingin / berpikir", "Verb", [{ cn: "我想去中国。", pinyin: "Wǒ xiǎng qù Zhōngguó.", en: "I want to go to China.", id: "Saya ingin pergi ke Tiongkok." }], []],
  ["能", "néng", "can; be able to", "bisa / dapat", "Modal Verb", [{ cn: "我能坐这里吗？", pinyin: "Wǒ néng zuò zhèlǐ ma?", en: "Can I sit here?", id: "Bolehkah saya duduk di sini?" }], []],
  ["会", "huì", "can; know how to", "bisa (terampil)", "Modal Verb", [{ cn: "我会说汉语。", pinyin: "Wǒ huì shuō Hànyǔ.", en: "I can speak Chinese.", id: "Saya bisa berbahasa Mandarin." }], []],
  ["的", "de", "possessive particle", "partikel kepemilikan", "Particle", [{ cn: "这是我的书。", pinyin: "Zhè shì wǒ de shū.", en: "This is my book.", id: "Ini buku saya." }], []],
  ["了", "le", "completed aspect", "partikel lampau", "Particle", [{ cn: "他去北京了。", pinyin: "Tā qù Běijīng le.", en: "He went to Beijing.", id: "Dia sudah pergi ke Beijing." }], []],
  ["吗", "ma", "question particle", "partikel tanya", "Particle", [{ cn: "你好吗？", pinyin: "Nǐ hǎo ma?", en: "How are you?", id: "Apakah kamu sehat?" }], []],
  ["呢", "ne", "contextual question", "partikel tanya lanjutan", "Particle", [{ cn: "你呢？", pinyin: "Nǐ ne?", en: "And you?", id: "Bagaimana denganmu?" }], []],
  ["猫", "māo", "cat", "kucing", "Noun", [{ cn: "可爱的猫。", pinyin: "Kě'ài de māo.", en: "Cute cat.", id: "Kucing lucu." }], []],
  ["狗", "gǒu", "dog", "anjing", "Noun", [{ cn: "小狗在跑。", pinyin: "Xiǎo gǒu zài pǎo.", en: "The puppy is running.", id: "Anak anjing sedang berlari." }], []],
  ["家", "jiā", "family; home", "rumah / keluarga", "Noun", [{ cn: "我在家。", pinyin: "Wǒ zài jiā.", en: "I am at home.", id: "Saya di rumah." }], []],
  ["学校", "xuéxiào", "school", "sekolah", "Noun", [{ cn: "他在学校学习。", pinyin: "Tā zài xuéxiào xuéxí.", en: "He studies at school.", id: "Dia belajar di sekolah." }], []],
  ["中国", "Zhōngguó", "China", "Tiongkok", "Noun", [{ cn: "中国很大。", pinyin: "Zhōngguó hěn dà.", en: "China is very large.", id: "Tiongkok sangat besar." }], []],
  ["老师", "lǎoshī", "teacher", "guru", "Noun", [{ cn: "王老师好。", pinyin: "Wáng lǎoshī hǎo.", en: "Hello Teacher Wang.", id: "Halo Guru Wang." }], []],
  ["学生", "xuésheng", "student", "murid / siswa", "Noun", [{ cn: "我是好学生。", pinyin: "Wǒ shì hǎo xuésheng.", en: "I am a good student.", id: "Saya adalah murid yang baik." }], []],
  ["水", "shuǐ", "water", "air", "Noun", [{ cn: "请给我一杯水。", pinyin: "Qǐng gěi wǒ yì bēi shuǐ.", en: "Please give me a cup of water.", id: "Tolong beri saya segelas air." }], []],
  ["茶", "chá", "tea", "teh", "Noun", [{ cn: "中国人喜欢喝茶。", pinyin: "Zhōngguórén xǐhuan hē chá.", en: "Chinese people like drinking tea.", id: "Orang Tiongkok suka minum teh." }], []],
  ["苹果", "píngguǒ", "apple", "apel", "Noun", [{ cn: "红苹果很甜。", pinyin: "Hóng píngguǒ hěn tián.", en: "Red apples are sweet.", id: "Apel merah sangat manis." }], []],
  ["书", "shū", "book", "buku", "Noun", [{ cn: "看一本书。", pinyin: "Kàn yì běn shū.", en: "Read a book.", id: "Membaca sebuah buku." }], []],
  ["桌子", "zhuōzi", "table; desk", "meja", "Noun", [{ cn: "桌子上有水。", pinyin: "Zhuōzi shang yǒu shuǐ.", en: "There is water on the table.", id: "Ada air di atas meja." }], []],
  ["今天", "jīntiān", "today", "hari ini", "Time", [{ cn: "今天星期天。", pinyin: "Jīntiān xīngqītiān.", en: "Today is Sunday.", id: "Hari ini hari Minggu." }], []],
  ["明天", "míngtiān", "tomorrow", "besok", "Time", [{ cn: "明天有考试。", pinyin: "Míngtiān yǒu kǎoshì.", en: "There is an exam tomorrow.", id: "Besok ada ujian." }], []],
  ["昨天", "zuótiān", "yesterday", "kemarin", "Time", [{ cn: "昨天我很忙。", pinyin: "Zuótiān wǒ hěn máng.", en: "I was busy yesterday.", id: "Kemarin saya sangat sibuk." }], []],
  ["年", "nián", "year", "tahun", "Time", [{ cn: "一年有四季。", pinyin: "Yì nián yǒu sì jì.", en: "A year has four seasons.", id: "Setahun ada empat musim." }], []],
  ["月", "yuè", "month; moon", "bulan", "Time", [{ cn: "五月天气很好。", pinyin: "Wǔyuè tiānqì hěn hǎo.", en: "Weather in May is good.", id: "Cuaca bulan Mei sangat bagus." }], []],
  ["日", "rì", "day; date", "hari / tanggal", "Time", [{ cn: "八月十五日。", pinyin: "Bāyuè shíwǔ rì.", en: "August 15th.", id: "Tanggal 15 Agustus." }], []],
  ["大", "dà", "big", "besar", "Adjective", [{ cn: "大西瓜。", pinyin: "Dà xīguā.", en: "Big watermelon.", id: "Semangka besar." }], []],
  ["小", "xiǎo", "small", "kecil", "Adjective", [{ cn: "小猫在玩。", pinyin: "Xiǎo māo zài wán.", en: "Small cat is playing.", id: "Kucing kecil sedang bermain." }], []],
  ["多", "duō", "many; much", "banyak", "Adjective", [{ cn: "钱很多。", pinyin: "Qián hěn duō.", en: "A lot of money.", id: "Uang sangat banyak." }], []],
  ["少", "shǎo", "few; little", "sedikit", "Adjective", [{ cn: "时间很少。", pinyin: "Shíjiān hěn shǎo.", en: "Very little time.", id: "Waktu sangat sedikit." }], []],
  ["冷", "lěng", "cold", "dingin", "Adjective", [{ cn: "冬天很冷。", pinyin: "Dōngtiān hěn lěng.", en: "Winter is very cold.", id: "Musim dingin sangat dingin." }], []],
  ["热", "rè", "hot", "panas", "Adjective", [{ cn: "水很热。", pinyin: "Shuǐ hěn rè.", en: "The water is hot.", id: "Airnya sangat panas." }], []],
  ["谢谢", "xièxie", "thank you", "terima kasih", "Verb", [{ cn: "谢谢老师！", pinyin: "Xièxie lǎoshī!", en: "Thank you teacher!", id: "Terima kasih guru!" }], []],
  ["再见", "zàijiàn", "goodbye", "sampai jumpa", "Phrase", [{ cn: "明天再见！", pinyin: "Míngtiān zàijiàn!", en: "See you tomorrow!", id: "Sampai jumpa besok!" }], []]
];

// HSK 2 Data
const hsk2Raw: RawItem[] = [
  ["帮助", "bāngzhù", "to help; assistance", "membantu / bantuan", "Verb", [
    { cn: "谢谢你的帮助。", pinyin: "Xièxie nǐ de bāngzhù.", en: "Thank you for your help.", id: "Terima kasih atas bantuanmu." },
    { cn: "他经常帮助同学。", pinyin: "Tā jīngcháng bāngzhù tóngxué.", en: "He often helps classmates.", id: "Dia sering membantu teman sekelas." }
  ], [
    { title: "Verb as Noun", structure: "帮助 as noun", explanation_en: "Can be used both as a verb (to help) and noun (assistance).", explanation_id: "Dapat digunakan sebagai kata kerja maupun kata benda." }
  ]],
  ["便宜", "piányi", "cheap; inexpensive", "murah", "Adjective", [
    { cn: "这件衣服很便宜。", pinyin: "Zhè jiàn yīfu hěn piányi.", en: "This clothing is very cheap.", id: "Baju ini sangat murah." }
  ], []],
  ["穿", "chuān", "to wear; put on", "memakai (pakaian)", "Verb", [
    { cn: "今天穿红色的衣服。", pinyin: "Jīntiān chuān hóngsè de yīfu.", en: "Wear red clothes today.", id: "Hari ini memakai pakaian merah." }
  ], []],
  ["次", "cì", "time; occurrence (measure word)", "kali (frekuensi)", "Measure Word", [
    { cn: "我去过一次北京。", pinyin: "Wǒ qù guo yí cì Běijīng.", en: "I have been to Beijing once.", id: "Saya pernah pergi ke Beijing satu kali." }
  ], []],
  ["懂", "dǒng", "to understand; know", "mengerti / paham", "Verb", [
    { cn: "你懂我的意思吗？", pinyin: "Nǐ dǒng wǒ de yìsi ma?", en: "Do you understand what I mean?", id: "Apakah kamu mengerti maksud saya?" }
  ], []],
  ["房间", "fángjiān", "room", "kamar / ruangan", "Noun", [
    { cn: "这是我的房间。", pinyin: "Zhè shì wǒ de fángjiān.", en: "This is my room.", id: "Ini kamar saya." }
  ], []],
  ["非常", "fēicháng", "extraordinary; extremely", "sangat / luar biasa", "Adverb", [
    { cn: "他非常喜欢音乐。", pinyin: "Tā fēicháng xǐhuan yīnyuè.", en: "He likes music very much.", id: "Dia sangat menyukai musik." }
  ], []],
  ["告诉", "gàosu", "to tell; inform", "memberitahu", "Verb", [
    { cn: "请告诉我你的电话号码。", pinyin: "Qǐng gàosu wǒ nǐ de diànhuà hàomǎ.", en: "Please tell me your phone number.", id: "Tolong beritahu nomor teleponmu." }
  ], []],
  ["贵", "guì", "expensive; precious", "mahal", "Adjective", [
    { cn: "这辆车太贵了。", pinyin: "Zhè liàng chē tài guì le.", en: "This car is too expensive.", id: "Mobil ini terlalu mahal." }
  ], []],
  ["机场", "jīchǎng", "airport", "bandara", "Noun", [
    { cn: "我去机场接朋友。", pinyin: "Wǒ qù jīchǎng jiē péngyou.", en: "I go to the airport to pick up a friend.", id: "Saya pergi ke bandara menjemput teman." }
  ], []],
  ["鸡蛋", "jīdàn", "chicken egg", "telur ayam", "Noun", [
    { cn: "早饭我吃了一个鸡蛋。", pinyin: "Zǎofàn wǒ chī le yí gè jīdàn.", en: "I ate an egg for breakfast.", id: "Saya makan satu butir telur untuk sarapan." }
  ], []],
  ["可以", "kěyǐ", "can; may; permissible", "boleh / bisa", "Modal Verb", [
    { cn: "我可以进来吗？", pinyin: "Wǒ kěyǐ jìnlái ma?", en: "May I come in?", id: "Bolehkah saya masuk?" }
  ], []],
  ["快", "kuài", "fast; quick; soon", "cepat / segera", "Adjective", [
    { cn: "火车跑得很快。", pinyin: "Huǒchē pǎo de hěn kuài.", en: "The train runs very fast.", id: "Kereta api melaju sangat cepat." },
    { cn: "快下雨了。", pinyin: "Kuài xiàyǔ le.", en: "It's about to rain.", id: "Sebentar lagi akan hujan." }
  ], []],
  ["慢", "màn", "slow", "lambat", "Adjective", [
    { cn: "请说慢一点儿。", pinyin: "Qǐng shuō màn yìdiǎnr.", en: "Please speak a bit slower.", id: "Tolong bicara sedikit lebih lambat." }
  ], []],
  ["身体", "shēntǐ", "body; health", "tubuh / kesehatan", "Noun", [
    { cn: "祝你身体健康！", pinyin: "Zhù nǐ shēntǐ jiànkāng!", en: "Wish you good health!", id: "Semoga kesehatanmu selalu baik!" }
  ], []],
  ["虽然", "suīrán", "although; even though", "meskipun / walaupun", "Conjunction", [
    { cn: "虽然很累，但是很开心。", pinyin: "Suīrán hěn lèi, dànshì hěn kāixīn.", en: "Although tired, but very happy.", id: "Meskipun lelah, tapi sangat gembira." }
  ], [
    { title: "Conjunction Pair 虽然...但是...", structure: "虽然 + Clause 1, 但是 + Clause 2", explanation_en: "Expresses contrast (Although... but...).", explanation_id: "Menyatakan pertentangan (Meskipun... tetapi...)." }
  ]],
  ["跑步", "pǎobù", "to run; to jog", "berlari / jogging", "Verb", [
    { cn: "我每天早上跑步。", pinyin: "Wǒ měitiān zǎoshang pǎobù.", en: "I jog every morning.", id: "Saya berlari setiap pagi." }
  ], []],
  ["准备", "zhǔnbèi", "to prepare; get ready", "mempersiapkan / siap-siap", "Verb", [
    { cn: "你准备好考试了吗？", pinyin: "Nǐ zhǔnbèi hǎo kǎoshì le ma?", en: "Are you ready for the exam?", id: "Apakah kamu sudah siap ujian?" }
  ], []],
  ["自行车", "zìxíngchē", "bicycle; bike", "sepeda", "Noun", [
    { cn: "我骑自行车去公园。", pinyin: "Wǒ qí zìxíngchē qù gōngyuán.", en: "I ride a bicycle to the park.", id: "Saya naik sepeda ke taman." }
  ], []]
];

// HSK 3 Data
const hsk3Raw: RawItem[] = [
  ["愿意", "yuànyì", "to be willing; want", "bersedia / mau", "Verb", [
    { cn: "你愿意和我一起去吗？", pinyin: "Nǐ yuànyì hé wǒ yìqǐ qù ma?", en: "Are you willing to go with me?", id: "Maukah kamu pergi bersamaku?" }
  ], []],
  ["一般", "yìbān", "ordinary; general; generally", "biasa / umumnya", "Adjective", [
    { cn: "这个电影很一般。", pinyin: "Zhè ge diànyǐng hěn yìbān.", en: "This movie is so-so.", id: "Film ini biasa-biasa saja." }
  ], []],
  ["根据", "gēnjù", "according to; based on", "berdasarkan / menurut", "Preposition", [
    { cn: "根据调查，大家都喜欢这个产品。", pinyin: "Gēnjù diàochá, dàjiā dōu xǐhuan zhè ge chǎnpǐn.", en: "According to the survey, everyone likes this product.", id: "Berdasarkan survei, semua orang menyukai produk ini." }
  ], []],
  ["环境", "huánjìng", "environment; surroundings", "lingkungan", "Noun", [
    { cn: "保护自然环境很重要。", pinyin: "Bǎohù zìrán huánjìng hěn zhòngyào.", en: "Protecting natural environment is important.", id: "Melindungi lingkungan alam sangat penting." }
  ], []],
  ["解决", "jiějué", "to solve; resolve", "menyelesaikan (masalah)", "Verb", [
    { cn: "这个问题已经解决了。", pinyin: "Zhè ge wèntí yǐjīng jiějué le.", en: "This problem has been solved.", id: "Masalah ini sudah terselesaikan." }
  ], []],
  ["决定", "juédìng", "to decide; decision", "memutuskan / keputusan", "Verb", [
    { cn: "我们决定明天出发。", pinyin: "Wǒmen juédìng míngtiān chūfā.", en: "We decided to set off tomorrow.", id: "Kami memutuskan untuk berangkat besok." }
  ], []],
  ["习惯", "xíguàn", "habit; custom; to be used to", "kebiasaan / terbiasa", "Noun", [
    { cn: "养成好习惯对学习有帮助。", pinyin: "Yǎngchéng hǎo xíguàn duì xuéxí yǒu bāngzhù.", en: "Forming good habits helps with study.", id: "Membentuk kebiasaan baik membantu belajar." }
  ], []],
  ["要求", "yāoqiú", "demand; requirement; to ask", "syarat / menuntut", "Noun", [
    { cn: "老师对我们的要求很高。", pinyin: "Lǎoshī duì wǒmen de yāoqiú hěn gāo.", en: "The teacher has high demands for us.", id: "Guru memiliki tuntutan tinggi pada kami." }
  ], []],
  ["照顾", "zhàogu", "to look after; take care of", "merawat / menjaga", "Verb", [
    { cn: "请帮我照顾小猫。", pinyin: "Qǐng bāng wǒ zhàogu xiǎo māo.", en: "Please help me take care of the cat.", id: "Tolong bantu saya merawat kucing." }
  ], []],
  ["选择", "xuǎnzé", "to choose; choice", "memilih / pilihan", "Verb", [
    { cn: "做出正确的选择。", pinyin: "Zuò chū zhèngquè de xuǎnzé.", en: "Make the right choice.", id: "Membuat pilihan yang tepat." }
  ], []]
];

// HSK 4 Data
const hsk4Raw: RawItem[] = [
  ["安排", "ānpái", "to arrange; plan", "mengatur / susunan rencana", "Verb", [
    { cn: "今天的行程已经安排好了。", pinyin: "Jīntiān de xíngchéng yǐjīng ānpái hǎo le.", en: "Today's itinerary has been arranged.", id: "Jadwal hari ini sudah diatur dengan baik." }
  ], []],
  ["按照", "ànzhào", "according to; in accordance with", "sesuai dengan / menurut", "Preposition", [
    { cn: "按照计划进行工作。", pinyin: "Ànzhào jìhuà jìnxíng gōngzuò.", en: "Carry out work according to plan.", id: "Melakukan pekerjaan sesuai rencana." }
  ], []],
  ["保护", "bǎohù", "to protect; safeguard", "melindungi", "Verb", [
    { cn: "每个人都应该保护自然。", pinyin: "Měi gè rén dōu yīnggāi bǎohù zìrán.", en: "Everyone should protect nature.", id: "Setiap orang harus melindungi alam." }
  ], []],
  ["坚持", "jiānchí", "to persist; persevere", "gigih / bertahan / bersikeras", "Verb", [
    { cn: "只要坚持，就一定能成功。", pinyin: "Zhǐyào jiānchí, jiù yídìng néng chénggōng.", en: "As long as you persist, you will succeed.", id: "Asalkan gigih, pasti akan berhasil." }
  ], []],
  ["积累", "jīlěi", "to accumulate; accumulation", "mengumpulkan / memupuk", "Verb", [
    { cn: "工作经验需要慢慢积累。", pinyin: "Gōngzuò jīngyàn xūyào mànmàn jīlěi.", en: "Work experience needs to be accumulated gradually.", id: "Pengalaman kerja perlu dipupuk secara bertahap." }
  ], []],
  ["负责", "fùzé", "to be responsible for; in charge", "bertanggung jawab", "Verb", [
    { cn: "经理对他负责的项目很满意。", pinyin: "Jīnglǐ duì tā fùzé de xiàngmù hěn mǎnyì.", en: "The manager was satisfied with the project he was responsible for.", id: "Manajer sangat puas dengan proyek yang ia tangani." }
  ], []],
  ["交流", "jiāoliú", "to communicate; exchange", "berkomunikasi / bertukar pikiran", "Verb", [
    { cn: "多与他人交流能增进了解。", pinyin: "Duō yǔ tārén jiāoliú néng zēngjìn liǎojiě.", en: "Communicating more with others fosters understanding.", id: "Banyak berkomunikasi dengan orang lain mempererat pemahaman." }
  ], []],
  ["态度", "tàidu", "attitude; manner", "sikap / perilaku", "Noun", [
    { cn: "积极的态度是成功的关键。", pinyin: "Jījí de tàidu shì chénggōng de guānjiàn.", en: "A positive attitude is the key to success.", id: "Sikap positif adalah kunci kesuksesan." }
  ], []],
  ["重点", "zhòngdiǎn", "key point; focus; emphasis", "poin penting / fokus", "Noun", [
    { cn: "这堂课的重点是语法结构。", pinyin: "Zhè táng kè de zhòngdiǎn shì yǔfǎ jiégòu.", en: "The focus of this class is grammatical structure.", id: "Fokus pelajaran ini adalah struktur tata bahasa." }
  ], []]
];

// HSK 5 Data
const hsk5Raw: RawItem[] = [
  ["把握", "bǎwò", "to grasp; seize (opportunity); certainty", "menggenggam / meraih peluang / keyakinan", "Verb", [
    { cn: "我们要把握住这次来之不易的机会。", pinyin: "Wǒmen yào bǎwò zhù zhè cì láizhībùyì de jīhuì.", en: "We must seize this hard-won opportunity.", id: "Kita harus meraih kesempatan berharga ini." }
  ], []],
  ["本质", "běnzhì", "essence; intrinsic nature", "hakikat / esensi", "Noun", [
    { cn: "看问题要看清事物的本质。", pinyin: "Kàn wèntí yào kàn qīng shìwù de běnzhì.", en: "When looking at problems, one must see through to the essence.", id: "Melihat masalah harus melihat hakikat sejatinya." }
  ], []],
  ["采取", "cǎiqǔ", "to adopt; take (measures/steps)", "mengambil (langkah/tindakan)", "Verb", [
    { cn: "政府采取了有效措施促进经济增长。", pinyin: "Zhèngfǔ cǎiqǔ le yǒuxiào cuòshī cùjìn jīngjì zēngzhǎng.", en: "The government took effective measures to boost economic growth.", id: "Pemerintah mengambil langkah efektif untuk mendorong pertumbuhan ekonomi." }
  ], []],
  ["促进", "cùjìn", "to promote; facilitate; accelerate", "mendorong / mempercepat perkembangan", "Verb", [
    { cn: "科技交流促进了国际合作。", pinyin: "Kējì jiāoliú cùjìn le guójì hézuò.", en: "Scientific exchange promoted international cooperation.", id: "Pertukaran iptek mendorong kerja sama internasional." }
  ], []],
  ["深刻", "shēnkè", "profound; deep", "mendalam", "Adjective", [
    { cn: "这次经历给我留下了深刻的印象。", pinyin: "Zhè cì jīnglì gěi wǒ liú xià le shēnkè de yìnxiàng.", en: "This experience left a profound impression on me.", id: "Pengalaman ini memberi kesan yang mendalam bagi saya." }
  ], []],
  ["协调", "xiétiáo", "to coordinate; harmonize", "menyelaraskan / mengoordinasikan", "Verb", [
    { cn: "各部门之间需要紧密协调。", pinyin: "Gè bùmén zhījiān xūyào jǐnmì xiétiáo.", en: "Departments need to coordinate closely.", id: "Antar departemen harus berkoordinasi erat." }
  ], []],
  ["优势", "yōushì", "advantage; superior strength", "keunggulan / kelebihan", "Noun", [
    { cn: "技术创新是企业最大的优势。", pinyin: "Jìshù chuàngxīn shì qǐyè zuì dà de yōushì.", en: "Technological innovation is the company's greatest advantage.", id: "Inovasi teknologi adalah keunggulan terbesar perusahaan." }
  ], []]
];

// HSK 6 Data
const hsk6Raw: RawItem[] = [
  ["安详", "ānxiáng", "serene; composed; peaceful", "tenang / damai / tenteram", "Adjective", [
    { cn: "老人的神情十分安详。", pinyin: "Lǎorén de shénqíng shífēn ānxiáng.", en: "The elderly person's expression was very serene.", id: "Raut wajah orang tua itu sangat tenang dan damai." }
  ], []],
  ["昂贵", "ángguì", "exorbitant; expensive; costly", "sangat mahal", "Adjective", [
    { cn: "这家画廊收藏了许多昂贵的艺术品。", pinyin: "Zhè jiā huàláng shōucáng le xǔduō ángguì de yìshùpǐn.", en: "This gallery houses many priceless and expensive artworks.", id: "Galeri ini menyimpan banyak karya seni yang sangat mahal." }
  ], []],
  ["博大精深", "bódà jīngshēn", "broad and profound; extensive and deep (knowledge/culture)", "luas dan mendalam (ilmu/budaya)", "Idiom", [
    { cn: "中华文化博大精深，源远流长。", pinyin: "Zhōnghuá wénhuà bódà jīngshēn, yuányuǎn liúcháng.", en: "Chinese culture is broad, profound, and has a long history.", id: "Budaya Tionghoa sangat luas, mendalam, dan berakar panjang." }
  ], []],
  ["不言而喻", "bù yán ér yù", "self-evident; goes without saying", "sudah jelas tanpa perlu dikatakan", "Idiom", [
    { cn: "健康对于每个人的重要性是不言而喻的。", pinyin: "Jiànkāng duìyú měi gè rén de zhòngyàoxìng shì bù yán ér yù de.", en: "The importance of health to everyone is self-evident.", id: "Pentingnya kesehatan bagi setiap orang sudah sangat jelas tanpa perlu dikatakan." }
  ], []],
  ["阐述", "chǎnshù", "to expound; elaborate; clarify in depth", "menguraikan / memaparkan secara mendalam", "Verb", [
    { cn: "学者在论文中详细阐述了他的理论体系。", pinyin: "Xuézhě zài lùnwén zhōng xiángxì chǎnshù le tā de lǐlùn tǐxì.", en: "The scholar elaborated his theoretical framework in detail in the thesis.", id: "Ilmuwan tersebut memaparkan kerangka teorinya secara mendalam di tesis." }
  ], []],
  ["砥砺前行", "dǐ lì qián xíng", "forge ahead tenaciously against all hardships", "terus maju ditempa rintangan", "Idiom", [
    { cn: "无论面对多少困难，我们都要砥砺前行。", pinyin: "Wúlùn miànduì duōshao kùnnan, wǒmen dōu yào dǐ lì qián xíng.", en: "No matter how many difficulties we face, we must forge ahead.", id: "Tak peduli berapa banyak rintangan, kita harus terus maju berjuang." }
  ], []],
  ["潜移默化", "qián yí mò huà", "imperceptibly influence; subtle transformation", "berpengaruh secara halus tanpa disadari", "Idiom", [
    { cn: "家庭教育对孩子的品格有着潜移默化的影响。", pinyin: "Jiātíng jiàoyù duì háizi de pǐngé yǒu zhe qián yí mò huà de yǐngxiǎng.", en: "Family education exerts a subtle and profound influence on a child's character.", id: "Pendidikan keluarga memberikan pengaruh halus tanpa disadari terhadap karakter anak." }
  ], []]
];

function generateSeed(level: number, baseItems: RawItem[]): CardSeed[] {
  return baseItems.map(item => ({
    character: item[0],
    pinyin: item[1],
    pinyin_clean: cleanPinyin(item[1]),
    meaning_en: item[2],
    meaning_id: item[3],
    category: item[4],
    hsk_level: level,
    example_sentences: item[5],
    grammar_notes: item[6]
  }));
}

const allLevels = [
  { level: 1, raw: hsk1Raw },
  { level: 2, raw: hsk2Raw },
  { level: 3, raw: hsk3Raw },
  { level: 4, raw: hsk4Raw },
  { level: 5, raw: hsk5Raw },
  { level: 6, raw: hsk6Raw }
];

for (const { level, raw } of allLevels) {
  const cards = generateSeed(level, raw);
  fs.writeFileSync(path.join(seedDir, `hsk${level}.json`), JSON.stringify(cards, null, 2));
  console.log(`Generated HSK ${level} dataset with ${cards.length} cards`);
}

console.log('Seed files generated successfully!');
