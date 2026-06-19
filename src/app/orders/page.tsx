import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import OrderList from './order-list';
import { getOrders, getClients } from '@/lib/supabase-service';

export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  // Fetch data on the server
  const [initialOrders, initialClients] = await Promise.all([
    getOrders(),
    getClients()
  ]);

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Bons de Commande</h1>
        <Link href="/orders/new">
          <Button className="w-full sm:w-auto text-sm">
            <PlusCircle className="mr-2 h-4 w-4" />
            <span className="hidden xs:inline">Nouveau Bon de Commande</span>
            <span className="xs:hidden">Nouvelle Commande</span>
          </Button>
        </Link>
      </div>
      <OrderList initialOrders={initialOrders} initialClients={initialClients} />
    </div>
  );
}
