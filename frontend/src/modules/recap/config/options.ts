export type CardLanguage = 'bn' | 'en';
export type Role = 'student' | 'job' | 'business' | 'freelancer' | 'creator' | 'other';
export type Mood = 'grind' | 'peaceful' | 'rollercoaster' | 'growth' | 'tough' | 'breakthrough';
export type Theme = 'aurora' | 'sunset' | 'midnight' | 'mint';
export type Persona =
  | 'all_rounder'
  | 'knowledge_hunter'
  | 'field_warrior'
  | 'silent_grinder'
  | 'breakthrough_maker'
  | 'comeback_story'
  | 'peace_keeper'
  | 'explorer';

type Localized = Record<CardLanguage, string>;

export const ROLE_OPTIONS: { value: Role; emoji: string; label: Localized }[] = [
  { value: 'student', emoji: '🎓', label: { en: 'Student', bn: 'শিক্ষার্থী' } },
  { value: 'job', emoji: '💼', label: { en: 'Job holder', bn: 'চাকরিজীবী' } },
  { value: 'business', emoji: '🏪', label: { en: 'Business', bn: 'ব্যবসায়ী' } },
  { value: 'freelancer', emoji: '💻', label: { en: 'Freelancer', bn: 'ফ্রিল্যান্সার' } },
  { value: 'creator', emoji: '🎬', label: { en: 'Creator', bn: 'কনটেন্ট ক্রিয়েটর' } },
  { value: 'other', emoji: '🌈', label: { en: 'Something else', bn: 'অন্য কিছু' } },
];

export const MOOD_OPTIONS: { value: Mood; emoji: string; label: Localized }[] = [
  { value: 'grind', emoji: '🔥', label: { en: 'Full grind', bn: 'ফুল গ্রাইন্ড' } },
  { value: 'growth', emoji: '🌱', label: { en: 'Slow growth', bn: 'ধীরে ধীরে উন্নতি' } },
  { value: 'breakthrough', emoji: '🚀', label: { en: 'Breakthrough', bn: 'বড় সাফল্য' } },
  { value: 'peaceful', emoji: '😌', label: { en: 'Peaceful', bn: 'শান্তিময়' } },
  { value: 'rollercoaster', emoji: '🎢', label: { en: 'Rollercoaster', bn: 'উত্থান-পতন' } },
  { value: 'tough', emoji: '💪', label: { en: 'Tough but survived', bn: 'কঠিন, তবু টিকে আছি' } },
];

/** Card themes built from the University of Barishal palette (keys kept stable for stored recaps). */
export const THEME_OPTIONS: { value: Theme; label: string; colors: [string, string, string]; ink: string }[] = [
  { value: 'aurora', label: 'Campus', colors: ['#020c20', '#002147', '#ffb606'], ink: '#ffffff' },
  { value: 'sunset', label: 'Flame', colors: ['#14060c', '#4a1121', '#f85a40'], ink: '#ffffff' },
  { value: 'midnight', label: 'River', colors: ['#011116', '#033a44', '#0f9394'], ink: '#ffffff' },
  { value: 'mint', label: 'Leaf', colors: ['#071005', '#1f3207', '#a3b81a'], ink: '#ffffff' },
];

/** Ready-made headlines for the poster card; the first one is the default. */
export const HEADLINES: Record<Mood, Record<CardLanguage, string[]>> = {
  tough: {
    bn: ['ভেঙে পড়িনি, টিকে আছি', 'কঠিন বছর, তবু হাল ছাড়িনি', 'এই বছর আমাকে শক্ত বানিয়েছে'],
    en: ['I bent, but I didn’t break', 'A hard year. Still standing.', 'This year made me stronger'],
  },
  breakthrough: {
    bn: ['যে বছর সব বদলে গেল', 'স্বপ্নটা সত্যি হলো', 'অবশেষে পেরেছি!'],
    en: ['The year it all clicked', 'Dream unlocked', 'Finally, I did it!'],
  },
  grind: {
    bn: ['চুপচাপ পরিশ্রম, জোরালো ফল', 'ঘুম কম, স্বপ্ন বেশি', 'প্রতিদিন একটু একটু করে'],
    en: ['Quiet grind, loud results', 'Less sleep, more dreams', 'Showed up every single day'],
  },
  growth: {
    bn: ['একটু একটু করে এগিয়েছি', 'গতকালের আমার চেয়ে ভালো', 'ছোট ধাপ, বড় যাত্রা'],
    en: ['Growing, one step at a time', 'Better than last year’s me', 'Small steps, big journey'],
  },
  peaceful: {
    bn: ['শান্তিতে কেটেছে বছরটা', 'নিজেকে সময় দিয়েছি', 'কম দৌড়, বেশি শান্তি'],
    en: ['A calm and kind year', 'I chose peace', 'Slow life, full heart'],
  },
  rollercoaster: {
    bn: ['উত্থান-পতনের রোলারকোস্টার', 'হাসি-কান্না মিলিয়ে একটা বছর', 'সব মিলিয়ে, টিকে গেছি!'],
    en: ['What a rollercoaster', 'Ups, downs, and everything between', 'Wild ride, still smiling'],
  },
};

