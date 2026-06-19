'use client';

import React from 'react';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useRole } from '@/hooks/use-role';
import { useAuth } from '@/hooks/use-auth';
import { NotificationCenter } from '@/components/notification-center';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface NavbarProps {
    title: string;
}

export function Navbar({ title }: NavbarProps) {
    const { role } = useRole();
    const { user, logout } = useAuth();

    return (
        <>
            {/* Desktop Navbar */}
            <header className="hidden md:flex sticky top-0 z-10 h-16 shrink-0 items-center gap-4 border-b bg-background px-4 lg:px-6 shadow-sm">
                <div className="flex min-w-0 items-center gap-2">
                    <SidebarTrigger className="-ml-1" />
                    <Separator orientation="vertical" className="h-4" />
                    <h1 className="truncate text-base font-semibold lg:text-lg">{title || 'Essoukri'}</h1>
                </div>

                <div className="ml-auto flex items-center gap-2 lg:gap-4">
                    {user && (
                        <div className="flex items-center">
                            <NotificationCenter />
                        </div>
                    )}

                    <div className="flex items-center gap-2 border-l pl-2">
                        <div className="text-right hidden xl:block mr-2">
                            <p className="text-sm font-medium leading-none">{user?.name || role}</p>
                            <p className="text-xs text-muted-foreground">{user?.email || 'user@essoukri.com'}</p>
                        </div>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Avatar className="h-8 w-8 border ring-1 ring-black/5 cursor-pointer hover:ring-2 hover:ring-primary/20 transition-all">
                                    <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user?.name || role)}&backgroundColor=random`} alt="User" />
                                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                        {(user?.name || role).charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuLabel>Mon Compte</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:text-destructive cursor-pointer">
                                    Déconnexion
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </header>

            {/* Mobile Header */}
            <header className="flex md:hidden sticky top-0 z-10 h-16 shrink-0 items-center gap-2 border-b bg-background px-3">
                <SidebarTrigger className="-ml-1" />
                <Separator orientation="vertical" className="mr-2 h-4" />
                <h1 className="min-w-0 flex-1 truncate text-sm font-semibold sm:text-base">{title || 'Essoukri'}</h1>

                {user && (
                    <div className="ml-auto">
                        <NotificationCenter />
                    </div>
                )}
            </header>
        </>
    );
}
