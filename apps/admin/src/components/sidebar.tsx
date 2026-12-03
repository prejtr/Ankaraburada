'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { NavItem } from './nav';

export function SidebarLinks({
  groups,
  counts,
}: {
  groups: { title: string; items: NavItem[] }[];
  counts: Record<string, number>;
}) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-5" aria-label="Panel menüsü">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-xs font-semibold tracking-wide text-muted uppercase">{g.title}</p>
          <ul className="mt-1 flex flex-col">
            {g.items.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              const count = item.countKey ? (counts[item.countKey] ?? 0) : 0;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                      active ? 'bg-primary text-primary-foreground' : 'hover:bg-background'
                    }`}
                  >
                    {item.label}
                    {count > 0 ? (
                      <span
                        className={`rounded-full px-2 text-xs font-bold ${active ? 'bg-white/25' : 'bg-accent/30'}`}
                      >
                        {count}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
