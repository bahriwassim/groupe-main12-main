'use client';

import { Bell, BellRing, CheckCheck, Trash2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNotifications } from '@/hooks/use-notifications';

function getNotificationColor(type: string) {
  switch (type) {
    case 'success':
      return 'bg-green-50/60 border-green-200 text-green-800';
    case 'warning':
      return 'bg-orange-50/60 border-orange-200 text-orange-800';
    case 'error':
      return 'bg-red-50/60 border-red-200 text-red-800';
    case 'info':
    default:
      return 'bg-blue-50/60 border-blue-200 text-blue-800';
  }
}

function getNotificationIcon(type: string) {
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
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    clearAll,
    markAsRead,
    removeNotification,
    refreshNotifications,
  } = useNotifications();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Consultez toutes les notifications du backoffice en un seul endroit.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => refreshNotifications()}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Actualiser
          </Button>
          <Button variant="outline" onClick={clearAll} disabled={notifications.length === 0}>
            <CheckCheck className="mr-2 h-4 w-4" />
            Tout marquer comme lu
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Bell className="h-4 w-4" />
              Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{notifications.length}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <BellRing className="h-4 w-4" />
              Non lues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{unreadCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <CheckCheck className="h-4 w-4" />
              Lues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{Math.max(0, notifications.length - unreadCount)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Centre de notifications</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {notifications.length === 0 ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center text-muted-foreground">
              <Bell className="mb-3 h-10 w-10 opacity-20" />
              <p className="text-sm">Aucune notification pour le moment.</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className={`rounded-xl border p-4 transition-colors ${notification.isRead ? 'opacity-80' : ''} ${getNotificationColor(notification.type)}`}
              >
                <div className="flex items-start gap-3">
                  <div className="pt-0.5 text-base">{getNotificationIcon(notification.type)}</div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`text-sm ${notification.isRead ? 'font-medium' : 'font-bold'}`}>
                        {notification.title}
                      </p>
                      {!notification.isRead && <Badge>Nouvelle</Badge>}
                    </div>
                    <p className="text-sm">{notification.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatTime(notification.timestamp)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {!notification.isRead && (
                      <Button size="sm" variant="outline" onClick={() => markAsRead(notification.id)}>
                        Lire
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => removeNotification(notification.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
