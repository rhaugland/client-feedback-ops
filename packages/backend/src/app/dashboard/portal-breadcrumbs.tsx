'use client';

import { useSearchParams, usePathname } from 'next/navigation';

const PORTAL_LINKS = [
  { label: 'Clients', href: '/dashboard?tab=client', match: { tab: 'client' } },
  { label: 'Connectivity', href: '/dashboard/connectivity', match: { path: '/dashboard/connectivity' } },
  { label: 'Costs', href: '/dashboard?tab=costs', match: { tab: 'costs' } },
  { label: 'Changelog', href: '/dashboard?tab=activity', match: { tab: 'activity' } },
] as const;

export function PortalBreadcrumbs({ inline }: { inline?: boolean } = {}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = pathname === '/dashboard' ? searchParams.get('tab') : null;

  function isActive(link: (typeof PORTAL_LINKS)[number]) {
    if ('path' in link.match) return pathname === link.match.path;
    return currentTab === link.match.tab;
  }

  return (
    <nav
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 0,
        marginBottom: inline ? 0 : 20,
        fontSize: 13,
        fontWeight: 500,
        fontFamily: 'var(--font-heading)',
      }}
    >
      {PORTAL_LINKS.map((link, i) => {
        const active = isActive(link);
        return (
          <span key={link.label} style={{ display: 'flex', alignItems: 'center' }}>
            {i > 0 && (
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                style={{ margin: '0 6px', color: 'var(--border)', flexShrink: 0 }}
              >
                <path
                  d="M5 2.5l4.5 4.5L5 11.5"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
            <a
              href={link.href}
              className="no-underline transition-all"
              style={{
                color: active ? 'var(--accent)' : 'var(--text-muted)',
                borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                paddingBottom: 2,
              }}
            >
              {link.label}
            </a>
          </span>
        );
      })}
    </nav>
  );
}