export type CardStyle = 'poster' | 'spotlight' | 'stats';
export const CARD_STYLES: { value: CardStyle; label: string; hint: string }[] = [
  { value: 'poster', label: 'Headline', hint: 'Big headline' },
  { value: 'spotlight', label: 'Spotlight', hint: 'Your vibe' },
  { value: 'stats', label: 'Stats', hint: 'All the numbers' },
];

export const PERSONAS: Record<Persona, { emoji: string; title: Localized; line: Localized }> = {
  all_rounder: {
    emoji: '🏆',
    title: { en: 'The All-Rounder', bn: 'অলরাউন্ডার' },
    line: { en: 'Books by day, field by evening. You did it all.', bn: 'পড়াশোনা আর খেলাধুলা, দুটোতেই সমান তালে।' },
  },
  knowledge_hunter: {
    emoji: '📚',
    title: { en: 'The Knowledge Hunter', bn: 'জ্ঞান শিকারি' },
    line: { en: 'Every day was a chance to learn something new.', bn: 'প্রতিটা দিন নতুন কিছু শেখার সুযোগ ছিল।' },
  },
  field_warrior: {
    emoji: '⚡',
    title: { en: 'The Field Warrior', bn: 'মাঠের যোদ্ধা' },
    line: { en: 'Energy unmatched. The ground knows your name.', bn: 'এনার্জি আনলিমিটেড, মাঠ তোমাকে চেনে।' },
  },
  silent_grinder: {
    emoji: '🔥',
    title: { en: 'The Silent Grinder', bn: 'নীরব পরিশ্রমী' },
    line: { en: 'No noise, just work. Results are loading.', bn: 'কোনো শব্দ নেই, শুধু কাজ। ফল আসছে।' },
  },
  breakthrough_maker: {
    emoji: '🚀',
    title: { en: 'The Breakthrough Maker', bn: 'ব্রেকথ্রু মেকার' },
    line: { en: 'This was the year things finally clicked.', bn: 'এই বছরেই সব কিছু মিলে গেছে।' },
  },
  comeback_story: {
    emoji: '💪',
    title: { en: 'The Comeback Story', bn: 'ঘুরে দাঁড়ানোর গল্প' },
    line: { en: 'It got hard. You stayed. That is the win.', bn: 'কঠিন সময় ছিল, তবু হাল ছাড়োনি। এটাই জয়।' },
  },
  peace_keeper: {
    emoji: '🌙',
    title: { en: 'The Peace Keeper', bn: 'শান্তির মানুষ' },
    line: { en: 'Calm, steady and kind to yourself.', bn: 'শান্ত, স্থির, আর নিজের প্রতি যত্নশীল।' },
  },
  explorer: {
    emoji: '🧭',
    title: { en: 'The Explorer', bn: 'অভিযাত্রী' },
    line: { en: 'Trying new things, finding your path.', bn: 'নতুন কিছু চেষ্টা, নিজের পথ খোঁজা।' },
  },
};

/** Labels printed on the generated card. */
export const CARD_COPY: Record<CardLanguage, Record<string, string>> = {
  en: {
    myYear: 'MY YEAR',
    wrapped: 'Recap',
    score: 'Year score',
    role: 'I am a',
    days: 'My days',
    skill: 'New skill',
    study: 'Study',
    sports: 'Sports',
    mood: 'The vibe',
    highlight: 'Highlight',
    goal: 'Goal',
    cta: 'Make yours at',
  },
  bn: {
    myYear: 'আমার বছর',
    wrapped: 'রিক্যাপ',
    score: 'বছরের স্কোর',
    role: 'আমি',
    days: 'সারা বছর',
    skill: 'নতুন শেখা',
    study: 'পড়াশোনা',
    sports: 'খেলাধুলা',
    mood: 'বছরের মুড',
    highlight: 'সেরা মুহূর্ত',
    goal: 'লক্ষ্য',
    cta: 'তোমারটা বানাও',
  },
};

export const FOCUS_SUGGESTIONS: Record<CardLanguage, string[]> = {
  en: ['Classes & exams', 'Office 9–5', 'Building my business', 'Client projects', 'Making content', 'Family & home'],
  bn: ['ক্লাস আর পরীক্ষা', 'অফিস ৯টা-৫টা', 'নিজের ব্যবসা', 'ক্লায়েন্টের কাজ', 'কনটেন্ট বানানো', 'পরিবার আর সংসার'],
};

export const SKILL_SUGGESTIONS: Record<CardLanguage, string[]> = {
  en: ['Coding', 'Graphic design', 'Video editing', 'English speaking', 'Cooking', 'Driving'],
  bn: ['কোডিং', 'গ্রাফিক ডিজাইন', 'ভিডিও এডিটিং', 'ইংরেজিতে কথা বলা', 'রান্না', 'ড্রাইভিং'],
};

export const RATING_LABELS: Record<CardLanguage, string[]> = {
  en: ['Rough', 'Meh', 'Okay', 'Good', 'Excellent'],
  bn: ['খারাপ', 'চলে', 'মোটামুটি', 'ভালো', 'দারুণ'],
};

export const themeMeta = (theme: Theme) => THEME_OPTIONS.find((t) => t.value === theme) ?? THEME_OPTIONS[0]!;
export const roleMeta = (role: Role) => ROLE_OPTIONS.find((r) => r.value === role) ?? ROLE_OPTIONS[0]!;
export const moodMeta = (mood: Mood) => MOOD_OPTIONS.find((m) => m.value === mood) ?? MOOD_OPTIONS[0]!;
