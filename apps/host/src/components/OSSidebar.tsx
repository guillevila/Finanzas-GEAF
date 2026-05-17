'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart2, Building2, Receipt, LogOut } from 'lucide-react';

const navItems = [
  { href: '/financiero', label: 'Financiero', icon: BarChart2 },
  { href: '/proyectos', label: 'Proyectos', icon: Building2 },
  { href: '/facturas', label: 'Facturas', icon: Receipt },
] as const;

type OSSidebarProps = {
  onLogout: () => void;
};

export function OSSidebar({ onLogout }: OSSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="w-16 flex flex-col bg-zinc-950 border-r border-white/5 min-h-screen shrink-0">
      <div className="h-14 flex items-center justify-center border-b border-white/5">
        <div className="w-2 h-2 rounded-full bg-zinc-700" />
      </div>
      <nav className="flex-1 p-2 flex flex-col gap-1 pt-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              className={`flex items-center justify-center py-2.5 rounded-xl transition-all duration-200 ${
                active
                  ? 'bg-zinc-800/60 text-white'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/60'
              }`}
            >
              <Icon size={18} />
            </Link>
          );
        })}
      </nav>
      <div className="p-2 border-t border-white/5">
        <button
          onClick={onLogout}
          title="Salir"
          className="flex items-center justify-center py-2.5 rounded-xl w-full text-zinc-600 hover:text-zinc-400 hover:bg-zinc-900/60 transition-all duration-200"
        >
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}
