'use client';

import { memo, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Factory, 
  Eye,
  Calendar
} from 'lucide-react';
import Link from 'next/link';

import type { ProductionOrder } from '@/lib/supabase-service';

const statusConfig = {
  validation_production: { label: 'En attente validation production', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  production_validee: { label: 'Production validée', color: 'bg-blue-100 text-blue-800', icon: CheckCircle },
  validation_qualite: { label: 'En attente validation hygiène', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  qualite_validee: { label: 'Approuvé (hygiène)', color: 'bg-green-100 text-green-800', icon: CheckCircle },
  non_conforme: { label: 'Non conforme', color: 'bg-red-100 text-red-800', icon: AlertCircle },
  en_fabrication: { label: 'En production', color: 'bg-orange-100 text-orange-800', icon: Factory },
  termine: { label: 'Terminé', color: 'bg-green-100 text-green-800', icon: CheckCircle },
  annule: { label: 'Annulé', color: 'bg-gray-100 text-gray-800', icon: AlertCircle },
  cree: { label: 'Créé', color: 'bg-gray-100 text-gray-800', icon: Clock }
} as const;

const priorityConfig = {
  low: { label: 'Basse', color: 'bg-gray-100 text-gray-800' },
  normal: { label: 'Normale', color: 'bg-blue-100 text-blue-800' },
  high: { label: 'Haute', color: 'bg-orange-100 text-orange-800' },
  urgent: { label: 'Urgente', color: 'bg-red-100 text-red-800' }
} as const;

interface ProductionOrderCardProps {
  order: ProductionOrder;
}

const statusProgress: Record<string, number> = {
  cree: 0,
  validation_production: 10,
  production_validee: 20,
  validation_qualite: 40,
  qualite_validee: 60,
  non_conforme: 40,
  en_fabrication: 80,
  production_terminee: 90,
  termine: 100,
  annule: 0
};

// Memoize individual product items to prevent re-renders
const ProductItem = memo(({ item }: { 
  item: { 
    id: string; 
    productName?: string; 
    productId: string; 
    notes?: string; 
    quantity?: number; 
    unit?: string; 
  } 
}) => (
  <div className="flex items-center gap-3 p-2 border rounded-lg">
    <div className="flex-1 min-w-0">
      <h5 className="font-medium text-sm truncate">{item.productName || 'Produit'}</h5>
      <p className="text-xs text-muted-foreground">ID: {item.productId}</p>
      {item.notes && (
        <p className="text-xs text-muted-foreground italic truncate">{item.notes}</p>
      )}
    </div>
    <div className="text-right">
      <div className="text-lg font-bold text-primary">{item.quantity ?? 0}</div>
      <div className="text-xs text-muted-foreground">{item.unit || ''}</div>
    </div>
  </div>
));

ProductItem.displayName = 'ProductItem';

export const ProductionOrderCard = memo(function ProductionOrderCard({ order }: ProductionOrderCardProps) {
  // Memoize expensive calculations
  const statusInfo = useMemo(() => {
    return statusConfig[order.status as keyof typeof statusConfig] || statusConfig.cree;
  }, [order.status]);

  const priorityInfo = useMemo(() => {
    return priorityConfig[order.priority as keyof typeof priorityConfig] || priorityConfig.normal;
  }, [order.priority]);

  const progress = useMemo(() => {
    return statusProgress[order.status] ?? 0;
  }, [order.status]);

  const totalUnits = useMemo(() => {
    return order.items.reduce((sum, item) => sum + (item.quantity ?? 0), 0);
  }, [order.items]);

  const bcOrigins = useMemo(() => {
    return order.bcOrigins || [];
  }, [order.bcOrigins]);

  const bcText = useMemo(() => {
    if (bcOrigins.length === 1) {
      return `BC: ${bcOrigins[0]?.orderNumber || '—'}`;
    }
    return `${bcOrigins.length} BC liées`;
  }, [bcOrigins]);

  const productItems = useMemo(() => {
    return order.items.slice(0, 3).map((item) => (
      <ProductItem key={item.id} item={item} />
    ));
  }, [order.items]);

  const hasMoreProducts = order.items.length > 3;

  return (
    <Card className="hover:shadow-md transition-shadow duration-150">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              {statusInfo.icon && <statusInfo.icon className="h-4 w-4 flex-shrink-0" />}
              <span className="truncate">{order.orderNumber}</span>
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1 truncate">
              {bcText} • {order.laboratory}
            </p>
            {bcOrigins.length > 1 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {bcOrigins.map((bc, index) => (
                  <Badge key={index} variant="outline" className="text-xs truncate max-w-[100px]">
                    {bc?.orderNumber || '—'}
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end sm:flex-shrink-0">
            <Badge className={`${priorityInfo.color} whitespace-nowrap`}>
              Priorité {priorityInfo.label}
            </Badge>
            <Badge className={`${statusInfo.color} whitespace-nowrap`}>
              {statusInfo.label}
            </Badge>
          </div>
        </div>
        
        {/* Barre de progression */}
        <div className="mt-3 space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Progression</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-1.5" />
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Produits avec photos */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-muted-foreground">
            Produits à fabriquer ({order.items.length})
          </h4>
          <div className="space-y-3">
            {productItems}
            {hasMoreProducts && (
              <div className="text-center py-2 text-xs text-muted-foreground border-t">
                +{order.items.length - 3} autre(s) produit(s)
              </div>
            )}
          </div>
        </div>

        {/* Informations supplémentaires */}
        <div className="mt-4 grid grid-cols-1 gap-3 border-t pt-4 text-xs text-muted-foreground sm:grid-cols-2 sm:gap-4">
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">
              {order.createdAt.toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
              })}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Factory className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">{totalUnits} unités</span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 pt-4 border-t">
          <Link href={`/production/production-orders/${order.id}`} prefetch={true}>
            <Button className="w-full" size="sm">
              <Eye className="mr-2 h-4 w-4" />
              Voir les détails
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
});
