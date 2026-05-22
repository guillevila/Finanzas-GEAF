'use client';

import { useState, useEffect } from 'react';
import { BootScreen } from './BootScreen';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [booting, setBooting] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 2500);
    return () => clearTimeout(t);
  }, []);

  if (booting) return <BootScreen />;

  // Logout disponible globalmente vía window para módulos embebidos
  if (typeof window !== 'undefined') {
    (window as Window & { alsariLogout?: () => void }).alsariLogout = async () => {
      await supabase.auth.signOut();
      router.push('/login');
      router.refresh();
    };
  }

  return (
    <div className="min-h-screen bg-zinc-900">
      <main className="min-h-screen overflow-auto">{children}</main>
    </div>
  );
}
