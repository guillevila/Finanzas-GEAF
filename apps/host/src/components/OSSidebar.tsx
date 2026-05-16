'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart2, Building2, Receipt } from 'lucide-react';

const navItems = [
  { href: '/financiero', label: 'Financiero', icon: BarChart2 },
  { href: '/proyectos', label: 'Proyectos', icon: Building2 },
  { href: '/facturas', label: 'Facturas', icon: Receipt },
] as const;

export function OSSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-16 lg:w-56 flex flex-col bg-zinc-950 border-r border-white/5 min-h-screen shrink-0">
      <div className="h-14 flex items-center px-4 border-b border-white/5">
        <span className="text-[9px] font-black uppercase tracking-[0.3em] text-zinc-600 hidden lg:block">
          Alsari Capital OS
        </span>
      </div>
      <nav className="flex-1 p-2 flex flex-col gap-1 pt-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                active
                  ? 'bg-zinc-800/60 text-white'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
              }`}
            >
              <Icon size={18} className="shrink-0" />
              <span className="text-sm font-medium hidden lg:block">{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
