'use client';

import { useState, useEffect } from 'react';
import { BootScreen } from './BootScreen';
import { OSSidebar } from './OSSidebar';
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

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  if (booting) return <BootScreen />;

  return (
    <div className="min-h-screen bg-zinc-950">
      <OSSidebar onLogout={handleLogout} />
      <main className="ml-16 min-h-screen overflow-auto">{children}</main>
    </div>
  );
}
