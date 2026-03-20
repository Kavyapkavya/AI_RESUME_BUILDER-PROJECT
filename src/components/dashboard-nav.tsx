'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase, FileText, LayoutDashboard, MessageCircle, TrendingUp, MessageSquareQuote } from 'lucide-react';

import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';

export function DashboardNav() {
  const pathname = usePathname();

  const navItems = [
    {
      href: '/dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard />,
    },
    {
      href: '/dashboard/resume-builder',
      label: 'Resume Builder',
      icon: <FileText />,
    },
    {
      href: '/dashboard/job-recommender',
      label: 'Job Recommender',
      icon: <Briefcase />,
    },
    {
      href: '/dashboard/mock-interviews',
      label: 'Mock Interviews',
      icon: <MessageCircle />,
    },
    {
      href: '/dashboard/upskilling-suggestions',
      label: 'Upskilling',
      icon: <TrendingUp />,
    },
    {
      href: '/dashboard/resume-feedback',
      label: 'Resume Feedback',
      icon: <MessageSquareQuote />,
    },
  ];

  return (
    <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.href}>
          <SidebarMenuButton asChild isActive={pathname.startsWith(item.href)} tooltip={item.label}>
            <Link href={item.href} prefetch={true}>
              {item.icon}
              <span>{item.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
