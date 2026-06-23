'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Package,
  ChefHat,
  Coffee
} from 'lucide-react';
import { getKioskData } from '@/lib/supabase-service';
import type { Order, Product, Client } from '@/lib/types';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const REFRESH_INTERVAL = 30000; // 30 seconds

export default function KioskPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    todayOrders: Order[];
    tomorrowOrders: Order[];
    products: Product[];
    clients: Client[];
  }>({
    todayOrders: [],
    tomorrowOrders: [],
    products: [],
    clients: []
  });
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const loadData = async () => {
    try {
      const kioskData = await getKioskData();
      setData(kioskData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Erreur chargement données kiosque:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const getClientName = (clientId: string) => {
    return data.clients.find(c => c.id === clientId)?.name || 'Client inconnu';
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; variant: 'default' | 'outline' | 'secondary' | 'destructive'; icon: any }> = {
      'Saisi': { label: 'Saisi', variant: 'outline', icon: Package },
      'Validé': { label: 'Validé', variant: 'secondary', icon: CheckCircle2 },
      'valide_admin': { label: 'Validé', variant: 'secondary', icon: CheckCircle2 },
      'En fabrication': { label: 'En fabrication', variant: 'default', icon: ChefHat },
      'en_fabrication': { label: 'En fabrication', variant: 'default', icon: ChefHat },
      'Terminé': { label: 'Terminé', variant: 'default', icon: CheckCircle2 },
      'termine': { label: 'Terminé', variant: 'default', icon: CheckCircle2 },
      'pret': { label: 'Prêt', variant: 'default', icon: Coffee },
      'livre': { label: 'Livré', variant: 'default', icon: Package },
      'Annulé': { label: 'Annulé', variant: 'destructive', icon: XCircle },
      'annule': { label: 'Annulé', variant: 'destructive', icon: XCircle }
    };

    const config = statusConfig[status] || { label: status, variant: 'outline', icon: Package };
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 p-4 md:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-4xl font-bold text-amber-800 flex items-center gap-3">
            <ChefHat className="h-10 w-10" />
            Tableau de Bord Production
          </h1>
          <p className="text-amber-600 mt-1">
            {format(new Date(), 'EEEE d MMMM yyyy', { locale: fr })}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Actualisé: {format(lastUpdated, 'HH:mm:ss')}</span>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-12 w-12 animate-spin text-amber-500" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Today's Orders */}
          <Card className="lg:col-span-2 border-amber-200 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Calendar className="h-6 w-6" />
                Commandes du Jour
                <Badge variant="secondary" className="ml-2 bg-white text-amber-700">
                  {data.todayOrders.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader className="sticky top-0 bg-white z-10">
                    <TableRow>
                      <TableHead>N° Commande</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead className="text-right">Heure livraison</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Articles</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.todayOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          Aucune commande pour aujourd'hui
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.todayOrders.map((order) => (
                        <TableRow key={order.id} className="hover:bg-amber-50">
                          <TableCell className="font-medium">{order.orderNumber}</TableCell>
                          <TableCell>{getClientName(order.clientId)}</TableCell>
                          <TableCell className="text-right font-mono">
                            {order.deliveryTime || '—'}
                          </TableCell>
                          <TableCell>{getStatusBadge(order.status)}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant="outline">{order.items.length}</Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Tomorrow's Orders */}
          <Card className="border-blue-200 shadow-lg">
            <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-xl">
                <Clock className="h-5 w-5" />
                Demain Matin
                <Badge variant="secondary" className="ml-2 bg-white text-blue-700">
                  {data.tomorrowOrders.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[300px]">
                <Table>
                  <TableHeader className="sticky top-0 bg-white z-10">
                    <TableRow>
                      <TableHead>N°</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead>Heure</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.tomorrowOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center py-6 text-muted-foreground">
                          Aucune commande pour demain
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.tomorrowOrders.map((order) => (
                        <TableRow key={order.id} className="hover:bg-blue-50">
                          <TableCell className="font-medium text-sm">{order.orderNumber}</TableCell>
                          <TableCell className="text-sm">{getClientName(order.clientId)}</TableCell>
                          <TableCell className="font-mono text-sm">{order.deliveryTime || '—'}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>

        </div>
      )}

      {/* Quick Stats */}
      {!loading && (
        <div className="grid gap-4 md:grid-cols-3 mt-6">
          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-amber-600">{data.todayOrders.length}</div>
              <div className="text-sm text-muted-foreground">Commandes aujourd'hui</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-blue-600">{data.tomorrowOrders.length}</div>
              <div className="text-sm text-muted-foreground">Commandes demain</div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="pt-6">
              <div className="text-3xl font-bold text-purple-600">
                {data.todayOrders.reduce((sum, o) => sum + o.items.length, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Articles à produire</div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
