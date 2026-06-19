'use client';

import { useState } from 'react';
import Link from 'next/link';
import { X, Bell, BellRing } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNotifications } from '@/hooks/use-notifications';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';

export function NotificationCenter() {
  const { notifications, removeNotification, clearAll, unreadCount, markAsRead, addNotification } = useNotifications();
  const [open, setOpen] = useState(false);

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'bg-green-50/50 border-green-200 text-green-800';
      case 'warning':
        return 'bg-orange-50/50 border-orange-200 text-orange-800';
      case 'error':
        return 'bg-red-50/50 border-red-200 text-red-800';
      case 'info':
      default:
        return 'bg-blue-50/50 border-blue-200 text-blue-800';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return '✅';
      case 'warning':
        return '⚠️';
      case 'error':
        return '❌';
      case 'info':
      default:
        return '📋';
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          {notifications.length > 0 ? (
            <BellRing className="h-5 w-5 text-primary animate-pulse" />
          ) : (
            <Bell className="h-5 w-5 text-muted-foreground" />
          )}
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center border-2 border-background">
              {unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(20rem,calc(100vw-1rem))] p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b bg-muted/30">
          <div className="flex min-w-0 items-center gap-2">
            <h4 className="font-semibold text-sm">Notifications</h4>
            {notifications.length > 0 && (
              <Badge variant="secondary" className="h-5 text-[10px] px-1.5 rounded-full">{notifications.length}</Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-1">
            {process.env.NODE_ENV === 'development' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  addNotification({
                    title: "Test de notification",
                    message: "Ceci est un message de test manuel pour vérifier l'interface.",
                    type: "info"
                  });
                }}
                className="text-[10px] h-7 px-1.5 text-muted-foreground hover:text-primary"
              >
                Test
              </Button>
            )}
            {notifications.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAll}
                className="text-xs h-7 px-2 hover:bg-destructive/10 hover:text-destructive"
              >
                Tout effacer
              </Button>
            )}
            <Link href="/notifications" onClick={() => setOpen(false)}>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-7 px-2"
              >
                Voir tout
              </Button>
            </Link>
          </div>
        </div>

        <ScrollArea className="h-[300px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground p-4">
              <Bell className="w-10 h-10 mb-3 opacity-20" />
              <p className="text-sm">Aucune notification</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => markAsRead(notification.id)}
                  className={`p-3 border-b last:border-b-0 transition-colors hover:bg-muted/30 cursor-pointer ${notification.isRead ? 'opacity-70' : 'bg-muted/10'
                    } ${getNotificationColor(notification.type)}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-base shrink-0 mt-0.5">
                      {getNotificationIcon(notification.type)}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-sm leading-none ${notification.isRead ? 'font-normal' : 'font-bold'
                            }`}
                        >
                          {notification.title}
                        </p>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeNotification(notification.id);
                          }}
                          className="text-muted-foreground hover:text-foreground shrink-0"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <p
                        className={`text-xs text-muted-foreground/80 line-clamp-2 ${notification.isRead ? 'font-normal' : 'font-medium'
                          }`}
                      >
                        {notification.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {notification.timestamp.toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
