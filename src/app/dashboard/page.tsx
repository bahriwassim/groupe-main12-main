'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { isToday, isThisWeek, isThisMonth } from 'date-fns';
import {
  ShoppingCart,
  Package,
  Calendar,
  Clock,
  CheckCircle,
  Factory,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getOrders, getClients, getProducts } from '@/lib/supabase-service';
import type { Order, Client, Product } from '@/lib/types';
import Link from 'next/link';

export default function DashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    // Set current date on client only to avoid hydration mismatch
    setCurrentDate(new Date());

    async function loadData() {
      try {
        const [ordersData, clientsData, productsData] = await Promise.all([
          getOrders(),
          getClients(),
          getProducts()
        ]);

        setOrders(ordersData);
        setClients(clientsData);
        setProducts(productsData);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex-1">
        <div className="mx-auto w-full max-w-7xl space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <Skeleton className="h-7 w-56 sm:h-9 sm:w-72" />
              <Skeleton className="h-4 w-72 sm:w-96" />
            </div>
            <Skeleton className="h-8 w-40 sm:w-56" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Card key={index}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-8 w-8 rounded-lg" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <Skeleton className="h-8 w-16" />
                  <Skeleton className="h-4 w-44" />
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, index) => (
              <Card key={index}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-8 w-8 rounded-lg" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-9 w-20" />
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-4 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-5 rounded" />
                <Skeleton className="h-5 w-40" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Card key={index}>
                  <CardContent className="flex items-start gap-3 p-4">
                    <Skeleton className="h-10 w-10 rounded-lg" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-4 w-44" />
                    </div>
                    <Skeleton className="h-4 w-4 rounded" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Calculer les statistiques
  const totalOrders = orders.length;
  const totalClients = clients.length;
  const totalProducts = products.length;

  const todaysOrders = orders.filter(order => isToday(order.deliveryDate));
  const thisWeekOrders = orders.filter(order => isThisWeek(order.deliveryDate));
  const thisMonthOrders = orders.filter(order => isThisMonth(order.deliveryDate));

  const pendingOrders = orders.filter(order => order.status === 'Saisi' || order.status === 'en_attente');
  const validatedOrders = orders.filter(order => order.status === 'Validé' || order.status === 'valide_admin');
  const inProgressOrders = orders.filter(order => order.status === 'En fabrication' || order.status === 'en_fabrication');
  const completedOrders = orders.filter(order => order.status === 'Terminé' || order.status === 'termine' || order.status === 'pret');

  const productionEfficiency = totalOrders > 0 ? Math.round((completedOrders.length / totalOrders) * 100) : 0;

  const stats = [
    {
      title: "Commandes du jour",
      value: todaysOrders.length,
      description: "Livraisons prévues aujourd'hui",
      icon: Calendar,
      accent: "text-sky-600"
    },
    {
      title: "En attente",
      value: pendingOrders.length,
      description: "En attente de validation",
      icon: Clock,
      accent: "text-amber-600"
    },
    {
      title: "En production",
      value: inProgressOrders.length,
      description: "Actuellement en fabrication",
      icon: Factory,
      accent: "text-violet-600"
    },
    {
      title: "Terminées",
      value: completedOrders.length,
      description: "Production terminée",
      icon: CheckCircle,
      accent: "text-emerald-600"
    }
  ];

  const quickActions = [
    {
      title: "Nouvelle Commande",
      description: "Créer un bon de commande",
      href: "/orders/new",
      icon: ShoppingCart,
      accent: "text-blue-600"
    },
    {
      title: "Planification Production",
      description: "Gérer la production",
      href: "/production",
      icon: Factory,
      accent: "text-emerald-600"
    },
    {
      title: "Catalogue Produits",
      description: "Gérer les produits",
      href: "/products",
      icon: Package,
      accent: "text-violet-600"
    },
    {
      title: "Calendrier",
      description: "Voir le planning",
      href: "/calendar",
      icon: Calendar,
      accent: "text-orange-600"
    }
  ];

  return (
    <div className="flex-1">
      <div className="mx-auto w-full max-w-7xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Tableau de bord</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Vue d'ensemble de l'activité Essoukri Pâtisserie
          </p>
        </div>
        {currentDate && (
          <div className="flex w-full items-center gap-2 sm:w-auto sm:justify-end">
            <Badge variant="outline" className="w-full justify-center gap-2 px-3 py-1.5 text-xs sm:w-auto sm:text-sm">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="hidden md:inline">
                {currentDate.toLocaleDateString('fr-FR', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </span>
              <span className="md:hidden">
                {currentDate.toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })}
              </span>
            </Badge>
          </div>
        )}
      </div>

      {/* Statistiques principales */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card key={index} className="transition-shadow hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <div className="rounded-lg border bg-muted/40 p-2">
                  <Icon className={`h-4 w-4 ${stat.accent}`} />
                </div>
              </CardHeader>
              <CardContent className="space-y-1">
                <div className="text-2xl font-semibold tracking-tight">{stat.value}</div>
                <p className="text-xs text-muted-foreground">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Statistiques de performance */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="transition-shadow hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Efficacité production</CardTitle>
            <div className="rounded-lg border bg-muted/40 p-2">
              <Factory className="h-4 w-4 text-indigo-600" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
              <div className="text-2xl font-semibold tracking-tight">{productionEfficiency}%</div>
              <Badge variant="secondary" className="w-fit text-xs">
                {completedOrders.length}/{totalOrders} terminées
              </Badge>
            </div>
            <Progress value={productionEfficiency} className="h-2" />
            <p className="text-xs text-muted-foreground">
              Ratio des commandes terminées sur le total.
            </p>
          </CardContent>
        </Card>

        <Card className="transition-shadow hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Catalogue</CardTitle>
            <div className="rounded-lg border bg-muted/40 p-2">
              <Package className="h-4 w-4 text-rose-600" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-2xl font-semibold tracking-tight">{totalProducts}</div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="text-xs">
                {totalClients} clients
              </Badge>
              <Badge variant="outline" className="text-xs">
                {totalOrders} commandes
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">Indicateurs globaux de votre activité.</p>
          </CardContent>
        </Card>
      </div>

      {/* Actions rapides */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            Actions rapides
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <Link key={index} href={action.href} className="group">
                <Card className="h-full transition-colors hover:bg-muted/30">
                  <CardContent className="flex items-start gap-3 p-4">
                    <div className="rounded-lg border bg-background p-2">
                      <Icon className={`h-4 w-4 ${action.accent}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-medium leading-5">{action.title}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{action.description}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Résumé des commandes récentes */}
      <div className="space-y-4">
        <h2 className="flex items-center gap-2 text-base font-semibold sm:text-lg">
          <Calendar className="h-5 w-5 text-primary" />
          Aperçu des commandes
        </h2>
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border bg-muted/20 p-4">
                <p className="text-xs font-medium text-muted-foreground">Aujourd'hui</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{todaysOrders.length}</p>
                <p className="mt-1 text-xs text-muted-foreground">Livraisons prévues</p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-4">
                <p className="text-xs font-medium text-muted-foreground">Cette semaine</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{thisWeekOrders.length}</p>
                <p className="mt-1 text-xs text-muted-foreground">Commandes à traiter</p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-4">
                <p className="text-xs font-medium text-muted-foreground">Ce mois</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{thisMonthOrders.length}</p>
                <p className="mt-1 text-xs text-muted-foreground">Volume mensuel</p>
              </div>
            </div>

            <div className="mt-5 flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <Badge variant="secondary" className="text-xs">
                {validatedOrders.length} validées
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {inProgressOrders.length} en fabrication
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {pendingOrders.length} saisies
              </Badge>
              <Button asChild variant="link" className="h-auto px-0 text-xs sm:px-1">
                <Link href="/orders">Voir toutes les commandes</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      </div>
    </div>
  );
}
