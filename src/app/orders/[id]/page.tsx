'use client'

import { useState, useRef, useEffect } from 'react';
import { getOrderById, getClients, getProducts, updateOrderStatus, updateOrderPayment, addOrderItem, updateOrderItem, deleteOrderItem, createProductionOrder, testStatusTables } from '@/lib/supabase-service';
import { QualityDetailsDropdown } from '@/components/quality-details-dropdown';
import type { OrderStatus, Product, Order, Client } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { notFound, useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Printer, Settings, Factory, CheckCircle, Plus, Trash2, Edit, Download, DollarSign, AlertCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import Image from 'next/image';
import { useReactToPrint } from 'react-to-print';
import { useAuth } from '@/hooks/use-auth';
import { useRole } from '@/hooks/use-role';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/logo';
import ProductImage from '@/components/product-image';
import { OrderProductionStatus } from '@/components/order-production-status';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const statusColors: Record<string, string> = {
  en_attente: 'bg-gray-200 text-gray-800 hover:bg-gray-200',
  valide_admin: 'bg-blue-200 text-blue-800 hover:bg-blue-200',
  en_fabrication: 'bg-yellow-200 text-yellow-800 hover:bg-yellow-200',
  pret: 'bg-green-200 text-green-800 hover:bg-green-200',
  livre: 'bg-green-200 text-green-800 hover:bg-green-200',
  annule: 'bg-red-200 text-red-800 hover:bg-red-200',
  controle_qualite: 'bg-purple-200 text-purple-800 hover:bg-purple-200'
};

const dbToLabel: Record<string, string> = {
  en_attente: 'Saisi',
  valide_admin: 'Validé',
  en_fabrication: 'En fabrication',
  controle_qualite: 'Contrôle qualité',
  pret: 'Prêt',
  livre: 'Livré',
  annule: 'Annulé'
};

const modificationTypeLabels: Record<string, string> = {
  payment_update: 'Paiement',
  item_added: 'Produit ajouté',
  item_updated: 'Produit modifié',
  item_deleted: 'Produit supprimé',
};

const Invoice = ({ order, client, getProduct }: { order: any, client: any, getProduct: (id: string) => any }) => {
    const { role } = useRole();
    const totalTTC = order.total + order.discount;
    const totalHT = totalTTC / 1.07;
    const tva = totalTTC - totalHT;

    return (
        <div className="bg-white text-black p-8">
            <div className="grid grid-cols-2 gap-8 mb-8">
                <div className="flex flex-col">
                    <Logo variant="default" className="mb-4" />
                    <p className="text-lg font-semibold text-primary">Artisans Pâtissiers depuis 1955</p>
                    <p>Tunis, Tunisie</p>
                    <p>Tél: +216 XX XXX XXX</p>
                </div>
                <div className="text-right">
                    <h2 className="text-3xl font-bold mb-2">FACTURE</h2>
                    <p>Facture N°: F-{order.orderNumber}</p>
                    <p>Date: {format(new Date(), 'dd/MM/yyyy')}</p>
                </div>
            </div>

            <div className="mb-8">
                <Card className="border-primary">
                    <CardHeader>
                        <CardTitle>Client</CardTitle>
                    </CardHeader>
                     {client && (
                        <CardContent className="text-sm space-y-1">
                            <p className="font-semibold text-base">{client.name}</p>
                            <p>Téléphone: {client.phone || client.contact || 'N/A'}</p>
                            {client.phone2 && <p>Téléphone 2: {client.phone2}</p>}
                            <p>Adresse: {client.address}</p>
                            <p>Contact: {client.contact}</p>
                            {client.taxId && <p>Matricule Fiscal: {client.taxId}</p>}
                        </CardContent>
                    )}
                </Card>
            </div>

            <Table>
                <TableHeader className="bg-primary text-primary-foreground">
                    <TableRow>
                        <TableHead className="text-white">Produit</TableHead>
                        <TableHead className="text-white text-right">Quantité</TableHead>
                        {role !== 'Quality' && (
                          <TableHead className="text-white text-right">Prix Unitaire (TTC)</TableHead>
                        )}
                        {role !== 'Quality' && (
                          <TableHead className="text-white text-right">Total (TTC)</TableHead>
                        )}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {order.items.map((item: any) => {
                        const product = getProduct(item.productId);
                        return (
                            <TableRow key={item.id}>
                                <TableCell>{product.name}</TableCell>
                                <TableCell className="text-right">{item.quantity} {product.unit}</TableCell>
                                {role !== 'Quality' && (
                                  <TableCell className="text-right">{item.unitPrice.toFixed(2)} TND</TableCell>
                                )}
                                {role !== 'Quality' && (
                                  <TableCell className="text-right font-medium">{item.total.toFixed(2)} TND</TableCell>
                                )}
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>

            {role !== 'Quality' && (
            <div className="flex justify-end mt-8">
                <div className="w-1/2 space-y-2 text-right">
                    <div className="flex justify-between"><span>Total HT</span><span>{totalHT.toFixed(2)} TND</span></div>
                    <div className="flex justify-between"><span>TVA (7%)</span><span>{tva.toFixed(2)} TND</span></div>
                    <div className="flex justify-between font-bold text-base border-t pt-2 mt-2 border-primary">
                        <span>Total TTC (Avant Remise)</span>
                        <span>{totalTTC.toFixed(2)} TND</span>
                    </div>
                     <div className="flex justify-between text-sm text-destructive"><span>Remise</span><span>- {order.discount.toFixed(2)} TND</span></div>
                     <div className="flex justify-between font-bold text-xl border-t pt-2 border-primary">
                        <span>Total Net à Payer</span>
                        <span>{order.total.toFixed(2)} TND</span>
                    </div>
                    <div className="flex justify-between text-sm"><span>Avance</span><span>- {order.advance.toFixed(2)} TND</span></div>
                    {order.secondAdvance > 0 && <div className="flex justify-between text-sm"><span>2ème Avance</span><span>- {order.secondAdvance.toFixed(2)} TND</span></div>}
                    <div className="flex justify-between font-bold text-lg mt-2 pt-2 border-t border-primary">
                        <span>Reste à Payer</span>
                        <span>{order.remaining.toFixed(2)} TND</span>
                    </div>
                </div>
            </div>
            )}
        </div>
    );
};

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const orderId = params.id;
  const router = useRouter();
  const componentRef = useRef(null);
  const { role } = useRole();
  const { user } = useAuth();
  const { toast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const creatorInfo = (() => {
    const raw = order?.createdBy?.trim();
    if (!raw) {
      return { name: '', email: '' };
    }
    const match = raw.match(/^(.*?)\s*<([^>]+)>$/);
    if (match) {
      return { name: match[1].trim(), email: match[2].trim() };
    }
    if (raw.includes('@')) {
      return { name: '', email: raw };
    }
    return { name: raw, email: '' };
  })();

  const loadOrder = async () => {
    try {
      const foundOrder = await getOrderById(orderId);
      setOrder(foundOrder);
    } catch (error) {
      console.error('Erreur lors du rechargement de la commande:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const [foundOrder, clientsData, productsData] = await Promise.all([
          getOrderById(orderId),
          getClients(),
          getProducts()
        ]);

        setOrder(foundOrder);
        setClients(clientsData);
        setProducts(productsData);
      } catch (error) {
        console.error('Erreur lors du chargement des données:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [orderId]);

  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [isProductionOrdersDialogOpen, setIsProductionOrdersDialogOpen] = useState(false);
  const [isAddProductDialogOpen, setIsAddProductDialogOpen] = useState(false);
  const [isEditProductDialogOpen, setIsEditProductDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<string>(order?.status || 'en_attente');
  const [statusNote, setStatusNote] = useState('');
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [newAdvance, setNewAdvance] = useState(0);
  const [newSecondAdvance, setNewSecondAdvance] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [newProductId, setNewProductId] = useState('');
  const [newQuantity, setNewQuantity] = useState(1);
  const [newDescription, setNewDescription] = useState('');
  const [editingItem, setEditingItem] = useState<any>(null);

  const handlePrint = async () => {
    await handleDownload(true);
  };

  const handleStatusChange = async () => {
    if (order) {
      const currentStatus = order.status === 'Saisi' ? 'en_attente' : order.status;
      const pendingAdminValidation = currentStatus === 'en_attente';

      if (pendingAdminValidation && role !== 'Admin') {
        toast({
          title: 'Action refusée',
          description: 'Seul l’admin peut valider une commande saisie.',
          variant: 'destructive'
        });
        return;
      }

      if (pendingAdminValidation && !['valide_admin', 'annule'].includes(newStatus)) {
        toast({
          title: 'Transition bloquée',
          description: 'Une commande saisie doit être validée par l’admin avant toute autre étape.',
          variant: 'destructive'
        });
        return;
      }

      const changedBy = user?.name || user?.email || 'Utilisateur inconnu';
      const success = await updateOrderStatus(order.id, newStatus, statusNote.trim() || undefined, changedBy);

      if (success) {
        await loadOrder();

        toast({
          title: 'Statut mis à jour',
          description: `Le statut de la commande ${order.orderNumber} a été changé en "${dbToLabel[newStatus] || newStatus}"`,
        });
      } else {
        toast({
          title: 'Erreur',
          description: 'Impossible de mettre à jour le statut de la commande',
          variant: 'destructive'
        });
      }

      setIsStatusDialogOpen(false);
      setStatusNote('');
    }
  };

  const handleDeliverOrder = async () => {
    if (!order || role !== 'Sales') {
      return;
    }

    const confirmed = window.confirm(
      `Confirmer la livraison de la commande ${order.orderNumber} ?\n\nLe statut passera a "Livre" et l'action sera enregistree dans l'historique.`
    );

    if (!confirmed) {
      return;
    }

    const changedBy = user?.name || user?.email || 'Sales inconnu';
    const success = await updateOrderStatus(
      order.id,
      'livre',
      'Commande livree par le service ventes',
      changedBy
    );

    if (success) {
      await loadOrder();
      toast({
        title: 'Commande livree',
        description: `La commande ${order.orderNumber} est maintenant archivee comme livree.`
      });
      return;
    }

    toast({
      title: 'Erreur',
      description: 'Impossible d enregister la livraison de la commande.',
      variant: 'destructive'
    });
  };

  const handleGenerateProductionOrders = async () => {
    if (order) {
      try {
        const laboratories = getOrderLaboratories(order);
        const createdOrders = [];

        for (const lab of laboratories) {
          const labItems = order.items.filter(item => {
            const product = products.find(p => p.id === item.productId);
            if (!product) return false;

            const labMapping: Record<string, string> = {
              'Salé': 'Laboratoire salés',
              'Traditionnel': 'Labo traditionnel',
              'Biscuit': 'Laboratoire biscuit',
              'Pain/Viennoiserie': 'Viennoiserie',
              'Pâtisserie Fine': 'Laboratoire cheese',
              'Gâteaux Français': 'Laboratoire gâteaux français',
              'Cakes': 'Laboratoire cake',
              'Tartes': 'Laboratoire tarte',
              'Gâteaux Tunisiens': 'Laboratoire gâteaux tunisiens',
            };

            return labMapping[product.category] === lab;
          });

          if (labItems.length > 0) {
            const productionOrder = await createProductionOrder({
              orderIds: [order.id],
              laboratory: lab,
              title: `${lab} - ${order.orderNumber}`,
              items: labItems.map(item => ({
                productId: item.productId,
                quantity: item.quantity,
                unit: products.find(p => p.id === item.productId)?.unit || 'pièce',
                notes: item.description
              })),
              targetDate: order.deliveryDate,
              priority: 'normal'
            });

            if (productionOrder) {
              createdOrders.push(productionOrder);
            }
          }
        }

        if (createdOrders.length > 0) {
          toast({
            title: "Ordres de fabrication générés",
            description: `${createdOrders.length} ordre(s) de fabrication créé(s) pour les laboratoires`,
          });
        } else {
          toast({
            title: "Erreur",
            description: "Impossible de créer les ordres de fabrication",
            variant: "destructive"
          });
        }

        setIsProductionOrdersDialogOpen(false);
      } catch (error) {
        console.error('Erreur lors de la génération des ordres de fabrication:', error);
        toast({
          title: "Erreur",
          description: "Une erreur est survenue lors de la génération des ordres de fabrication",
          variant: "destructive"
        });
      }
    }
  };

  const handleAddProduct = async () => {
    if (order && newProductId && newQuantity > 0) {
      const product = products.find(p => p.id === newProductId);
      if (product) {
        const newItem = {
          productId: newProductId,
          quantity: newQuantity,
          unitPrice: product.price,
          total: product.price * newQuantity,
          description: newDescription
        };

        const success = await addOrderItem(order.id, newItem);

        if (success) {
          await loadOrder();

          toast({
            title: "Produit ajouté",
            description: `${product.name} a été ajouté à la commande`,
          });

          setIsAddProductDialogOpen(false);
          setNewProductId('');
          setNewQuantity(1);
          setNewDescription('');
        } else {
          toast({
            title: "Erreur",
            description: "Impossible d'ajouter le produit à la commande",
            variant: "destructive"
          });
        }
      }
    }
  };

  const handleEditProduct = async () => {
    if (order && editingItem && newQuantity > 0) {
      const product = products.find(p => p.id === editingItem.productId);
      if (product) {
        const success = await updateOrderItem(editingItem.id, order.id, newQuantity, newDescription);

        if (success) {
          await loadOrder();

          toast({
            title: "Produit modifié",
            description: `${product.name} a été modifié dans la commande`,
          });

          setIsEditProductDialogOpen(false);
          setEditingItem(null);
          setNewQuantity(1);
          setNewDescription('');
        } else {
          toast({
            title: "Erreur",
            description: "Impossible de modifier le produit",
            variant: "destructive"
          });
        }
      }
    }
  };

  const handlePaymentUpdate = async () => {
    if (order) {
      const success = await updateOrderPayment(order.id, newAdvance, newSecondAdvance);

      if (success) {
        await loadOrder();

        toast({
          title: "Paiement mis à jour",
          description: `Les avances ont été modifiées pour la commande ${order.orderNumber}`,
        });

        setIsPaymentDialogOpen(false);
      } else {
        toast({
          title: "Erreur",
          description: "Impossible de mettre à jour les paiements",
          variant: "destructive"
        });
      }
    }
  };

  const handleDeleteProduct = async (itemId: string) => {
    if (role !== 'Admin') {
      toast({
        title: "Action refusée",
        description: "Seul l'admin peut supprimer des produits.",
        variant: "destructive"
      });
      return;
    }
    if (order) {
      const success = await deleteOrderItem(itemId, order.id);

      if (success) {
        await loadOrder();

        toast({
          title: "Produit supprimé",
          description: "Le produit a été supprimé de la commande",
        });
      } else {
        toast({
          title: "Erreur",
          description: "Impossible de supprimer le produit",
          variant: "destructive"
        });
      }
    }
  };

  // Fonction pour convertir un nombre en lettres en français
  const numberToWords = (num: number): string => {
    const ones = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
    const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

    const convertLessThanOneHundred = (n: number): string => {
      if (n < 20) return ones[n];
      let result = tens[Math.floor(n / 10)];
      const remainder = n % 10;
      if (remainder > 0) {
        if (Math.floor(n / 10) === 7 || Math.floor(n / 10) === 9) {
          result += '-' + ones[10 + remainder];
        } else {
          result += (remainder === 1 && Math.floor(n / 10) > 1 ? '-et-' : '-') + ones[remainder];
        }
      }
      return result;
    };

    const convertLessThanOneThousand = (n: number): string => {
      if (n < 100) return convertLessThanOneHundred(n);
      let result = n >= 200 ? ones[Math.floor(n / 100)] + ' cent' : 'cent';
      const remainder = n % 100;
      if (remainder > 0) {
        if (n >= 200) {
          result += 's ' + convertLessThanOneHundred(remainder);
        } else {
          result += ' ' + convertLessThanOneHundred(remainder);
        }
      } else if (n >= 200) {
        result += 's';
      }
      return result;
    };

    const dinars = Math.floor(num);
    const millimes = Math.round((num - dinars) * 1000);

    let dinarsWords = '';
    if (dinars === 0) {
      dinarsWords = 'zéro';
    } else if (dinars < 1000) {
      dinarsWords = convertLessThanOneThousand(dinars);
    } else {
      const thousands = Math.floor(dinars / 1000);
      const remainder = dinars % 1000;
      dinarsWords = (thousands > 1 ? convertLessThanOneThousand(thousands) + ' mille' : 'mille') + (remainder > 0 ? ' ' + convertLessThanOneThousand(remainder) : '');
    }

    let millimesStr = '';
    if (millimes > 0) {
      millimesStr = ' et ' + (millimes === 1 ? 'un millime' : convertLessThanOneThousand(millimes) + ' millimes');
    }

    return dinarsWords + ' dinar' + (dinars > 1 ? 's' : '') + millimesStr;
  };

  const handleDownload = async (shouldPrint = false) => {
    if (!order || !client) return;

    try {
      const createdByName = creatorInfo.name || '-';
      const createdByEmail = creatorInfo.email || '-';

      const element = document.createElement('div');
      element.style.cssText = `
        position: absolute;
        top: -9999px;
        left: -9999px;
        width: 210mm;
        background: white;
        padding: 8mm 12mm 8mm 12mm;
        font-family: Arial, sans-serif;
        font-size: 12px;
        line-height: 1.4;
        color: black;
      `;

      const singleCopyHTML = `
        <div style="padding: 8px 12px; font-family: Arial, sans-serif; font-size: 11px; color: #000; max-width: 800px; margin: 0 auto;">
          <!-- Header avec logo et titre -->
          <div style="text-align: center; margin-bottom: 6px;">
            <div style="margin-bottom: 4px;">
              <img src="/logo-essoukri.jpg" alt="ESSOUKRI - Artisans Pâtissiers depuis 1955" style="max-width: 140px; height: auto; margin: 0 auto;" />
            </div>
            <h1 style="margin: 4px 0 0 0; font-size: 16px; color: #1f2937;">Bon de Commande</h1>
            <p style="margin: 1px 0; font-size: 11px; color: #6b7280;">N° ${order.orderNumber}</p>
          </div>

          <!-- Infos commande et client sur la même ligne -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 10px;">
            <div style="line-height: 1.6; padding: 8px; background-color: #fafafa; border-radius: 4px;">
              <div style="font-size: 12px; font-weight: bold; margin-bottom: 5px; color: #1f2937; border-bottom: 1px solid #e5e7eb; padding-bottom: 2px;">Détails de la Commande</div>
              <div style="font-size: 11px;"><span style="color: #6b7280;">Date de commande:</span> <strong style="color: #111827;">${format(order.orderDate, 'dd/MM/yyyy')}</strong></div>
              <div style="font-size: 11px;"><span style="color: #6b7280;">Statut:</span> <strong style="color: #059669;">${dbToLabel[order.status] || order.status}</strong></div>
              <div style="font-size: 11px;"><span style="color: #6b7280;">Suivi par:</span> ${createdByName}</div>
              <div style="font-size: 11px;"><span style="color: #6b7280;">Email:</span> ${createdByEmail}</div>
            </div>
            <div style="line-height: 1.6; padding: 8px; background-color: #fafafa; border-radius: 4px;">
              <div style="font-size: 12px; font-weight: bold; margin-bottom: 5px; color: #1f2937; border-bottom: 1px solid #e5e7eb; padding-bottom: 2px;">Client</div>
              <div style="font-size: 13px; font-weight: bold; color: #111827; text-transform: uppercase;">${(client?.name || order.clientName || 'N/A').toUpperCase()}</div>
              <div style="font-size: 11px;"><span style="color: #6b7280;">Téléphone:</span> ${client?.phone || order.clientPhone || client?.contact || 'N/A'}</div>
              ${client?.phone2 || order.clientPhone2 ? `<div style="font-size: 11px;"><span style="color: #6b7280;">Téléphone 2:</span> ${client?.phone2 || order.clientPhone2 || ''}</div>` : ''}
              <div style="font-size: 11px;"><span style="color: #6b7280;">Adresse:</span> ${client?.address || order.clientAddress || 'N/A'}</div>
            </div>
          </div>

          <!-- Lieux de réception -->
          <div style="margin-bottom: 10px; padding: 10px; border: 2px solid #d1d5db; border-radius: 8px; background-color: #ffffff;">
            <div style="font-size: 12px; font-weight: bold; margin-bottom: 8px; color: #1f2937; text-transform: uppercase; letter-spacing: 0.3px;">Lieux et Date de réception</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
              <!-- Date et Heure -->
              <div style="padding-right: 15px; border-right: 1px solid #e5e7eb;">
                <div style="font-size: 11px; color: #6b7280; margin-bottom: 3px;">Date et Heure de livraison</div>
                <div style="font-size: 13px; font-weight: bold; margin-bottom: 4px;">
                  <span style="color: #111827;">Date:</span>
                  <span style="color: #111827; margin-left: 4px;">${format(order.deliveryDate, 'dd/MM/yyyy')}</span>
                </div>
                <div style="font-size: 13px; font-weight: bold;">
                  <span style="color: #111827;">Heure:</span>
                  <span style="color: #111827; margin-left: 4px;">${order.deliveryTime || '-'}</span>
                </div>
              </div>
              <!-- Adresse / Lieu -->
              <div>
                <div style="font-size: 11px; color: #6b7280; margin-bottom: 3px;">Adresse de livraison</div>
                <div style="font-size: 12px; margin-bottom: 4px;">
                  <span style="font-weight: bold; color: #111827;">Mode:</span>
                  <span style="color: #111827; margin-left: 4px;">${order.deliveryType === 'delivery' ? "Livraison à domicile" : 'Retrait sur place'}</span>
                </div>
                <div style="font-size: 12px;">
                  <span style="font-weight: bold; color: #111827;">
                    ${order.deliveryType === 'delivery' ? 'Adresse:' : 'Lieu:'}
                  </span>
                  <span style="color: #111827; margin-left: 4px;">
                    ${order.deliveryType === 'pickup' 
                      ? (order.pickupLocation === 'salon_de_the' ? 'Salon de thé' : 'Point de vente Akouda')
                      : (order.deliveryAddress || client?.address || order.clientAddress || 'N/A')
                    }
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Titre Détails de la commande avant le tableau -->
          <div style="font-size: 12px; font-weight: bold; margin-bottom: 5px; color: #1f2937; border-bottom: 1px solid #e5e7eb; padding-bottom: 2px;">Détails de la commande</div>

          <!-- Tableau des produits -->
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 8px;">
            <thead>
              <tr style="background-color: #f3f4f6;">
                <th style="border: 1px solid #ddd; padding: 4px; text-align: left; font-size: 10px;">Produit</th>
                <th style="border: 1px solid #ddd; padding: 4px; text-align: left; font-size: 10px;">Description</th>
                <th style="border: 1px solid #ddd; padding: 4px; text-align: center; font-size: 10px;">Qtée</th>
                <th style="border: 1px solid #ddd; padding: 4px; text-align: right; font-size: 10px;">Prix Unit.</th>
                <th style="border: 1px solid #ddd; padding: 4px; text-align: right; font-size: 10px;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${order.items.map(item => {
                const product = getProduct(item.productId);
                return `
                  <tr>
                    <td style="border: 1px solid #ddd; padding: 4px; font-size: 10px;">${product?.name || item.productId}</td>
                    <td style="border: 1px solid #ddd; padding: 4px; font-size: 10px;">${item.description || '-'}</td>
                    <td style="border: 1px solid #ddd; padding: 4px; text-align: center; font-size: 10px;">${item.quantity} ${product?.unit || ''}</td>
                    <td style="border: 1px solid #ddd; padding: 4px; text-align: right; font-size: 10px;">${item.unitPrice.toFixed(2)} TND</td>
                    <td style="border: 1px solid #ddd; padding: 4px; text-align: right; font-size: 10px;">${item.total.toFixed(2)} TND</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>

          <!-- Totaux à droite -->
          <div style="text-align: right; margin-top: 6px; font-size: 11px; line-height: 1.4;">
            ${order.discount > 0 ? `<div style="color: #dc2626;"><strong>Remise:</strong> -${order.discount.toFixed(2)} TND</div>` : ''}
            <div style="font-size: 12px; border-top: 1px solid #000; padding-top: 2px; margin-top: 2px;"><strong>Total:</strong> ${order.total.toFixed(2)} TND</div>
            <div><strong>Avance:</strong> ${order.advance.toFixed(2)} TND</div>
            ${order.secondAdvance > 0 ? `<div><strong>2ème Avance:</strong> ${order.secondAdvance.toFixed(2)} TND</div>` : ''}
            <div style="font-size: 12px; font-weight: bold; color: #2563eb; margin-top: 2px;"><strong>Reste à payer:</strong> ${order.remaining.toFixed(2)} TND</div>
          </div>

          <!-- Total en lettres -->
          <div style="margin-top: 8px; font-size: 11px; font-style: italic; color: #374151;">
            <strong>Total en lettres:</strong> ${numberToWords(order.total)}
          </div>

          <!-- Signatures -->
          <div style="margin-top: 14px; display: flex; justify-content: space-between; gap: 12px;">
            <div style="flex: 1; text-align: center;">
              <div style="border-top: 1px solid #000; padding-top: 5px; margin-top: 10px; font-weight: bold; font-size: 10px;">Signature du client</div>
              <div style="margin-top: 45px;"></div>
            </div>
            <div style="flex: 1; text-align: center;">
              <div style="border-top: 1px solid #000; padding-top: 5px; margin-top: 10px; font-weight: bold; font-size: 10px;">Signature du responsable</div>
              <div style="margin-top: 45px;"></div>
            </div>
          </div>

          <!-- Note importante -->
          <div style="margin-top: 8px; padding: 6px; border: 1px solid #e5e7eb; border-radius: 4px; background-color: #f9fafb;">
            <p style="margin: 0; font-size: 9px; color: #374151; line-height: 1.3;">
              <strong>Important:</strong> Veuillez contrôler votre commande, tant en qualité qu'en quantité, avant sa réception. Toute réclamation après livraison ne sera pas acceptée.
            </p>
          </div>

          <!-- Footer -->
          <div style="margin-top: 6px; text-align: center; font-size: 8px; color: #666;">
            <p>Merci de votre confiance - Essoukri Pâtisserie - Généré le ${new Date().toLocaleDateString('fr-FR')}</p>
          </div>
        </div>
      `;

      element.innerHTML = singleCopyHTML;
      document.body.appendChild(element);

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff'
      });

      document.body.removeChild(element);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      for (let copy = 0; copy < 3; copy++) {
        if (copy > 0) {
          pdf.addPage();
        }
        let position = 0;
        let heightLeft = imgHeight;
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
      }

      if (shouldPrint) {
        pdf.autoPrint();
        window.open(pdf.output('bloburl'), '_blank');
      } else {
        pdf.save(`BC-${order.orderNumber}.pdf`);
        toast({
          title: "PDF généré",
          description: `Le bon de commande ${order.orderNumber} a été téléchargé en PDF (3 exemplaires)`,
        });
      }

    } catch (error) {
      console.error('Erreur lors de la génération du PDF:', error);
      toast({
        title: "Erreur",
        description: `Impossible de ${shouldPrint ? 'imprimer' : 'générer'} le PDF`,
        variant: "destructive"
      });
    }
  };

  const openEditDialog = (item: any) => {
    setEditingItem(item);
    setNewQuantity(item.quantity);
    setNewDescription(item.description || '');
    setIsEditProductDialogOpen(true);
  };

  const openPaymentDialog = () => {
    setNewAdvance(order?.advance || 0);
    setNewSecondAdvance(order?.secondAdvance || 0);
    setIsPaymentDialogOpen(true);
  };

  const getOrderLaboratories = (order: any) => {
    const labMapping: Record<string, string> = {
      'Salé': 'Laboratoire salés',
      'Traditionnel': 'Labo traditionnel',
      'Biscuit': 'Laboratoire biscuit',
      'Pain/Viennoiserie': 'Viennoiserie',
      'Pâtisserie Fine': 'Laboratoire cheese',
      'Gâteaux Français': 'Laboratoire gâteaux français',
      'Cakes': 'Laboratoire cake',
      'Tartes': 'Laboratoire tarte',
      'Gâteaux Tunisiens': 'Laboratoire gâteaux tunisiens',
    };

    const laboratories = new Set<string>();
    order.items.forEach((item: any) => {
      const product = products.find(p => p.id === item.productId);
      if (product && labMapping[product.category]) {
        laboratories.add(labMapping[product.category]);
      }
    });
    
    return Array.from(laboratories);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p>Chargement de la commande...</p>
      </div>
    );
  }

  if (!order) {
    notFound();
  }

  const normalizedOrderStatus = order.status === 'Saisi' ? 'en_attente' : order.status;
  const isPendingAdminValidation = normalizedOrderStatus === 'en_attente';
  const canEditValidatedOrder = !isPendingAdminValidation && (role === 'Admin' || role === 'Sales');
  const canAdminValidateOrder = role === 'Admin' && isPendingAdminValidation;
  const canManageStatuses = role === 'Admin' && !isPendingAdminValidation;
  const canDeliverOrder = role === 'Sales' && normalizedOrderStatus === 'pret';

  const client = clients.find(c => c.id === order.clientId);
  const getProduct = (productId: string) => products.find(p => p.id === productId);
  
  return (
    <div className="flex-1 space-y-4 p-3 sm:p-4 md:p-8">
       {/* Composant caché pour l'impression */}
       <div style={{ position: 'absolute', left: '-9999px', top: '-9999px', opacity: 0, pointerEvents: 'none' }}>
            {order && client && <div ref={componentRef}><Invoice order={order} client={client} getProduct={getProduct} /></div>}
       </div>
      
      {/* Header avec boutons */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <Link href="/orders">
            <Button variant="outline" size="sm" className="h-9">
              <ArrowLeft className="mr-2 h-4 w-4" /> Retour
            </Button>
          </Link>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {canAdminValidateOrder && (
            <Button
              size="sm"
              onClick={() => {
                setNewStatus('valide_admin');
                setStatusNote('');
                setIsStatusDialogOpen(true);
              }}
              className="flex-1 min-w-[180px] bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="mr-2 h-4 w-4" /> Valider par l'admin
            </Button>
          )}
          {canManageStatuses && (
            <>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setIsStatusDialogOpen(true)}
                className="flex-1 min-w-[140px]"
              >
                <Settings className="mr-2 h-4 w-4" /> Statut
              </Button>
              {(order.status === 'valide_admin' || order.status === 'Validé' || order.status === 'en_fabrication') && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`/production/production-orders/new?orderId=${order.id}`)}
                  className="flex-1 min-w-[120px]"
                >
                  <Factory className="mr-2 h-4 w-4" /> OF
                </Button>
              )}
            </>
          )}
          {canDeliverOrder && (
            <Button
              size="sm"
              onClick={handleDeliverOrder}
              className="flex-1 min-w-[180px] bg-emerald-600 hover:bg-emerald-700"
            >
              <CheckCircle className="mr-2 h-4 w-4" /> Livrer la commande
            </Button>
          )}
          <Button 
            size="sm" 
            onClick={handlePrint}
            className="flex-1 min-w-[140px] bg-primary"
          >
            <Printer className="mr-2 h-4 w-4" /> Imprimer
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => handleDownload()}
            className="flex-1 min-w-[140px]"
          >
            <Download className="mr-2 h-4 w-4" /> Télécharger
          </Button>
        </div>
      </div>

      {isPendingAdminValidation && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 text-amber-600" />
              <div className="space-y-1">
                <p className="font-medium text-amber-900">Commande en attente de validation admin</p>
                <p className="text-sm text-amber-800">
                  Tant que cette commande reste en `Saisi`, aucune modification, aucun paiement modifié
                  et aucun OF ne doivent être créés.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Grille principale */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Contenu principal */}
        <div className="md:col-span-2 space-y-6">
          {/* Carte commande */}
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight">Commande {order.orderNumber}</h1>
                  <p className="text-sm text-muted-foreground mt-1">Date de commande: {format(order.orderDate, 'dd/MM/yyyy')}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Passée par: {creatorInfo.name || '-'}
                    {creatorInfo.email ? ` (${creatorInfo.email})` : ''}
                  </p>
                </div>
                <Badge variant="outline" className={cn("text-sm sm:text-base border-transparent w-fit", statusColors[order.status])}>
                  {dbToLabel[order.status] || order.status}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base sm:text-lg font-semibold">Produits commandés</h3>
                {canEditValidatedOrder && (
                  <Button 
                    onClick={() => setIsAddProductDialogOpen(true)}
                    size="sm"
                    className="h-8"
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Ajouter
                  </Button>
                )}
              </div>
              
              {/* Version desktop */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">Image</TableHead>
                      <TableHead>Produit</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Quantité</TableHead>
                      <TableHead className="text-right">Prix Unitaire</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.items.map(item => {
                      const product = getProduct(item.productId);
                      return (
                      <TableRow key={item.id}>
                          <TableCell>
                              {product && <ProductImage src={product.imageUrl} alt={product.name} width={64} height={64} className="rounded-md" />}
                          </TableCell>
                          <TableCell>{product?.name || 'N/A'}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{item.description}</TableCell>
                          <TableCell className="text-right">{item.quantity} {product?.unit}</TableCell>
                          <TableCell className="text-right">{item.unitPrice.toFixed(2)} TND</TableCell>
                          <TableCell className="text-right font-medium">{item.total.toFixed(2)} TND</TableCell>
                      </TableRow>
                  )})}
                  </TableBody>
                </Table>
              </div>
              
              {/* Version mobile */}
              <div className="md:hidden space-y-3">
                {order.items.map(item => {
                  const product = getProduct(item.productId);
                  return (
                    <Card key={item.id} className="overflow-hidden">
                      <CardContent className="p-4">
                        <div className="flex gap-3">
                          <div className="flex-shrink-0">
                            {product && (
                              <ProductImage 
                                src={product.imageUrl} 
                                alt={product.name} 
                                width={80} 
                                height={80} 
                                className="rounded-md"
                              />
                            )}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start mb-2">
                              <h4 className="font-semibold text-sm truncate">
                                {product?.name || 'N/A'}
                              </h4>
                              <div className="text-right">
                                <div className="font-bold text-primary">
                                  {item.total.toFixed(2)} TND
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {item.unitPrice.toFixed(2)} TND/u
                                </div>
                              </div>
                            </div>
                            
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Quantité:</span>
                                <span className="font-medium">
                                  {item.quantity} {product?.unit}
                                </span>
                              </div>
                              
                              {item.description && (
                                <div>
                                  <span className="text-muted-foreground">Description:</span>
                                  <p className="text-xs mt-1">{item.description}</p>
                                </div>
                              )}
                            </div>
                            
                            {canEditValidatedOrder && (
                              <div className="flex gap-2 mt-3 pt-3 border-t">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditDialog(item);
                                  }}
                                  className="h-7 text-xs flex-1"
                                >
                                  <Edit className="mr-1 h-3 w-3" />
                                  Modifier
                                </Button>
                                {role === 'Admin' && (
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteProduct(item.id);
                                    }}
                                    className="h-7 text-xs flex-1"
                                  >
                                    <Trash2 className="mr-1 h-3 w-3" />
                                    Supprimer
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Carte paiement */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex justify-between items-center text-base">
                <span>Paiement</span>
                {canEditValidatedOrder && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={openPaymentDialog}
                    className="h-7 text-xs"
                  >
                    <DollarSign className="mr-1 h-3 w-3" />
                    Modifier
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="hidden md:grid grid-cols-2 gap-4">
                <div className="text-lg text-right">
                  <span className="text-muted-foreground">Total de la commande: </span>
                  <span className="font-bold">{order.total.toFixed(2)} TND</span>
                </div>
                {order.discount > 0 && (
                  <div className="text-lg text-destructive text-right">
                    <span className="text-muted-foreground">Remise: </span>
                    <span className="font-bold">- {order.discount.toFixed(2)} TND</span>
                  </div>
                )}
                <div className="text-lg text-right">
                  <span className="text-muted-foreground">Avance payée: </span>
                  <span className="font-bold">{order.advance.toFixed(2)} TND</span>
                </div>
                {order.secondAdvance > 0 && (
                  <div className="text-lg text-right">
                    <span className="text-muted-foreground">2ème Avance payée: </span>
                    <span className="font-bold">{order.secondAdvance.toFixed(2)} TND</span>
                  </div>
                )}
                <div className="text-2xl text-right col-span-2">
                  <span className="text-muted-foreground">Reste à payer: </span>
                  <span className="font-bold text-primary">{order.remaining.toFixed(2)} TND</span>
                </div>
              </div>
              
              {/* Version mobile */}
              <div className="md:hidden space-y-3">
                <div className="flex justify-between items-center p-3 bg-card border rounded-lg">
                  <div>
                    <div className="text-sm font-medium">Total commande</div>
                    {order.discount > 0 && (
                      <div className="text-xs text-destructive mt-1">
                        Remise: -{order.discount.toFixed(2)} TND
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">{order.total.toFixed(2)} TND</div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Avance payée</span>
                    <span className="font-semibold">{order.advance.toFixed(2)} TND</span>
                  </div>
                  
                  {order.secondAdvance > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-sm">2ème avance</span>
                      <span className="font-semibold">{order.secondAdvance.toFixed(2)} TND</span>
                    </div>
                  )}
                </div>
                
                <div className="border-t pt-3 mt-3 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-base font-semibold">Reste à payer</span>
                    <span className={`text-xl font-bold ${order.remaining > 0 ? 'text-primary' : 'text-green-600'}`}>
                      {order.remaining.toFixed(2)} TND
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Facture:</span>
                    <Badge variant="outline" className={cn(
                      "text-xs",
                      order.needsInvoice 
                        ? 'bg-blue-100 text-blue-800 border-blue-200' 
                        : 'bg-gray-100 text-gray-600 border-gray-200'
                    )}>
                      {order.needsInvoice ? 'Avec facture' : 'Sans facture'}
                    </Badge>
                  </div>
                  
                  {order.paymentType && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">Paiement:</span>
                      <Badge variant="outline" className="text-xs bg-gray-100 text-gray-600 border-gray-200">
                        {order.paymentType === 'especes' ? 'Espèces' :
                         order.paymentType === 'carte' ? 'Carte' :
                         order.paymentType === 'cheque' ? 'Chèque' :
                         order.paymentType === 'virement' ? 'Virement' :
                         order.paymentType}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Carte client */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Client</CardTitle>
            </CardHeader>
            {client && (
              <CardContent className="space-y-2">
                <div className="font-semibold text-base">{client.name}</div>
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground min-w-[60px]">Téléphone:</span>
                    <span>{client.phone || client.contact}</span>
                  </div>
                  {client.phone2 && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground min-w-[60px]">Téléphone 2:</span>
                      <span>{client.phone2}</span>
                    </div>
                  )}
                  <div className="flex items-start gap-2">
                    <span className="text-muted-foreground min-w-[60px]">Adresse:</span>
                    <span className="flex-1">{client.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground min-w-[60px]">Contact:</span>
                    <span>{client.contact}</span>
                  </div>
                  {client.taxId && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground min-w-[60px]">Matricule:</span>
                      <span>{client.taxId}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            )}
          </Card>

          {/* Carte livraison */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Livraison</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="font-semibold text-base">
                {format(order.deliveryDate, 'dd/MM/yyyy')}
              </div>
              {order.deliveryTime && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Heure: </span>
                  <span className="font-medium">{order.deliveryTime}</span>
                </div>
              )}
              <div className="text-sm">
                <span className="text-muted-foreground">Mode: </span>
                <span className="font-medium">{order.deliveryType === 'delivery' ? "Livraison à l'adresse" : 'Retrait sur place'}</span>
              </div>
              {order.deliveryType === 'pickup' ? (
                <div className="text-sm">
                  <span className="text-muted-foreground">Lieu: </span>
                  <span className="font-medium">{order.pickupLocation === 'salon_de_the' ? 'Salon de thé' : 'Point de vente Akouda'}</span>
                </div>
              ) : (
                order.deliveryAddress && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Adresse de livraison: </span>
                    <span className="font-medium">{order.deliveryAddress}</span>
                  </div>
                )
              )}
              {client && order.deliveryType !== 'delivery' && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Adresse client: </span>
                  <span>{client.address}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Historique des statuts */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Historique des Statuts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.statusHistory.map((statusChange, index) => (
                <div key={index} className="p-3 border rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="outline" 
                        className={cn(
                          "border-transparent text-xs",
                          statusColors[statusChange.status]
                        )}
                      >
                        {dbToLabel[statusChange.status] || statusChange.status}
                      </Badge>
                      {statusChange.changedBy && (
                        <span className="text-[10px] text-muted-foreground italic">
                          par {statusChange.changedBy}
                        </span>
                      )}
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <div>{format(statusChange.timestamp, 'dd/MM/yyyy')}</div>
                      <div>{format(statusChange.timestamp, 'HH:mm')}</div>
                    </div>
                  </div>
                  {statusChange.note && (
                    <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                      {statusChange.note}
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Historique des modifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.modificationHistory && order.modificationHistory.length > 0 ? (
                order.modificationHistory.map((modification) => (
                  <div key={modification.id} className="rounded-lg border p-3">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <Badge variant="secondary">
                        {modificationTypeLabels[modification.type] || modification.type}
                      </Badge>
                      <div className="text-right text-xs text-muted-foreground">
                        <div>{format(modification.modifiedAt, 'dd/MM/yyyy')}</div>
                        <div>{format(modification.modifiedAt, 'HH:mm')}</div>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground">{modification.description}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Aucune modification enregistrée pour cette commande.</p>
              )}
            </CardContent>
          </Card>

          {/* Statuts des ordres de fabrication */}
          <OrderProductionStatus orderId={order.id} />

          {/* Carte livraison finale */}
          {order.status === 'livre' && (
            <Card className="border-green-300 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-green-50 to-green-100/50">
                <CardTitle className="flex items-center gap-2 text-green-800">
                  <CheckCircle className="h-5 w-5" />
                  Livraison Finale
                </CardTitle>
                <CardDescription>
                  Commande livrée le {format(order.deliveryDate, 'dd/MM/yyyy')}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-medium text-gray-700">Total commande</span>
                    <span className="text-lg font-bold">{order.total.toFixed(2)} TND</span>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="text-sm font-medium text-blue-700">Avance payée</span>
                    <span className="text-base font-semibold text-blue-800">{order.advance.toFixed(2)} TND</span>
                  </div>

                  {order.secondAdvance > 0 && (
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="text-sm font-medium text-blue-700">2ème Avance</span>
                      <span className="text-base font-semibold text-blue-800">{order.secondAdvance.toFixed(2)} TND</span>
                    </div>
                  )}

                  <div className={cn(
                    "flex justify-between items-center p-4 rounded-lg border-2",
                    order.remaining > 0
                      ? "bg-red-50 border-red-200"
                      : "bg-green-50 border-green-200"
                  )}>
                    <span className={cn(
                      "text-base font-bold",
                      order.remaining > 0 ? "text-red-800" : "text-green-800"
                    )}>
                      Reste à payer
                    </span>
                    <span className={cn(
                      "text-2xl font-bold",
                      order.remaining > 0 ? "text-red-600" : "text-green-600"
                    )}>
                      {order.remaining.toFixed(2)} TND
                    </span>
                  </div>

                  {order.remaining === 0 && (
                    <div className="flex items-center justify-center gap-2 p-3 bg-green-100 rounded-lg">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-semibold text-green-700">
                        Paiement complet effectué
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Carte pré-livraison */}
          {order.status === 'pret' && (
            <Card className="border-blue-300 shadow-lg">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100/50">
                <CardTitle className="flex items-center gap-2 text-blue-800">
                  <Clock className="h-5 w-5" />
                  Prêt pour Livraison
                </CardTitle>
                <CardDescription>
                  Date de livraison: {format(order.deliveryDate, 'dd/MM/yyyy')}
                  {order.deliveryTime && ` à ${order.deliveryTime}`}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-medium text-gray-700">Total à payer</span>
                    <span className="text-lg font-bold">{order.total.toFixed(2)} TND</span>
                  </div>

                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                    <span className="text-sm font-medium text-green-700">Déjà payé</span>
                    <span className="text-base font-semibold text-green-800">
                      {(order.advance + order.secondAdvance).toFixed(2)} TND
                    </span>
                  </div>

                  <div className={cn(
                    "flex justify-between items-center p-4 rounded-lg border-2",
                    order.remaining > 0
                      ? "bg-orange-50 border-orange-200"
                      : "bg-green-50 border-green-200"
                  )}>
                    <span className={cn(
                      "text-base font-bold",
                      order.remaining > 0 ? "text-orange-800" : "text-green-800"
                    )}>
                      À payer à la livraison
                    </span>
                    <span className={cn(
                      "text-2xl font-bold",
                      order.remaining > 0 ? "text-orange-600" : "text-green-600"
                    )}>
                      {order.remaining.toFixed(2)} TND
                    </span>
                  </div>
                </div>
                {canDeliverOrder && (
                  <Button onClick={handleDeliverOrder} className="w-full bg-emerald-600 hover:bg-emerald-700">
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Confirmer la livraison
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Dialog pour modifier le statut */}
      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent className="sm:max-w-md mx-4">
          <DialogHeader>
            <DialogTitle>{isPendingAdminValidation ? 'Validation admin de la commande' : 'Modifier le statut de la commande'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-sm text-muted-foreground">
              Commande: {order.orderNumber}
            </div>
            <div className="text-sm">
              Statut actuel: <Badge className={cn("ml-2", statusColors[order.status])}>{dbToLabel[order.status] || order.status}</Badge>
            </div>
            <div>
              <label className="text-sm font-medium">Nouveau statut</label>
              <Select value={newStatus} onValueChange={(value: string) => setNewStatus(value)}>
                <SelectTrigger className="mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {isPendingAdminValidation ? (
                    <>
                      <SelectItem value="valide_admin">Validé par l'admin</SelectItem>
                      <SelectItem value="annule">Annulé</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="en_attente">Saisi</SelectItem>
                      <SelectItem value="valide_admin">Validé par l'admin</SelectItem>
                      <SelectItem value="en_fabrication">En fabrication</SelectItem>
                      <SelectItem value="controle_qualite">Contrôle qualité</SelectItem>
                      <SelectItem value="pret">Prêt</SelectItem>
                      <SelectItem value="livre">Livré</SelectItem>
                      <SelectItem value="annule">Annulé</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">Note (optionnel)</label>
              <Textarea
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder={isPendingAdminValidation ? "Note de validation admin..." : "Raison du changement de statut..."}
                className="mt-2"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStatusDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleStatusChange}>
              <CheckCircle className="mr-2 h-4 w-4" />
              Valider le changement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog pour générer les ordres de fabrication */}
      <Dialog open={isProductionOrdersDialogOpen} onOpenChange={setIsProductionOrdersDialogOpen}>
        <DialogContent className="sm:max-w-2xl mx-4">
          <DialogHeader>
            <DialogTitle>Génération des Ordres de Fabrication</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-sm text-muted-foreground">
              Commande: {order.orderNumber} - {getOrderLaboratories(order).length} laboratoire(s) concerné(s)
            </div>
            
            <div className="space-y-3">
              <h4 className="font-medium">Laboratoires qui vont recevoir un ordre de fabrication:</h4>
              <div className="grid gap-2">
                {getOrderLaboratories(order).map((lab, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-2">
                      <Factory className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{lab}</span>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {order.items.filter((item: any) => {
                        const product = products.find(p => p.id === item.productId);
                        const labMapping: Record<string, string> = {
                          'Salé': 'Laboratoire salés',
                          'Traditionnel': 'Labo traditionnel',
                          'Biscuit': 'Laboratoire biscuit',
                          'Pain/Viennoiserie': 'Viennoiserie',
                          'Pâtisserie Fine': 'Laboratoire cheese',
                          'Gâteaux Français': 'Laboratoire gâteaux français',
                          'Cakes': 'Laboratoire cake',
                          'Tartes': 'Laboratoire tarte',
                          'Gâteaux Tunisiens': 'Laboratoire gâteaux tunisiens',
                        };
                        return product && labMapping[product.category] === lab;
                      }).length} produit(s)
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">
                <strong>Information:</strong> Un ordre de fabrication sera créé pour chaque laboratoire avec les produits correspondants. 
                Chaque ordre devra être validé par l'admin, puis par le contrôle qualité, puis par le contrôle quantité avant la fabrication.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsProductionOrdersDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleGenerateProductionOrders}>
              <Factory className="mr-2 h-4 w-4" />
              Générer les Ordres de Fabrication
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog pour ajouter un produit */}
      <Dialog open={isAddProductDialogOpen} onOpenChange={setIsAddProductDialogOpen}>
        <DialogContent className="sm:max-w-md mx-4">
          <DialogHeader>
            <DialogTitle>Ajouter un produit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="product-select">Produit</Label>
              <Select value={newProductId} onValueChange={setNewProductId}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Sélectionner un produit" />
                </SelectTrigger>
                <SelectContent>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      <div className="flex items-center gap-2">
                        <ProductImage 
                          src={product.imageUrl} 
                          alt={product.name} 
                          width={24} 
                          height={24} 
                          className="rounded" 
                        />
                        {product.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="quantity">Quantité</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={newQuantity}
                onChange={(e) => setNewQuantity(parseInt(e.target.value) || 1)}
                className="mt-2"
              />
            </div>
            
            <div>
              <Label htmlFor="description">Description (optionnel)</Label>
              <Input
                id="description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Description personnalisée..."
                className="mt-2"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddProductDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleAddProduct} disabled={!newProductId || newQuantity < 1}>
              <Plus className="mr-2 h-4 w-4" />
              Ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog pour éditer un produit */}
      <Dialog open={isEditProductDialogOpen} onOpenChange={setIsEditProductDialogOpen}>
        <DialogContent className="sm:max-w-md mx-4">
          <DialogHeader>
            <DialogTitle>Modifier le produit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {editingItem && (
              <>
                <div className="flex items-center gap-3 p-3 border rounded-lg">
                  {(() => {
                    const product = products.find(p => p.id === editingItem.productId);
                    return product ? (
                      <ProductImage 
                        src={product.imageUrl} 
                        alt={product.name} 
                        width={48} 
                        height={48} 
                        className="rounded" 
                      />
                    ) : null;
                  })()}
                  <div>
                    <p className="font-medium">{(() => {
                      const product = products.find(p => p.id === editingItem.productId);
                      return product?.name || 'Produit inconnu';
                    })()}</p>
                    <p className="text-sm text-muted-foreground">
                      Prix unitaire: {(() => {
                        const product = products.find(p => p.id === editingItem.productId);
                        return product?.price.toFixed(2) || '0.00';
                      })()} TND
                    </p>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="edit-quantity">Quantité</Label>
                  <Input
                    id="edit-quantity"
                    type="number"
                    min="1"
                    value={newQuantity}
                    onChange={(e) => setNewQuantity(parseInt(e.target.value) || 1)}
                    className="mt-2"
                  />
                </div>
                
                <div>
                  <Label htmlFor="edit-description">Description (optionnel)</Label>
                  <Input
                    id="edit-description"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Description personnalisée..."
                    className="mt-2"
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditProductDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleEditProduct} disabled={newQuantity < 1}>
              <Edit className="mr-2 h-4 w-4" />
              Modifier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog pour modifier les paiements */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="sm:max-w-md mx-4">
          <DialogHeader>
            <DialogTitle>Modifier les paiements</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-sm text-muted-foreground mb-4">
              Commande: {order.orderNumber} - Total: {order.total.toFixed(2)} TND
            </div>
            
            <div>
              <Label htmlFor="advance">Première avance (TND)</Label>
              <Input
                id="advance"
                type="number"
                min="0"
                max={order.total}
                step="0.01"
                value={newAdvance}
                onChange={(e) => setNewAdvance(parseFloat(e.target.value) || 0)}
                className="mt-2"
              />
            </div>
            
            <div>
              <Label htmlFor="secondAdvance">Deuxième avance (TND)</Label>
              <Input
                id="secondAdvance"
                type="number"
                min="0"
                max={order.total - newAdvance}
                step="0.01"
                value={newSecondAdvance}
                onChange={(e) => setNewSecondAdvance(parseFloat(e.target.value) || 0)}
                className="mt-2"
              />
            </div>

            <div className="bg-muted p-3 rounded-lg space-y-1">
              <div className="flex justify-between text-sm">
                <span>Total commande:</span>
                <span className="font-medium">{order.total.toFixed(2)} TND</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Total avances:</span>
                <span className="font-medium">{(newAdvance + newSecondAdvance).toFixed(2)} TND</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-border">
                <span>Reste à payer:</span>
                <span className={`${(order.total - newAdvance - newSecondAdvance) < 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {(order.total - newAdvance - newSecondAdvance).toFixed(2)} TND
                </span>
              </div>
              {(newAdvance + newSecondAdvance) > order.total && (
                <div className="text-xs text-red-600 mt-2">
                  ⚠️ Le total des avances dépasse le montant de la commande
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaymentDialogOpen(false)}>
              Annuler
            </Button>
            <Button 
              onClick={handlePaymentUpdate}
              disabled={(newAdvance + newSecondAdvance) > order.total}
            >
              <DollarSign className="mr-2 h-4 w-4" />
              Mettre à jour
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
