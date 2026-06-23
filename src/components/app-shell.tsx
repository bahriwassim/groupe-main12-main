'use client'

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from '@/components/ui/sidebar';
import { useRole } from '@/hooks/use-role';
import { LayoutDashboard, ShoppingCart, UtensilsCrossed, Calendar, Factory, Package, PackageOpen, Users, Bell, Sparkles, MonitorPlay } from 'lucide-react';
import { Logo } from '@/components/logo';
import { Navbar } from '@/components/navbar';

const navItems = [
  {
    href: '/dashboard',
    label: 'Tableau de bord',
    icon: LayoutDashboard,
    roles: ['Admin', 'Sales', 'Planning', 'Accounting'],
    description: 'Vue d\'ensemble de l\'activité'
  },
  {
    href: '/users',
    label: 'Utilisateurs',
    icon: Users,
    roles: ['Admin'],
    description: 'Suivi des connexions et de l activité utilisateur'
  },
  {
    href: '/notifications',
    label: 'Notifications',
    icon: Bell,
    roles: ['Admin', 'Sales', 'Planning', 'Production', 'Quality', 'Accounting'],
    description: 'Centre de notifications du backoffice'
  },
  {
    href: '/products',
    label: 'Produits',
    icon: Package,
    roles: ['Admin', 'Sales', 'Planning'],
    description: 'Gestion du catalogue produits'
  },
  {
    href: '/packs',
    label: 'Packs',
    icon: PackageOpen,
    roles: ['Admin'],
    description: 'Gestion des packs de produits'
  },
  {
    href: '/orders',
    label: 'Commandes',
    icon: ShoppingCart,
    roles: ['Admin', 'Sales', 'Planning', 'Accounting'],
    description: 'Suivi des commandes clients'
  },
  {
    href: '/calendar',
    label: 'Calendrier',
    icon: Calendar,
    roles: ['Admin', 'Sales', 'Planning', 'Production', 'Quality'],
    description: 'Planning et organisation'
  },
  {
    href: '/production',
    label: 'Production',
    icon: UtensilsCrossed,
    roles: ['Admin', 'Planning', 'Production', 'Quality'],
    description: 'Gestion de la production'
  },
  {
    href: '/production/production-orders',
    label: 'Ordres de Fabrication',
    icon: Factory,
    roles: ['Admin', 'Planning', 'Production', 'Quality'],
    description: 'Suivi des ordres de fabrication'
  },
  {
    href: '/production/auto-generate',
    label: 'Génération Auto.',
    icon: Sparkles,
    roles: ['Admin', 'Planning', 'Production'],
    description: 'Génération automatique des OF'
  },
  {
    href: '/kiosk',
    label: 'Kiosque',
    icon: MonitorPlay,
    roles: ['Admin', 'Planning', 'Production', 'Quality'],
    description: 'Affichage production'
  },
];

export function AppShell({ children, title }: { children: React.ReactNode, title: string }) {
  const { role } = useRole();
  const pathname = usePathname();

  const isPublicPage = ['/', '/connexion', '/login', '/register', '/reset-password'].includes(pathname);

  if (isPublicPage) {
    return <>{children}</>;
  }

  const filteredNavItems = navItems.filter(item => item.roles.includes(role));

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon" className="border-r border-border">
        <SidebarHeader>
          <div className="flex items-center justify-center py-4 transition-all duration-300">
            <Logo variant="small" className="mx-auto" />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu className="gap-1 px-2">
            {filteredNavItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} prefetch={false}>
                  <SidebarMenuButton
                    isActive={pathname === item.href}
                    tooltip={item.label}
                    className="h-10 transition-colors duration-200"
                  >
                    <item.icon />
                    <span className="font-medium">{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="min-w-0 bg-muted/10">
        <Navbar title={title} />

        <main className="flex-1 min-w-0 overflow-x-hidden p-3 sm:p-4 md:p-6 space-y-4">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
