import type { Metadata } from 'next';
import { RecapCreateView } from '@/modules/recap/views/recap-create-view';

export const metadata: Metadata = {
  title: 'Year Recap',
  description: 'Answer a few quick questions and get a shareable card of your year.',
};

export default function RecapPage() {
  return <RecapCreateView />;
}
