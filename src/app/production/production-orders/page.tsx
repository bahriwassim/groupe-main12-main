'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Search,
  Filter,
  Plus,
  Factory,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Eye,
  List,
  Grid3X3
} from 'lucide-react';
import Link from 'next/link';
import { ProductionOrderCard } from '@/components/production-order-card';
import {
  getProductionOrders,
  getProductionStatistics,
  type ProductionOrder
} from '@/lib/supabase-service';
import { supabase } from '@/lib/supabase';
import { Preloader, usePreloader } from '@/components/preloader';
import { format } from 'date-fns';

const statusConfig: Record<string, { label: string; color: string; progress: number }> = {
  cree: { label: 'A lancer', color: 'bg-slate-100 text-slate-800', progress: 5 },
  validation_production: { label: 'Validation production', color: 'bg-amber-100 text-amber-800', progress: 20 },
  production_validee: { label: 'Production validee', color: 'bg-blue-100 text-blue-800', progress: 35 },
  validation_qualite: { label: 'Validation qualite', color: 'bg-violet-100 text-violet-800', progress: 55 },
  qualite_validee: { label: 'Qualite validee', color: 'bg-sky-100 text-sky-800', progress: 70 },
  en_fabrication: { label: 'En fabrication', color: 'bg-orange-100 text-orange-800', progress: 80 },
  production_terminee: { label: 'Production terminee', color: 'bg-emerald-100 text-emerald-800', progress: 90 },
  non_conforme: { label: 'Non conforme', color: 'bg-red-100 text-red-800', progress: 45 },
  termine: { label: 'Termine', color: 'bg-green-100 text-green-800', progress: 100 },
  annule: { label: 'Annule', color: 'bg-zinc-100 text-zinc-700', progress: 0 }
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  urgent: { label: 'Urgente', color: 'bg-red-100 text-red-800' },
  high: { label: 'Haute', color: 'bg-orange-100 text-orange-800' },
  normal: { label: 'Normale', color: 'bg-blue-100 text-blue-800' },
  low: { label: 'Basse', color: 'bg-slate-100 text-slate-800' }
};

