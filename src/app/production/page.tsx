import ProductionView from './production-view';
import { Factory } from 'lucide-react';
import { getOrders, getClients, getProducts } from '@/lib/supabase-service';

export const dynamic = 'force-dynamic';

export default async function ProductionPage() {
  // Fetch data on the server
  const [initialOrders, initialClients, initialProducts] = await Promise.all([
    getOrders(),
    getClients(),
    getProducts()
  ]);

  return (
    <div className="flex-1 space-y-6 md:space-y-8 bg-gradient-to-br from-gray-50 via-white to-gray-50/30">
      {/* En-tête avec gradient moderne */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 p-4 shadow-xl sm:p-6 lg:p-8">
        <div className="absolute inset-0 bg-grid-white/10"></div>
        <div className="relative">
          <div className="mb-3 flex items-start gap-3">
            <div className="rounded-xl bg-white/20 p-2 backdrop-blur-sm sm:p-3">
              <Factory className="h-6 w-6 text-white sm:h-8 sm:w-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Planification de la Production
              </h1>
              <p className="mt-1 text-sm text-blue-100 sm:text-base lg:text-lg">
                Gérer et organiser la production quotidienne des commandes
              </p>
            </div>
          </div>
        </div>
      </div>

      <ProductionView
        initialOrders={initialOrders}
        initialClients={initialClients}
        initialProducts={initialProducts}
      />
    </div>
  );
}
