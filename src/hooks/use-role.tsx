'use client';

import { createContext, useContext, useState, useEffect, Dispatch, SetStateAction } from 'react';

export type UserRole = 'Admin' | 'Sales' | 'Planning' | 'Production' | 'Quality' | 'Accounting';

export const ALL_ROLES: UserRole[] = ['Admin', 'Sales', 'Planning', 'Production', 'Quality', 'Accounting'];

interface RoleContextType {
  role: UserRole;
  setRole: Dispatch<SetStateAction<UserRole>>;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export const RoleProvider = ({ children }: { children: React.ReactNode }) => {
  const [role, setRole] = useState<UserRole>('Sales');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem('userRole') as UserRole | null;
    if (saved && ALL_ROLES.includes(saved)) {
      setRole(saved);
    }
  }, []);

  // Persister le rôle quand il change
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('userRole', role);
    }
  }, [role, isMounted]);

  const updateRole: Dispatch<SetStateAction<UserRole>> = (value) => {
    const newRole = typeof value === 'function' ? value(role) : value;
    setRole(newRole);
    localStorage.setItem('userRole', newRole);
  };

  return (
    <RoleContext.Provider value={{ role, setRole: updateRole }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => {
  const context = useContext(RoleContext);
  if (context === undefined) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
};
