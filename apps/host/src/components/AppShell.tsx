'use client';

import { useState, useEffect } from 'react';
import { BootScreen } from './BootScreen';
import { OSSidebar } from './OSSidebar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 2500);
    return () => clearTimeout(t);
  }, []);

  if (booting) return <BootScreen />;

  return (
    <div className="flex min-h-screen bg-zinc-950">
      <OSSidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
