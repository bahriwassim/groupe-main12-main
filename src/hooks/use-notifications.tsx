'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import { NotificationService, NotificationData } from '@/lib/notification-service';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  timestamp: Date;
  autoClose?: boolean;
  entityType?: 'order' | 'production_order';
  entityId?: string;
  notificationType?: NotificationData['type'];
  isRead?: boolean;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
  markAsRead: (id: string) => void;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Use refs to prevent stale closures and memory leaks
  const mountedRef = useRef(true);
  const cleanupRef = useRef<(() => void) | null>(null);

  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp'>) => {
    const newNotification: Notification = {
      ...notification,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: new Date(),
    };

    setNotifications(prev => [newNotification, ...prev]);

    if (notification.autoClose !== false) {
      setTimeout(() => {
        removeNotification(newNotification.id);
      }, 5000);
    }
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
    NotificationService.dismissNotification(id).catch(console.error);
  };

  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, isRead: true } : n)
    );
    NotificationService.markAsRead(id).catch(console.error);
  };

  const clearAll = () => {
    setNotifications([]);
    NotificationService.markAllAsRead().catch(console.error);
  };

  const refreshNotifications = async () => {
    if (!mountedRef.current) return;
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      const [dbNotifications, count] = await Promise.all([
        NotificationService.getAllNotifications(),
        NotificationService.getUnreadCount(),
      ]);

      if (!mountedRef.current) return;

      setUnreadCount(count);

      const localNotifications: Notification[] = dbNotifications.map(dbNotif => ({
        id: dbNotif.id,
        title: dbNotif.title,
        message: dbNotif.message,
        type: dbNotif.severity === 'warning' ? 'warning' :
          dbNotif.severity === 'error' ? 'error' :
            dbNotif.severity === 'success' ? 'success' : 'info',
        timestamp: dbNotif.createdAt,
        autoClose: dbNotif.type !== 'deadline_alert' && dbNotif.severity !== 'warning',
        entityType: dbNotif.entityType,
        entityId: dbNotif.entityId,
        notificationType: dbNotif.type,
        isRead: dbNotif.isRead,
      }));

      setNotifications(localNotifications);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  // Initial load
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    refreshNotifications();
  }, [user]);

  // Realtime subscription with proper cleanup (MEMORY LEAK FIX)
  useEffect(() => {
    if (!user) {
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
      return;
    }

    // Cleanup previous subscription
    if (cleanupRef.current) {
      console.log('🧹 Cleaning up previous notification subscription');
      cleanupRef.current();
      cleanupRef.current = null;
    }

    console.log('🔔 Setting up notification subscription');
    const unsubscribe = NotificationService.subscribeToNotifications((dbNotif, event) => {
      if (!mountedRef.current) {
        console.log('⚠️ Notification received but component unmounted, ignoring');
        return;
      }

      console.log(`🔔 Notification event: ${event} - ${dbNotif.title}`);

      if (event === 'INSERT') {
        const notification: Notification = {
          id: dbNotif.id,
          title: dbNotif.title,
          message: dbNotif.message,
          type: dbNotif.severity === 'warning' ? 'warning' :
            dbNotif.severity === 'error' ? 'error' :
              dbNotif.severity === 'success' ? 'success' : 'info',
          timestamp: dbNotif.createdAt,
          autoClose: dbNotif.type !== 'deadline_alert' && dbNotif.severity !== 'warning',
          entityType: dbNotif.entityType,
          entityId: dbNotif.entityId,
          notificationType: dbNotif.type,
          isRead: dbNotif.isRead,
        };

        setNotifications(prev => {
          if (prev.some(n => n.id === notification.id)) return prev;
          return [notification, ...prev];
        });
        setUnreadCount(prev => prev + 1);

        toast({
          title: dbNotif.title,
          description: dbNotif.message,
          variant: dbNotif.severity === 'error' ? 'destructive' : 'default',
        });

        // Play sound for important notifications
        if (dbNotif.type === 'deadline_alert' || dbNotif.severity === 'warning' || dbNotif.severity === 'error') {
          try {
            const audio = new Audio('/notification-sound.mp3');
            audio.play().catch(() => {});
          } catch (e) {}
        }
      } else if (event === 'UPDATE') {
        setNotifications(prev =>
          prev.map(n => n.id === dbNotif.id ? { ...n, isRead: dbNotif.isRead } : n)
            .filter(n => !dbNotif.isDismissed)
        );
        
        NotificationService.getUnreadCount()
          .then(count => mountedRef.current && setUnreadCount(count))
          .catch(console.error);
      }
    });

    cleanupRef.current = unsubscribe;

    return () => {
      console.log('🧹 Notification subscription cleanup on unmount');
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
    };
  }, [toast, user]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      console.log('🧹 NotificationProvider unmounting');
      mountedRef.current = false;
      if (cleanupRef.current) {
        cleanupRef.current();
      }
    };
  }, []);

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      addNotification,
      removeNotification,
      clearAll,
      markAsRead,
      refreshNotifications,
    }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
