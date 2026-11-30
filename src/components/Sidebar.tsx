'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronsLeft, ChevronsRight, X } from 'lucide-react';
import AppLogo from '@/components/ui/AppLogo';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number;
  group: string;
  active?: boolean;
}

interface SidebarProps {
  items: NavItem[];
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  workspaceLabel: string;
  workspaceSub: string;
}

function NavList({
  items,
  collapsed,
  onNavigate,
}: {
  items: NavItem[];
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const groups = Array.from(new Set(items.map((i) => i.group)));
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scrollbar-thin">
      {groups.map((group) => (
        <div key={`group-${group}`}>
          {!collapsed && (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {group}
            </p>
          )}
          <ul className="space-y-0.5">
            {items
              .filter((i) => i.group === group)
              .map((item) => (
                <li key={item.id} className="group relative">
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 active:scale-[0.98] ${
                      item.active
                        ? 'bg-primary/10 text-primary' :'text-muted-foreground hover:bg-muted hover:text-foreground'
                    } ${collapsed ? 'justify-center' : ''}`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">
                        {item.badge}
                      </span>
                    )}
                    {collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent" />
                    )}
                  </Link>
                  {collapsed && (
                    <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md bg-foreground px-2.5 py-1 text-xs font-medium text-background opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                      {item.label}
                    </span>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export default function Sidebar({
  items,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
  workspaceLabel,
  workspaceSub,
}: SidebarProps) {
  return (
    <>
      {/* Desktop */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-card transition-[width] duration-300 ease-in-out lg:flex ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div
          className={`flex h-16 items-center border-b border-border ${
            collapsed ? 'justify-center px-2' : 'gap-2.5 px-4'
          }`}
        >
          <AppLogo size={34} />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-xl font-extrabold leading-tight tracking-tight text-primary">
                BookNest
              </p>
              <p className="truncate text-[11px] leading-tight text-muted-foreground">
                {workspaceLabel}
              </p>
            </div>
          )}
        </div>

        <NavList items={items} collapsed={collapsed} />

        <div className="border-t border-border p-3">
          {!collapsed && (
            <div className="mb-3 rounded-lg bg-secondary px-3 py-2.5">
              <p className="text-xs font-semibold text-secondary-foreground">{workspaceLabel}</p>
              <p className="text-[11px] text-muted-foreground">{workspaceSub}</p>
            </div>
          )}
          <button
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-all duration-150 hover:bg-muted hover:text-foreground active:scale-95 ${
              collapsed ? 'justify-center' : ''
            }`}
          >
            {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/50 animate-fade-in" onClick={onCloseMobile} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-card shadow-2xl animate-slide-up">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <div className="flex items-center gap-2.5">
                <AppLogo size={34} />
                <span className="text-xl font-extrabold tracking-tight text-primary">
                  BookNest
                </span>
              </div>
              <button
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="rounded-lg p-2 text-muted-foreground transition-all hover:bg-muted active:scale-95"
              >
                <X size={18} />
              </button>
            </div>
            <NavList items={items} collapsed={false} onNavigate={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}