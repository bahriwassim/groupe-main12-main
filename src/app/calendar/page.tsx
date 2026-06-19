import CalendarView from './calendar-view';
import { getOrders, getClients, getProducts } from '@/lib/supabase-service';

export const dynamic = 'force-dynamic';

export default async function CalendarPage() {
  // Fetch data on the server
  const [initialOrders, initialClients, initialProducts] = await Promise.all([
    getOrders(),
    getClients(),
    getProducts()
  ]);

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Calendrier des Commandes</h1>
      </div>
      <CalendarView
        initialOrders={initialOrders}
        initialClients={initialClients}
        initialProducts={initialProducts}
      />
    </div>
  );
}
