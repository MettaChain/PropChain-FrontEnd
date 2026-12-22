'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  Building2, 
  Briefcase, 
  Heart, 
  History,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';

interface NavItem {
  id: string;
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  {
    id: 'home',
    name: 'Home',
    href: '/',
    icon: Home,
  },
  {
    id: 'properties',
    name: 'Properties',
    href: '/properties',
    icon: Building2,
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    href: '/dashboard',
    icon: Briefcase,
  },
  {
    id: 'watchlist',
    name: 'Watchlist',
    href: '/watchlist',
    icon: Heart,
  },
  {
    id: 'transactions',
    name: 'History',
    href: '/transactions',
    icon: History,
  },
];

export const MobileBottomNavigation: React.FC = () => {
  const pathname = usePathname();
  const isMobile = useIsMobile();

  // Issue #1075 — do not render the mobile bottom nav on desktop. The old
  // `md:hidden` class hid it visually while still shipping the DOM/bundle and
  // risking a duplicate landmark for assistive tech; skipping the render
  // entirely keeps the desktop a11y tree and JS footprint clean.
  if (!isMobile) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 md:hidden">
      <div className="border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-gray-700 dark:bg-gray-800">
        <nav
          aria-label="Primary mobile navigation"
          className="flex min-h-16 items-center justify-around px-2"
        >
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.id === 'portfolio' && pathname.startsWith('/dashboard'));

            return (
              <Link
                key={item.id}
                href={item.href}
                data-tour={item.id === 'portfolio' ? 'portfolio-link' : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 min-w-11 flex-1 touch-manipulation flex-col items-center justify-center rounded-lg px-3 py-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                )}
              >
                <item.icon
                  className={cn(
                    'w-5 h-5 mb-1 transition-transform duration-200',
                    isActive && 'scale-110',
                  )}
                />
                <span className="text-xs font-medium truncate">
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
