import type { Language, ReportReason, SessionEndReason, Topic } from '@/shared/types/contracts';

export const LANGUAGE_OPTIONS: { value: Language; label: string; native: string; hint: string }[] = [
  { value: 'bn', label: 'Bangla', native: 'বাংলা', hint: 'বাংলায় আড্ডা দিন' },
  { value: 'en', label: 'English', native: 'English', hint: 'Practice & chat in English' },
];

export const TOPIC_OPTIONS: { value: Topic; label: string; emoji: string }[] = [
  { value: 'any', label: 'Anything', emoji: '✨' },
  { value: 'casual', label: 'Casual', emoji: '☕' },
  { value: 'study', label: 'Study', emoji: '📚' },
  { value: 'career', label: 'Career', emoji: '💼' },
  { value: 'tech', label: 'Tech', emoji: '💻' },
  { value: 'gaming', label: 'Gaming', emoji: '🎮' },
  { value: 'music', label: 'Music', emoji: '🎧' },
  { value: 'sports', label: 'Sports', emoji: '⚽' },
  { value: 'life', label: 'Life talk', emoji: '🌙' },
];

export const topicMeta = (topic: Topic) => TOPIC_OPTIONS.find((t) => t.value === topic) ?? TOPIC_OPTIONS[0]!;
export const languageMeta = (language: Language) => LANGUAGE_OPTIONS.find((l) => l.value === language)!;

export const END_REASON_COPY: Record<SessionEndReason, string> = {
  partner_left: 'Stranger has left the chat.',
  partner_disconnected: 'Stranger lost connection.',
  reported: 'Chat ended.',
};

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'abuse', label: 'Harassment or hate' },
  { value: 'sexual', label: 'Sexual content' },
  { value: 'spam', label: 'Spam or scam' },
  { value: 'underage', label: 'Seems underage' },
  { value: 'other', label: 'Something else' },
];

export const ICEBREAKERS: Record<Language, string[]> = {
  bn: ['আসসালামু আলাইকুম! কেমন আছেন?', 'কোথা থেকে বলছেন?', 'আজকের দিনটা কেমন গেল?', 'এখন কী নিয়ে ব্যস্ত?'],
  en: ['Hey! How is your day going?', 'Where are you from?', 'What are you into lately?', 'Best thing that happened this week?'],
};