export default function ProductionOrdersPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [laboratoryFilter, setLaboratoryFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('list');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [productionOrders, setProductionOrders] = useState<ProductionOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const { progress, completeLoading } = usePreloader(loading);

  const loadData = async () => {
    try {
      const orders = await getProductionOrders();
      setProductionOrders(orders);
      completeLoading();
    } catch (error) {
      console.error('Erreur lors du chargement des ordres de production:', error);
    } finally {
      setTimeout(() => setLoading(false), 200);
    }
  };

  useEffect(() => {
    loadData();

    // Realtime refresh on INSERT/UPDATE
    const channel = supabase
      .channel('production_orders_page_sync')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'production_orders' }, () => {
        loadData();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'production_orders' }, () => {
        loadData();
      })
      .subscribe();

    // Auto-refresh toutes les 30 secondes
    const interval = setInterval(() => {
      loadData();
    }, 30000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [completeLoading]);

  const statistics = getProductionStatistics(productionOrders);

  // Filtrage des ordres
  const filteredOrders = useMemo(() => {
    return productionOrders.filter((order) => {
      const matchesSearch = searchTerm === '' ||
        order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (Array.isArray(order.bcOrigins) && order.bcOrigins.some(o => o.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()))) ||
        order.laboratory.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || order.status === (statusFilter as any);
      const matchesPriority = priorityFilter === 'all' || order.priority === priorityFilter as any;
      const matchesLaboratory = laboratoryFilter === 'all' || order.laboratory === laboratoryFilter;

      const matchesStage = stageFilter === 'all' || order.status === stageFilter;

      return matchesSearch && matchesStatus && matchesPriority && matchesLaboratory && matchesStage;
    });
  }, [searchTerm, statusFilter, priorityFilter, laboratoryFilter, productionOrders, stageFilter]);

  const stageCounts = useMemo(() => ({
    all: productionOrders.length,
    cree: productionOrders.filter((o) => o.status === 'cree').length,
    validation_production: productionOrders.filter((o) => o.status === 'validation_production').length,
    production_validee: productionOrders.filter((o) => o.status === 'production_validee').length,
    validation_qualite: productionOrders.filter((o) => o.status === 'validation_qualite').length,
    en_fabrication: productionOrders.filter((o) => o.status === 'en_fabrication').length,
    production_terminee: productionOrders.filter((o) => o.status === 'production_terminee').length,
    termine: productionOrders.filter((o) => o.status === 'termine').length,
    non_conforme: productionOrders.filter((o) => o.status === 'non_conforme').length,
  }), [productionOrders]);

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setLaboratoryFilter('all');
    setStageFilter('all');
  };

  const simplifiedStats = useMemo(() => ({
    toLaunch: productionOrders.filter((o) => ['cree', 'validation_production'].includes(o.status)).length,
    inProgress: productionOrders.filter((o) => ['production_validee', 'validation_qualite', 'en_fabrication'].includes(o.status)).length,
    completed: productionOrders.filter((o) => ['production_terminee', 'termine'].includes(o.status)).length,
    blocked: productionOrders.filter((o) => o.status === 'non_conforme').length,
  }), [productionOrders]);

  const getOrderProgress = (order: ProductionOrder) => statusConfig[order.status]?.progress ?? 0;
  const getStatusBadge = (status: string) => statusConfig[status] || statusConfig.cree;
  const getPriorityBadge = (priority: string) => priorityConfig[priority] || priorityConfig.normal;
  const getLinkedBcLabel = (order: ProductionOrder) => {
    const origins = order.bcOrigins || [];
    if (origins.length === 0) return 'Aucune BC';
    if (origins.length === 1) return origins[0]?.orderNumber || 'BC liee';
    return `${origins[0]?.orderNumber || 'BC'} +${origins.length - 1}`;
  };
  const getTotalQuantity = (order: ProductionOrder) =>
    order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const getItemSummary = (order: ProductionOrder) => {
    if (order.items.length === 0) return 'Aucun article';
    if (order.items.length === 1) {
      return `${order.items[0]?.productName || 'Article'} (${order.items[0]?.quantity || 0} ${order.items[0]?.unit || ''})`;
    }
    return `${order.items[0]?.productName || 'Article'} + ${order.items.length - 1} autre(s)`;
  };

  return (
    <div className="relative min-h-[calc(100vh-8rem)] w-full overflow-x-hidden">
      <Preloader
        isLoading={loading}
        progress={progress}
        message="Chargement des ordres de fabrication..."
      />
      {!loading && (
        <div className="flex-1 space-y-6">
          {/* En-tête amélioré */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <h1 className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-3xl lg:text-4xl">
                Ordres de Fabrication
              </h1>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Gestion et suivi des ordres de fabrication par laboratoire
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {/* Bouton de basculement d'affichage amélioré */}
              <div className="flex w-full items-center rounded-lg border-2 bg-background shadow-sm sm:w-auto">
                <Button
                  variant={viewMode === 'cards' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('cards')}
                  className="flex-1 rounded-r-none sm:flex-none"
                >
                  <Grid3X3 className="h-4 w-4 mr-1" />
                  Cartes
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="flex-1 rounded-l-none sm:flex-none"
                >
                  <List className="h-4 w-4 mr-1" />
                  Liste
                </Button>
              </div>

              <Link href="/production/production-orders/new">
                <Button size="lg" className="w-full shadow-lg transition-shadow hover:shadow-xl sm:w-auto">
                  <Plus className="mr-2 h-5 w-5" />
                  Nouvel Ordre
                </Button>
              </Link>
            </div>
          </div>

          {/* Statistiques métier */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <Card className="hover:shadow-lg transition-all border-l-4 border-l-gray-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total</CardTitle>
                <div className="p-2 bg-gray-100 rounded-lg">
                  <Factory className="h-5 w-5 text-gray-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-gray-700">{statistics.total}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Ordres de fabrication
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-all border-l-4 border-l-yellow-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">A Lancer</CardTitle>
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Clock className="h-5 w-5 text-yellow-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-yellow-700">
                  {simplifiedStats.toLaunch}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  OF a lancer ou valider
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-all border-l-4 border-l-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">En Production</CardTitle>
                <div className="p-2 bg-blue-100 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-blue-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-700">{simplifiedStats.inProgress}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  OF en cours
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-all border-l-4 border-l-green-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Terminés</CardTitle>
                <div className="p-2 bg-green-100 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-green-700">{simplifiedStats.completed}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  OF termines
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-all border-l-4 border-l-red-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Bloques</CardTitle>
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-red-700">{simplifiedStats.blocked}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  OF non conformes
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Filtres */}
          <Card className="shadow-md">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Filter className="h-5 w-5 text-primary" />
                Recherche rapide
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher OF, BC ou laboratoire..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    <SelectItem value="cree">À Commencer</SelectItem>
                    <SelectItem value="validation_production">Validation Production</SelectItem>
                    <SelectItem value="production_validee">Production Validée</SelectItem>
                    <SelectItem value="en_fabrication">En Fabrication</SelectItem>
                    <SelectItem value="production_terminee">Production Terminée</SelectItem>
                    <SelectItem value="validation_qualite">Validation Qualité</SelectItem>
                    <SelectItem value="termine">Terminé</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Priorité" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les priorités</SelectItem>
                    <SelectItem value="urgent">Urgente</SelectItem>
                    <SelectItem value="high">Haute</SelectItem>
                    <SelectItem value="normal">Normale</SelectItem>
                    <SelectItem value="low">Basse</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={laboratoryFilter} onValueChange={setLaboratoryFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Laboratoire" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les laboratoires</SelectItem>
                    <SelectItem value="Labo traditionnel">Labo traditionnel</SelectItem>
                    <SelectItem value="Laboratoire biscuit">Laboratoire biscuit</SelectItem>
                    <SelectItem value="Viennoiserie">Viennoiserie</SelectItem>
                    <SelectItem value="Laboratoire cheese">Laboratoire cheese</SelectItem>
                    <SelectItem value="Laboratoire gâteaux français">Laboratoire gâteaux français</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={stageFilter} onValueChange={setStageFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Etape" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les etapes</SelectItem>
                    <SelectItem value="cree">A lancer</SelectItem>
                    <SelectItem value="validation_production">Validation production</SelectItem>
                    <SelectItem value="production_validee">Production validee</SelectItem>
                    <SelectItem value="validation_qualite">Validation qualite</SelectItem>
                    <SelectItem value="en_fabrication">En fabrication</SelectItem>
                    <SelectItem value="production_terminee">Production terminee</SelectItem>
                    <SelectItem value="termine">Termine</SelectItem>
                    <SelectItem value="non_conforme">Non conforme</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <Button variant={stageFilter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setStageFilter('all')}>
                  Tous ({stageCounts.all})
                </Button>
                <Button variant={stageFilter === 'cree' ? 'default' : 'outline'} size="sm" onClick={() => setStageFilter('cree')}>
                  A lancer ({stageCounts.cree})
                </Button>
                <Button variant={stageFilter === 'validation_production' ? 'default' : 'outline'} size="sm" onClick={() => setStageFilter('validation_production')}>
                  Val. prod ({stageCounts.validation_production})
                </Button>
                <Button variant={stageFilter === 'en_fabrication' ? 'default' : 'outline'} size="sm" onClick={() => setStageFilter('en_fabrication')}>
                  En fabrication ({stageCounts.en_fabrication})
                </Button>
                <Button variant={stageFilter === 'production_terminee' ? 'default' : 'outline'} size="sm" onClick={() => setStageFilter('production_terminee')}>
                  Prod. terminee ({stageCounts.production_terminee})
                </Button>
                <Button variant={stageFilter === 'termine' ? 'default' : 'outline'} size="sm" onClick={() => setStageFilter('termine')}>
                  Termines ({stageCounts.termine})
                </Button>
                <Button variant={stageFilter === 'non_conforme' ? 'default' : 'outline'} size="sm" onClick={() => setStageFilter('non_conforme')}>
                  Bloques ({stageCounts.non_conforme})
                </Button>
              </div>

              {(searchTerm || statusFilter !== 'all' || priorityFilter !== 'all' || laboratoryFilter !== 'all' || stageFilter !== 'all') && (
                <div className="mt-6 flex flex-col gap-3 rounded-lg bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-base px-3 py-1">
                      {filteredOrders.length}
                    </Badge>
                    <p className="text-sm font-medium">
                      ordre(s) trouvé(s)
                      {searchTerm && ` pour "${searchTerm}"`}
                    </p>
                  </div>
                  <Button variant="outline" onClick={clearFilters} size="sm" className="w-full shadow-sm sm:w-auto">
                    Effacer les filtres
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-md">
            <CardHeader className="pb-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <CardTitle className="text-lg">Tableau des ordres de fabrication</CardTitle>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Vue plus metier pour lire rapidement le labo, les BC liees, le volume et l'etape.
                  </p>
                </div>
                <Badge variant="outline" className="w-fit">
                  {filteredOrders.length} OF visible(s)
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {viewMode === 'cards' ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredOrders.map((order) => (
                    <ProductionOrderCard key={order.id} order={order} />
                  ))}
                </div>
              ) : (
                <>
                  <div className="hidden xl:block overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Priorite</TableHead>
                          <TableHead>OF / BC</TableHead>
                          <TableHead>Laboratoire</TableHead>
                          <TableHead>Articles</TableHead>
                          <TableHead className="text-right">Quantite</TableHead>
                          <TableHead>Echeance</TableHead>
                          <TableHead>Etape</TableHead>
                          <TableHead>Avancement</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredOrders.map((order) => {
                          const statusInfo = getStatusBadge(order.status);
                          const priorityInfo = getPriorityBadge(order.priority);
                          const progressValue = getOrderProgress(order);

                          return (
                            <TableRow key={order.id}>
                              <TableCell>
                                <Badge className={priorityInfo.color}>{priorityInfo.label}</Badge>
                              </TableCell>
                              <TableCell className="min-w-[210px]">
                                <div className="space-y-1">
                                  <div className="font-semibold">{order.orderNumber}</div>
                                  <div className="text-xs text-muted-foreground">{getLinkedBcLabel(order)}</div>
                                </div>
                              </TableCell>
                              <TableCell>{order.laboratory}</TableCell>
                              <TableCell className="min-w-[250px]">
                                <div className="space-y-1">
                                  <div className="font-medium">{order.items.length} article(s)</div>
                                  <div className="text-xs text-muted-foreground">{getItemSummary(order)}</div>
                                </div>
                              </TableCell>
                              <TableCell className="text-right font-semibold">{getTotalQuantity(order)}</TableCell>
                              <TableCell>
                                {order.targetDate ? format(new Date(order.targetDate), 'dd/MM/yyyy') : '-'}
                              </TableCell>
                              <TableCell>
                                <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
                              </TableCell>
                              <TableCell className="min-w-[160px]">
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span>Progression</span>
                                    <span>{progressValue}%</span>
                                  </div>
                                  <Progress value={progressValue} className="h-2" />
                                </div>
                              </TableCell>
                              <TableCell className="text-right">
                                <Link href={`/production/production-orders/${order.id}`}>
                                  <Button variant="outline" size="sm">
                                    <Eye className="mr-2 h-4 w-4" />
                                    Ouvrir
                                  </Button>
                                </Link>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="space-y-3 xl:hidden">
                    {filteredOrders.map((order) => {
                      const statusInfo = getStatusBadge(order.status);
                      const priorityInfo = getPriorityBadge(order.priority);
                      const progressValue = getOrderProgress(order);

                      return (
                        <Card key={order.id} className="border shadow-sm">
                          <CardContent className="p-4 space-y-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="font-semibold">{order.orderNumber}</div>
                                <div className="text-xs text-muted-foreground">{getLinkedBcLabel(order)}</div>
                              </div>
                              <Badge className={priorityInfo.color}>{priorityInfo.label}</Badge>
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div>
                                <div className="text-xs text-muted-foreground">Laboratoire</div>
                                <div className="font-medium">{order.laboratory}</div>
                              </div>
                              <div>
                                <div className="text-xs text-muted-foreground">Echeance</div>
                                <div className="font-medium">
                                  {order.targetDate ? format(new Date(order.targetDate), 'dd/MM/yyyy') : '-'}
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-muted-foreground">Articles</div>
                                <div className="font-medium">{order.items.length}</div>
                              </div>
                              <div>
                                <div className="text-xs text-muted-foreground">Quantite totale</div>
                                <div className="font-medium">{getTotalQuantity(order)}</div>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
                                <span className="text-xs text-muted-foreground">{progressValue}%</span>
                              </div>
                              <Progress value={progressValue} className="h-2" />
                              <div className="text-xs text-muted-foreground">{getItemSummary(order)}</div>
                            </div>
                            <Link href={`/production/production-orders/${order.id}`}>
                              <Button variant="outline" size="sm" className="w-full">
                                <Eye className="mr-2 h-4 w-4" />
                                Ouvrir la fiche OF
                              </Button>
                            </Link>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Message si aucun résultat - Amélioré */}
          {filteredOrders.length === 0 && (
            <Card className="border-2 border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 sm:py-16">
                <div className="p-6 bg-primary/10 rounded-full mb-6">
                  <Factory className="h-16 w-16 text-primary" />
                </div>
                <h3 className="mb-3 text-center text-xl font-bold sm:text-2xl">Aucun ordre trouvé</h3>
                <p className="mb-6 max-w-md text-center text-sm text-muted-foreground sm:text-base">
                  {searchTerm || statusFilter !== 'all' || priorityFilter !== 'all' || laboratoryFilter !== 'all'
                    ? "Aucun ordre de fabrication ne correspond à vos critères de recherche."
                    : "Vous n'avez pas encore créé d'ordre de fabrication. Commencez par créer votre premier ordre."
                  }
                </p>
                {(searchTerm || statusFilter !== 'all' || priorityFilter !== 'all' || laboratoryFilter !== 'all') ? (
                  <Button variant="outline" onClick={clearFilters} size="lg" className="w-full sm:w-auto">
                    Effacer les filtres
                  </Button>
                ) : (
                  <Link href="/production/production-orders/new">
                    <Button size="lg" className="w-full shadow-lg sm:w-auto">
                      <Plus className="mr-2 h-5 w-5" />
                      Créer un Ordre de Fabrication
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
