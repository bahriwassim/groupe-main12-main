'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Factory, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Package, 
  Settings,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { 
  previewGeneratedProductionOrders, 
  getOrders,
  generateProductionOrders,
  type GeneratedOrderPreview
} from '@/lib/supabase-service';
import type { Order } from '@/lib/types';
import { getImageUrl } from '@/lib/supabase-storage';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

export default function AutoGeneratePage() {
  const [loading, setLoading] = useState(true);
  const [includeToday, setIncludeToday] = useState(true);
  const [includeTomorrow, setIncludeTomorrow] = useState(false);
  const [previews, setPreviews] = useState<GeneratedOrderPreview[]>([]);
  const [pendingAdminOrders, setPendingAdminOrders] = useState<Order[]>([]);
  const [selectedLabs, setSelectedLabs] = useState<Set<string>>(new Set());
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [generating, setGenerating] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const loadPreviews = async () => {
    setLoading(true);
    try {
      const [data, allOrders] = await Promise.all([
        previewGeneratedProductionOrders(includeToday, includeTomorrow),
        getOrders(),
      ]);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const isSameDay = (left: Date, right: Date) =>
        left.getFullYear() === right.getFullYear() &&
        left.getMonth() === right.getMonth() &&
        left.getDate() === right.getDate();

      const isSelectedDay = (deliveryDate: Date) =>
        (includeToday && isSameDay(deliveryDate, today)) ||
        (includeTomorrow && isSameDay(deliveryDate, tomorrow));

      const blockedOrders = allOrders.filter((order) => {
        const normalizedStatus = order.status === 'Saisi' ? 'en_attente' : order.status;
        return isSelectedDay(new Date(order.deliveryDate)) && normalizedStatus === 'en_attente';
      });

      setPreviews(data);
      setPendingAdminOrders(blockedOrders);
      if (selectedLabs.size === 0) {
        setSelectedLabs(new Set(data.map(p => p.laboratory)));
      }
    } catch (error) {
      console.error('Erreur chargement prévisualisation:', error);
      toast({
        title: 'Erreur',
        description: 'Impossible de charger les données',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPreviews();
  }, [includeToday, includeTomorrow]);

  const toggleLab = (lab: string) => {
    const newSelected = new Set(selectedLabs);
    if (newSelected.has(lab)) {
      newSelected.delete(lab);
    } else {
      newSelected.add(lab);
    }
    setSelectedLabs(newSelected);
  };

  const selectAll = () => {
    setSelectedLabs(new Set(previews.map(p => p.laboratory)));
  };

  const deselectAll = () => {
    setSelectedLabs(new Set());
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const selectedPreviews = previews.filter(p => selectedLabs.has(p.laboratory));
      if (selectedPreviews.length === 0) {
        throw new Error('Aucun laboratoire sélectionné pour la génération.');
      }

      const orders = await generateProductionOrders(
        selectedPreviews,
        includeToday,
        includeTomorrow
      );

      if (orders.length === 0) {
        throw new Error('La génération n’a créé aucun ordre de fabrication.');
      }

      toast({
        title: 'Succès !',
        description: `${orders.length} ordre(s) de fabrication créé(s)`
      });
      
      setShowConfirmDialog(false);
      router.push('/production/production-orders');
    } catch (error: any) {
      console.error('Erreur génération:', error);
      toast({
        title: 'Erreur',
        description: error?.message || 'Impossible de générer les ordres de fabrication',
        variant: 'destructive'
      });
    } finally {
      setGenerating(false);
    }
  };

  const selectedPreviews = previews.filter(p => selectedLabs.has(p.laboratory));
  const totalItems = selectedPreviews.reduce((sum, p) => sum + p.items.length, 0);
  const totalQuantity = selectedPreviews.reduce((sum, p) => sum + p.items.reduce((s, i) => s + i.quantity, 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-amber-500" />
            Génération Automatique
          </h1>
          <p className="text-muted-foreground mt-2">
            Générez automatiquement les ordres de fabrication par laboratoire
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={loadPreviews} disabled={loading}>
            <Loader2 className="h-4 w-4 mr-2" />
            Actualiser
          </Button>
          {previews.length > 0 && (
            <Button 
              onClick={() => setShowConfirmDialog(true)}
              disabled={selectedLabs.size === 0}
              className="bg-amber-600 hover:bg-amber-700"
            >
              <Factory className="h-4 w-4 mr-2" />
              Générer les OF
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Paramètres
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-6">
            <div className="flex items-center gap-3">
              <Checkbox
                id="includeToday"
                checked={includeToday}
                onCheckedChange={(checked) => setIncludeToday(Boolean(checked))}
              />
              <div>
                <Label htmlFor="includeToday" className="font-medium">Commandes d'aujourd'hui</Label>
                <p className="text-sm text-muted-foreground">Inclure les commandes à livrer aujourd'hui</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Checkbox
                id="includeTomorrow"
                checked={includeTomorrow}
                onCheckedChange={(checked) => setIncludeTomorrow(Boolean(checked))}
              />
              <div>
                <Label htmlFor="includeTomorrow" className="font-medium">Commandes de demain</Label>
                <p className="text-sm text-muted-foreground">Inclure les commandes à livrer demain</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {pendingAdminOrders.length > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle className="text-amber-900">Commandes bloquées en attente validation admin</CardTitle>
            <CardDescription className="text-amber-800">
              Ces commandes sont visibles, mais aucun OF ne sera genere tant qu'elles restent en `Saisi`.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {pendingAdminOrders.map((order) => (
                <Badge key={order.id} variant="outline" className="border-amber-300 bg-white text-amber-900">
                  {order.orderNumber}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      {previews.length > 0 && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-amber-600">{previews.length}</div>
              <div className="text-sm text-muted-foreground">Laboratoires concernés</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-600">{selectedLabs.size}</div>
              <div className="text-sm text-muted-foreground">Laboratoires sélectionnés</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">{totalItems}</div>
              <div className="text-sm text-muted-foreground">Articles différents</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-purple-600">{totalQuantity}</div>
              <div className="text-sm text-muted-foreground">Quantité totale</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Lab Selection */}
      {previews.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Sélection des laboratoires</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={selectAll}>
                  Tout sélectionner
                </Button>
                <Button variant="outline" size="sm" onClick={deselectAll}>
                  Tout désélectionner
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {previews.map((preview) => (
                <Badge
                  key={preview.laboratory}
                  variant={selectedLabs.has(preview.laboratory) ? 'default' : 'outline'}
                  className="cursor-pointer px-3 py-1.5 text-sm"
                  onClick={() => toggleLab(preview.laboratory)}
                >
                  <Checkbox
                    checked={selectedLabs.has(preview.laboratory)}
                    className="mr-2 h-3.5 w-3.5"
                  />
                  {preview.laboratory}
                  <span className="ml-2 text-xs opacity-70">
                    ({preview.items.length} articles)
                  </span>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Previews */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
          </div>
        ) : previews.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">
                {pendingAdminOrders.length > 0 ? 'Aucune commande encore eligible' : 'Aucune commande à traiter'}
              </h3>
              <p className="text-muted-foreground text-center">
                {pendingAdminOrders.length > 0
                  ? 'Les commandes du jour existent bien, mais elles attendent encore la validation admin.'
                  : 'Il n\'y a pas de commandes validées pour les dates sélectionnées.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          selectedPreviews.map((preview) => (
            <Card key={preview.laboratory} className="overflow-hidden">
              <CardHeader className="bg-amber-50 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Factory className="h-5 w-5 text-amber-600" />
                      {preview.laboratory}
                    </CardTitle>
                    <CardDescription>
                      {preview.items.length} article(s) • {preview.items.reduce((s, i) => s + i.quantity, 0)} unité(s)
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="bg-white">
                    {preview.items.length} articles
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[300px]">
                  <Table>
                    <TableHeader className="sticky top-0 bg-white">
                      <TableRow>
                        <TableHead className="w-[80px]">Image</TableHead>
                        <TableHead>Article</TableHead>
                        <TableHead className="text-right w-[120px]">Quantité</TableHead>
                        <TableHead>Commandes</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.items.map((item, index) => (
                        <TableRow key={`${preview.laboratory}-${index}`}>
                          <TableCell>
                            <div className="relative h-12 w-12 rounded overflow-hidden border">
                              <Image
                                src={item.imageUrl ? getImageUrl(item.imageUrl) : '/logo-essoukri.jpg'}
                                alt={item.productName}
                                fill
                                className="object-cover"
                              />
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">{item.productName}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant="outline" className="bg-amber-50">
                              {item.quantity} {item.unit}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {item.orderNumbers.slice(0, 3).map((num) => (
                                <Badge key={num} variant="outline" className="text-xs">
                                  {num}
                                </Badge>
                              ))}
                              {item.orderNumbers.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{item.orderNumbers.length - 3}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              Confirmer la génération
            </DialogTitle>
            <DialogDescription>
              Voulez-vous vraiment générer les ordres de fabrication suivants ?
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="border rounded-lg p-4 bg-amber-50">
                <div className="text-sm text-muted-foreground">Laboratoires</div>
                <div className="text-2xl font-bold text-amber-600">{selectedLabs.size}</div>
              </div>
              <div className="border rounded-lg p-4 bg-blue-50">
                <div className="text-sm text-muted-foreground">Articles</div>
                <div className="text-2xl font-bold text-blue-600">{totalItems}</div>
              </div>
            </div>
            
            <div className="border rounded-lg p-4">
              <h4 className="font-medium mb-2">Laboratoires concernés :</h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedPreviews.map((p) => (
                  <Badge key={p.laboratory} variant="outline">
                    {p.laboratory}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => setShowConfirmDialog(false)}
              disabled={generating}
            >
              Annuler
            </Button>
            <Button 
              onClick={handleGenerate}
              disabled={generating}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Génération en cours...
                </>
              ) : (
                <>
                  <ChevronRight className="h-4 w-4 mr-2" />
                  Confirmer et générer
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
