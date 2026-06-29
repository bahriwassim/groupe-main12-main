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

export type UserRole = 'Admin' | 'Sales' | 'Planning' | 'Production' | 'Quality' | 'Accounting';

// Définir les permissions pour chaque rôle
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
    Admin: [
        'dashboard',
        'orders',
        'products',
        'packs',
        'production',
        'calendar',
        'notifications',
        'users',
        'kiosk'
    ],
    Sales: [
        'dashboard',
        'orders',
        'products',
        'packs',
        'calendar',
        'notifications',
        'kiosk'
    ],
    Planning: [
        'dashboard',
        'orders',
        'production',
        'calendar',
        'notifications'
    ],
    Production: [
        'dashboard',
        'production',
        'notifications'
    ],
    Quality: [
        'dashboard',
        'production',
        'notifications'
    ],
    Accounting: [
        'dashboard',
        'orders',
        'notifications'
    ]
};

// Mapper les routes vers les permissions
export const ROUTE_PERMISSIONS: Record<string, string> = {
    '/dashboard': 'dashboard',
    '/orders': 'orders',
    '/orders/new': 'orders',
    '/products': 'products',
    '/packs': 'packs',
    '/production': 'production',
    '/production/production-orders': 'production',
    '/production/auto-generate': 'production',
    '/calendar': 'calendar',
    '/notifications': 'notifications',
    '/users': 'users',
    '/kiosk': 'kiosk'
};

// Vérifier si un rôle a accès à une route
export function hasRouteAccess(role: string, pathname: string): boolean {
    const userRole = role as UserRole;
    const permission = ROUTE_PERMISSIONS[pathname];
    
    // Si la route n'est pas dans le mapping, vérifier les sous-routes (ex: /orders/[id])
    if (!permission) {
        for (const [route, perm] of Object.entries(ROUTE_PERMISSIONS)) {
            if (pathname.startsWith(route)) {
                return ROLE_PERMISSIONS[userRole]?.includes(perm) ?? false;
            }
        }
        return true; // Autoriser par défaut si la route n'est pas définie
    }
    
    return ROLE_PERMISSIONS[userRole]?.includes(permission) ?? false;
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
