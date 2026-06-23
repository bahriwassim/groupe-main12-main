import { supabase } from './supabase';

export interface User {
    id: string;
    email: string;
    role: string;
    name?: string;
    businessUnits?: string[];
    sipa?: boolean;
    std?: boolean;
    space?: boolean;
    superb?: boolean;
    leGourmet?: boolean;
}

export const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) throw error;

    try {
        await fetch('/api/auth/log-login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
        });
    } catch (loggingError) {
        console.error('Impossible de journaliser la connexion:', loggingError);
    }

    return data.user;
};

export const signUp = async (email: string, password: string, name: string, role: string) => {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                name,
                role,
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
    });

    if (error) throw error;
    return data.user;
};

export const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
};

export const getCurrentUser = async (): Promise<User | null> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    return {
        id: user.id,
        email: user.email || '',
        role: (user.user_metadata?.role as string) || 'Sales',
        name: user.user_metadata?.name || user.email?.split('@')[0],
        businessUnits: Array.isArray(user.user_metadata?.business_units)
            ? user.user_metadata.business_units.filter((item: unknown): item is string => typeof item === 'string')
            : [],
    };
};
