import { AppShell } from '@/shared/layout/app-shell';
import { RealtimeProvider } from '@/shared/providers/realtime-provider';

export default function DashboardLayout({ children }: LayoutProps<'/'>) {
  return (
    <RealtimeProvider>
      <AppShell>{children}</AppShell>
    </RealtimeProvider>
  );
}
