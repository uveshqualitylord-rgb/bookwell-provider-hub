import React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Search,
  UserCircle2,
  Star,
  Inbox,
  Clock3,
  Briefcase,
  LineChart,
  Users,
  ShieldCheck,
  ListChecks,
  Layers,
  ClipboardList,
  MessageCircle,
  Tag,
  Undo2,
  MessageSquareWarning,
} from 'lucide-react';
import type { NavItem } from '@/components/Sidebar';

export function customerNav(activeId: string): NavItem[] {
  const base: NavItem[] = [
    { id: 'c-overview', label: 'Overview', href: '/customer-dashboard', icon: <LayoutDashboard size={18} />, group: 'My BookNest' },
    { id: 'c-bookings', label: 'My bookings', href: '/customer-dashboard/bookings', icon: <CalendarDays size={18} />, group: 'My BookNest' },
    { id: 'c-messages', label: 'Messages', href: '/customer-dashboard/messages', icon: <MessageCircle size={18} />, group: 'My BookNest' },
    { id: 'c-reviews', label: 'Reviews to write', href: '/customer-dashboard/reviews', icon: <Star size={18} />, group: 'My BookNest' },
    { id: 'c-profile', label: 'Profile', href: '/customer-dashboard/profile', icon: <UserCircle2 size={18} />, group: 'My BookNest' },
    { id: 'c-discover', label: 'Discover services', href: '/service-discovery', icon: <Search size={18} />, group: 'Explore' },
  ];
  return base.map((i) => ({ ...i, active: i.id === activeId }));
}

export function providerNav(activeId: string, providerCode?: string): NavItem[] {
  const base: NavItem[] = [
    { id: 'p-today', label: 'Today', href: '/provider-dashboard', icon: <LayoutDashboard size={18} />, group: 'Operations' },
    { id: 'p-requests', label: 'Requests', href: '/provider-dashboard/requests', icon: <Inbox size={18} />, group: 'Operations' },
    { id: 'p-calendar', label: 'Calendar', href: '/provider-dashboard/calendar', icon: <CalendarDays size={18} />, group: 'Operations' },
    { id: 'p-messages', label: 'Messages', href: '/provider-dashboard/messages', icon: <MessageCircle size={18} />, group: 'Operations' },
    { id: 'p-complaints', label: 'Complaints', href: '/provider-dashboard/complaints', icon: <MessageSquareWarning size={18} />, group: 'Operations' },
    { id: 'p-availability', label: 'Availability', href: '/provider-dashboard/availability', icon: <Clock3 size={18} />, group: 'Manage' },
    { id: 'p-services', label: 'My services', href: '/provider-dashboard/services', icon: <Briefcase size={18} />, group: 'Manage' },
    { id: 'p-earnings', label: 'Earnings', href: '/provider-dashboard/earnings', icon: <LineChart size={18} />, group: 'Manage' },
    { id: 'p-public', label: 'Public listing', href: providerCode ? `/providers/${providerCode}` : '/service-discovery', icon: <Search size={18} />, group: 'Explore' },
  ];
  return base.map((i) => ({ ...i, active: i.id === activeId }));
}

export function adminNav(activeId: string): NavItem[] {
  const base: NavItem[] = [
    { id: 'a-overview', label: 'Platform overview', href: '/admin-dashboard', icon: <LayoutDashboard size={18} />, group: 'Monitor' },
    { id: 'a-bookings', label: 'All appointments', href: '/admin-dashboard/bookings', icon: <ClipboardList size={18} />, group: 'Monitor' },
    { id: 'a-messages', label: 'Messages', href: '/admin-dashboard/messages', icon: <MessageCircle size={18} />, group: 'Monitor' },
    { id: 'a-refunds', label: 'Refunds & complaints', href: '/admin-dashboard/refunds', icon: <Undo2 size={18} />, group: 'Monitor' },
    { id: 'a-approvals', label: 'Provider approvals', href: '/admin-dashboard/approvals', icon: <ShieldCheck size={18} />, group: 'Moderate' },
    { id: 'a-users', label: 'Users', href: '/admin-dashboard/users', icon: <Users size={18} />, group: 'Moderate' },
    { id: 'a-services', label: 'Services', href: '/admin-dashboard/services', icon: <Layers size={18} />, group: 'Moderate' },
    { id: 'a-promo', label: 'Promo codes', href: '/admin-dashboard/promo-codes', icon: <Tag size={18} />, group: 'Moderate' },
    { id: 'a-audit', label: 'Audit log', href: '/admin-dashboard/audit-log', icon: <ListChecks size={18} />, group: 'System' },
  ];
  return base.map((i) => ({ ...i, active: i.id === activeId }));
}