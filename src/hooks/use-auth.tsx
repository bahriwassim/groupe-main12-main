'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { User, getCurrentUser, logout as authLogout } from '@/lib/auth';
import { useRole } from './use-role';

interface AuthContextType {
    user: User | null;
    loading: boolean;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const { setRole } = useRole();
    const router = useRouter();

    useEffect(() => {
        const controller = new AbortController();

        const initAuth = async () => {
            try {
                const currentUser = await getCurrentUser();
                if (!controller.signal.aborted && currentUser) {
                    setUser(currentUser);
                    setRole(currentUser.role as any);
                }
            } catch (error: any) {
                if (error.name !== 'AbortError') {
                    console.error('Error initializing auth:', error);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        initAuth();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (controller.signal.aborted) return;

            if (session?.user) {
                const u: User = {
                    id: session.user.id,
                    email: session.user.email || '',
                    role: session.user.user_metadata?.role || 'Sales',
                    name: session.user.user_metadata?.name,
                    businessUnits: Array.isArray(session.user.user_metadata?.business_units)
                        ? session.user.user_metadata.business_units.filter((item: unknown): item is string => typeof item === 'string')
                        : [],
                };
                setUser(u);
                setRole(u.role as any);
            } else {
                setUser(null);
            }
            setLoading(false);
        });

        return () => {
            controller.abort();
            subscription.unsubscribe();
        };
    }, [setRole]);

    const handleLogout = async () => {
        await authLogout();
        setUser(null);
        router.push('/connexion');
    };

    return (
        <AuthContext.Provider value={{ user, loading, logout: handleLogout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
