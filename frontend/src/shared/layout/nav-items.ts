import { Home, MessageCircle, Mic, Sparkles, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: '/' | '/chat' | '/call' | '/recap';
  label: string;
  short: string;
  icon: LucideIcon;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Dashboard', short: 'Home', icon: Home },
  { href: '/chat', label: 'Text Stranger', short: 'Chat', icon: MessageCircle },
  { href: '/call', label: 'Voice Stranger', short: 'Voice', icon: Mic },
  { href: '/recap', label: 'Year Recap', short: 'Recap', icon: Sparkles, badge: 'New' },
];
