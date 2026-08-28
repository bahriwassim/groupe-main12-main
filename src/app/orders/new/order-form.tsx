'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Search, Trash2, Clock, Package } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { createOrder, getProducts, getPacks } from '@/lib/supabase-service';
import type { Product, Pack } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import ProductImage from '@/components/product-image';
import React from 'react';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';

// Schéma de validation pour un article de commande
const orderItemSchema = z.object({
  productId: z.string().min(1, 'Produit requis'),
  quantity: z.number().min(1, 'Quantité doit être au moins 1'),
  unitPrice: z.number(),
  total: z.number(),
  description: z.string().optional(),
  packId: z.string().optional(),
  packName: z.string().optional(),
});

// Schéma de validation pour le formulaire complet
const formSchema = z.object({
  clientName: z.string().min(1, 'Le nom du client est requis'),
  clientPhone: z.string().optional(),
  clientPhone2: z.string().optional(),
  clientTaxId: z.string().optional(),
  clientAddress: z.string().optional(),
  deliveryDate: z.date({ required_error: 'Date de livraison requise' }),
  deliveryTime: z.string().optional(),
  items: z.array(orderItemSchema).min(1, 'Au moins un article est requis'),
  hasDiscount: z.boolean().default(false),
  discount: z.number().min(0).optional(),
  advance: z.number().min(0).optional(),
  hasSecondAdvance: z.boolean().default(false),
  secondAdvance: z.number().min(0).optional(),
  paymentType: z.enum(['especes', 'carte', 'cheque', 'virement']).optional(),
  needsInvoice: z.boolean().default(false),
  notes: z.string().optional(),
  department: z.enum(['01', '02', '03', '04', '05']).optional(),
  deliveryType: z.enum(['pickup', 'delivery']),
  pickupLocation: z.enum(['salon_de_the', 'point_de_vente_akouda']).optional(),
  deliveryAddress: z.string().optional(),
}).refine((data) => {
  // Si livraison, l'adresse est obligatoire
  if (data.deliveryType === 'delivery') {
    return data.deliveryAddress && data.deliveryAddress.trim().length > 0;
  }
  // Si retrait, le lieu est obligatoire
  if (data.deliveryType === 'pickup') {
    return !!data.pickupLocation;
  }
  return true;
}, {
  message: "Veuillez renseigner les informations de livraison/retrait",
  path: ['deliveryType'],
});

type OrderFormValues = z.infer<typeof formSchema>;

// Modal de sélection de produits
const ProductSelectionModal = ({
  onSelectProduct,
  onOpenChange
}: {
  onSelectProduct: (product: Product) => void;
  onOpenChange: (open: boolean) => void;
}) => {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [products, setProducts] = React.useState<Product[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadProducts = async () => {
      try {
        const productsData = await getProducts();
        setProducts(productsData);
      } catch (error) {
        console.error('Erreur lors du chargement des produits:', error);
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, []);

  const filteredProducts = React.useMemo(() => {
    const normalizedSearch = searchTerm.toLowerCase().trim();
    if (!normalizedSearch) return products;

    return products.filter((product) => (
      product.name.toLowerCase().includes(normalizedSearch) ||
      product.id.toLowerCase().includes(normalizedSearch) ||
      (product.displayId?.toLowerCase().includes(normalizedSearch) ?? false) ||
      product.category.toLowerCase().includes(normalizedSearch)
    ));
  }, [products, searchTerm]);

  return (
    <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
      <DialogHeader>
        <DialogTitle>Sélectionner un produit</DialogTitle>
        <DialogDescription>
          <Input
            placeholder="Rechercher par nom, code (LT0001), UUID ou catégorie..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="mt-4"
          />
        </DialogDescription>
      </DialogHeader>
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <p>Chargement des produits...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex items-center justify-center h-32">
            <p className="text-muted-foreground">Aucun produit trouvé</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map(product => (
              <Card
                key={product.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => {
                  onSelectProduct(product);
                  onOpenChange(false);
                }}
              >
                <CardHeader className="p-0">
                  <ProductImage
                    src={product.imageUrl}
                    alt={product.name}
                    width={200}
                    height={150}
                    className="w-full h-32 object-cover rounded-t-lg"
                  />
                </CardHeader>
                <CardContent className="p-3">
                  <p className="font-semibold text-sm">{product.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{product.description}</p>
                </CardContent>
                <CardFooter className="p-3 flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {product.displayId && (
                      <Badge variant="outline" className="font-mono">
                        {product.displayId}
                      </Badge>
                    )}
                    <Badge variant="secondary" className="truncate">
                      {product.category}
                    </Badge>
                  </div>
                  <span className="font-bold">{product.price.toFixed(2)} TND / {product.unit}</span>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DialogContent>
  );
};

// Modal de sélection de packs
const PackSelectionModal = ({
  onSelectPack,
  onOpenChange,
  products
}: {
  onSelectPack: (pack: Pack) => void;
  onOpenChange: (open: boolean) => void;
  products: Product[];
}) => {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [packs, setPacks] = React.useState<Pack[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadPacks = async () => {
      try {
        const packsData = await getPacks();
        setPacks(packsData.filter(pack => pack.isActive));
      } catch (error) {
        console.error('Erreur lors du chargement des packs:', error);
      } finally {
        setLoading(false);
      }
    };
    loadPacks();
  }, []);

  const filteredPacks = React.useMemo(() => {
    const normalizedSearch = searchTerm.toLowerCase().trim();
    if (!normalizedSearch) return packs;

    return packs.filter((pack) => (
      pack.name.toLowerCase().includes(normalizedSearch) ||
      (pack.description?.toLowerCase().includes(normalizedSearch) ?? false)
    ));
  }, [packs, searchTerm]);

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.name || productId;
  };

  return (
    <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
      <DialogHeader>
        <DialogTitle>Sélectionner un pack</DialogTitle>
        <DialogDescription>
          <Input
            placeholder="Rechercher un pack par nom..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="mt-4"
          />
        </DialogDescription>
      </DialogHeader>
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <p>Chargement des packs...</p>
          </div>
        ) : filteredPacks.length === 0 ? (
          <div className="flex items-center justify-center h-32">
            <p className="text-muted-foreground">Aucun pack trouvé</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPacks.map(pack => (
              <Card
                key={pack.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => {
                  onSelectPack(pack);
                  onOpenChange(false);
                }}
              >
                <CardHeader className="p-3 pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    {pack.name}
                  </CardTitle>
                  {pack.description && (
                    <CardDescription className="text-xs">
                      {pack.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-xs text-muted-foreground mb-2">
                    <p className="font-medium mb-1">Contient {pack.items.length} produit{pack.items.length > 1 ? 's' : ''} :</p>
                    <div className="space-y-1">
                      {pack.items.slice(0, 3).map((item, idx) => (
                        <p key={idx}>
                          • {getProductName(item.productId)} × {item.quantity}
                        </p>
                      ))}
                      {pack.items.length > 3 && (
                        <p>+ {pack.items.length - 3} autre{pack.items.length - 3 > 1 ? 's' : ''}</p>
                      )}
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="p-3 pt-0 flex justify-between items-center">
                  <span className="font-bold text-lg text-primary">
                    {pack.totalPrice.toFixed(2)} TND
                  </span>
                  {pack.discount && pack.discount > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      -{pack.discount.toFixed(2)} TND
                    </Badge>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DialogContent>
  );
};

// Composant principal du formulaire
export default function OrderForm() {
  const { toast } = useToast();
  const router = useRouter();
  const { user } = useAuth();
  const [isProductModalOpen, setProductModalOpen] = React.useState(false);
  const [isPackModalOpen, setPackModalOpen] = React.useState(false);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [packs, setPacks] = React.useState<Pack[]>([]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Charger les produits et packs au montage
  React.useEffect(() => {
    const loadData = async () => {
      try {
        const [productsData, packsData] = await Promise.all([
          getProducts(),
          getPacks()
        ]);
        setProducts(productsData);
        setPacks(packsData.filter(pack => pack.isActive));
      } catch (error) {
        console.error('Erreur lors du chargement des données:', error);
        toast({
          title: "Erreur",
          description: "Impossible de charger les produits ou packs",
          variant: "destructive"
        });
      }
    };
    loadData();
  }, [toast]);

  // Initialiser le formulaire avec React Hook Form et Zod
  const form = useForm<OrderFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientName: '',
      clientPhone: '',
      clientPhone2: '',
      clientTaxId: '',
      clientAddress: '',
      deliveryDate: new Date(),
      deliveryTime: '12:00',
      items: [],
      advance: 0,
      secondAdvance: 0,
      discount: 0,
      paymentType: 'especes',
      needsInvoice: false,
      notes: '',
      hasDiscount: false,
      hasSecondAdvance: false,
      department: undefined,
      deliveryType: 'pickup',
      pickupLocation: 'salon_de_the',
      deliveryAddress: '',
    },
  });

  // Gérer les articles avec useFieldArray
  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  // Watchers pour calculer les totaux en temps réel
  const watchItems = form.watch('items');
  const watchAdvance = form.watch('advance');
  const watchSecondAdvance = form.watch('secondAdvance');
  const watchDiscount = form.watch('discount');
  const watchHasDiscount = form.watch('hasDiscount');
  const watchHasSecondAdvance = form.watch('hasSecondAdvance');

  // Calculs des totaux
  const subtotal = watchItems.reduce((sum, item) => sum + item.total, 0);
  const total = subtotal - (watchHasDiscount ? (watchDiscount || 0) : 0);
  const remaining = total - (watchAdvance || 0) - (watchHasSecondAdvance ? (watchSecondAdvance || 0) : 0);

  // Fonction de soumission du formulaire
  async function onSubmit(data: OrderFormValues) {
    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      const createdByName = user?.name;
      const createdByEmail = user?.email;

      // Préparer les données de commande
    const orderData = {
        clientId: 'new',
        clientName: data.clientName,
        clientPhone: data.clientPhone,
        clientPhone2: data.clientPhone2,
        clientTaxId: data.clientTaxId,
        clientAddress: data.clientAddress,
        deliveryDate: data.deliveryDate,
        deliveryTime: data.deliveryTime,
        items: data.items,
        total,
        discount: data.hasDiscount ? (data.discount || 0) : 0,
        advance: data.advance || 0,
        secondAdvance: data.hasSecondAdvance ? (data.secondAdvance || 0) : 0,
        paymentType: data.paymentType,
        needsInvoice: data.needsInvoice,
        notes: data.notes,
        createdByName,
        createdByEmail,
        sipa: data.department === '01',
        std: data.department === '02',
        space: data.department === '03',
        superb: data.department === '04',
        leGourmet: data.department === '05',
        department: data.department,
        deliveryType: data.deliveryType,
        pickupLocation: data.pickupLocation,
        deliveryAddress: data.deliveryAddress
      };

      console.log('📋 Données du formulaire:', data);
      console.log('📦 Données envoyées à createOrder:', orderData);
      console.log('📊 Détails des articles:', JSON.stringify(data.items, null, 2));
      console.log('💰 Calculs:', {
        subtotal,
        discount: data.hasDiscount ? (data.discount || 0) : 0,
        total,
        advance: data.advance || 0,
        secondAdvance: data.hasSecondAdvance ? (data.secondAdvance || 0) : 0,
        remaining
      });

      // Créer la commande
      const newOrder = await createOrder(orderData);

      if (newOrder) {
        toast({
          title: "Commande créée",
          description: `Le bon de commande ${newOrder.orderNumber} pour ${data.clientName} a été enregistré avec succès.`,
        });

        form.reset();
        router.push(`/orders/${newOrder.id}`);
      } else {
        throw new Error('Aucune commande retournée');
      }
    } catch (error: any) {
      console.error('❌ ERREUR lors de la création:', error);

      let errorMessage = "Une erreur est survenue lors de la création de la commande.";

      if (error?.message) {
        errorMessage = error.message;
      }

      if (error?.details) {
        errorMessage += `\n\nDétails: ${error.details}`;
      }

      if (error?.hint) {
        errorMessage += `\n\nSuggestion: ${error.hint}`;
      }

      toast({
        title: "Erreur de création",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // Ajouter un produit au formulaire
  const addProduct = (product: Product) => {
    append({
      productId: product.id,
      quantity: 1,
      unitPrice: product.price,
      total: product.price,
      description: '',
    });
  };

  // Ajouter un pack au formulaire
  const addPack = (pack: Pack) => {
    // Calculate the price per item based on the pack's total price
    // Or use the individual product prices? Let's let the user choose by making the prices customizable!
    pack.items.forEach(packItem => {
      const product = products.find(p => p.id === packItem.productId);
      if (product) {
        append({
          productId: product.id,
          quantity: packItem.quantity,
          unitPrice: product.price,
          total: product.price * packItem.quantity,
          description: '',
          packId: pack.id,
          packName: pack.name,
        });
      }
    });
    toast({
      title: "Pack ajouté",
      description: `Le pack "${pack.name}" a été ajouté à la commande`,
    });
  };

  // Récupérer un produit par son ID
  const getProduct = (productId: string) => products.find((p) => p.id === productId);

  // Gérer le changement de quantité
  const handleQuantityChange = (index: number, quantity: number) => {
    const unitPrice = form.getValues(`items.${index}.unitPrice`);
    update(index, {
      ...form.getValues(`items.${index}`),
      quantity: quantity,
      total: unitPrice * quantity,
    });
  };

  return (
    <Form {...form}>
      <Dialog open={isProductModalOpen} onOpenChange={setProductModalOpen}>
        <ProductSelectionModal onSelectProduct={addProduct} onOpenChange={setProductModalOpen} />
      </Dialog>
      <Dialog open={isPackModalOpen} onOpenChange={setPackModalOpen}>
        <PackSelectionModal onSelectPack={addPack} onOpenChange={setPackModalOpen} products={products} />
      </Dialog>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Section: Informations Client */}
        <Card>
          <CardHeader>
            <CardTitle>Informations Client</CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="clientName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom du client *</FormLabel>
                  <FormControl>
                    <Input placeholder="Nom complet" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="clientPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Téléphone</FormLabel>
                  <FormControl>
                    <Input placeholder="Numéro de téléphone" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="clientPhone2"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Téléphone 2 (optionnel)</FormLabel>
                  <FormControl>
                    <Input placeholder="Deuxième numéro" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="clientTaxId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>M.F (Matricule Fiscal)</FormLabel>
                  <FormControl>
                    <Input placeholder="Matricule fiscal" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="clientAddress"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Adresse</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Adresse complète du client" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Section: Détails de Livraison */}
        <Card>
          <CardHeader>
            <CardTitle>Détails de Livraison</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="deliveryDate"
                render={({ field }) => {
                  const [tempDate, setTempDate] = React.useState<Date | undefined>(field.value);
                  const [isPopoverOpen, setIsPopoverOpen] = React.useState(false);

                  const handleConfirm = () => {
                    if (tempDate) {
                      field.onChange(tempDate);
                      setIsPopoverOpen(false);
                    }
                  };

                  const handleCancel = () => {
                    setTempDate(field.value);
                    setIsPopoverOpen(false);
                  };

                  return (
                    <FormItem className="flex flex-col">
                      <FormLabel>Date de Livraison *</FormLabel>
                      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={'outline'}
                              className={cn(
                                'w-full pl-3 text-left font-normal',
                                !field.value && 'text-muted-foreground'
                              )}
                            >
                              {field.value ? (
                                format(field.value, 'dd/MM/yyyy')
                              ) : (
                                <span>Choisissez une date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={tempDate}
                            onSelect={setTempDate}
                            disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                            initialFocus
                          />
                          <div className="flex gap-2 p-3 border-t">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleCancel}
                              className="flex-1"
                            >
                              Annuler
                            </Button>
                            <Button
                              size="sm"
                              onClick={handleConfirm}
                              disabled={!tempDate}
                              className="flex-1"
                            >
                              Confirmer
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              <FormField
                control={form.control}
                name="deliveryTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Heure de Livraison</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input type="time" className="pl-10" {...field} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="deliveryType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type de réception</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choisissez le type de réception" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="pickup">Retrait sur place</SelectItem>
                        <SelectItem value="delivery">Livraison à l'adresse</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.watch('deliveryType') === 'pickup' ? (
                <FormField
                  control={form.control}
                  name="pickupLocation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Lieu de retrait</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choisissez le lieu de retrait" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="salon_de_the">Salon de thé</SelectItem>
                          <SelectItem value="point_de_vente_akouda">Point de vente Akouda</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : (
                <FormField
                  control={form.control}
                  name="deliveryAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Adresse de livraison</FormLabel>
                      <FormControl>
                        <Input placeholder="Entrez l'adresse complète de livraison" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Section: Articles */}
        <Card>
          <CardHeader>
            <CardTitle>Articles de la commande</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {fields.map((field, index) => {
                const product = getProduct(field.productId);
                return (
                  <div key={field.id} className="flex flex-col gap-4 p-4 border rounded-lg bg-muted/30">
                    <div className="flex gap-4 items-start">
                      {product && (
                        <ProductImage
                          src={product.imageUrl}
                          alt={product.name}
                          width={80}
                          height={80}
                          className="rounded-md object-cover"
                        />
                      )}
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="col-span-2">
                          <FormLabel>Désignation</FormLabel>
                          <p className="font-semibold">{product?.name}</p>
                          <p className="text-xs text-muted-foreground">{product?.category}</p>
                          {field.packName && (
                            <Badge variant="outline" className="mt-1 text-xs">
                              <Package className="h-3 w-3 mr-1" />
                              {field.packName}
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-end gap-2">
                          <div className="flex-grow">
                            <FormLabel>Quantité</FormLabel>
                            <Input
                              type="number"
                              min="1"
                              step="any"
                              {...form.register(`items.${index}.quantity`, {
                                valueAsNumber: true,
                                onChange: (e) => {
                                  const raw = e.target.value;
                                  if (raw === '' || raw === '-') return;
                                  const newQty = parseFloat(raw);
                                  if (Number.isNaN(newQty)) return;
                                  const currentUnitPrice = form.getValues(`items.${index}.unitPrice`) ?? 0;
                                  form.setValue(`items.${index}.quantity`, newQty, { shouldDirty: true });
                                  form.setValue(`items.${index}.total`, (currentUnitPrice || 0) * newQty, { shouldDirty: true, shouldValidate: false });
                                }
                              })}
                            />
                          </div>
                          {product && <span className="text-sm pb-2">({product.unit})</span>}
                        </div>

                        <div className="flex items-end gap-2">
                          <div className="flex-grow">
                            <FormLabel>Prix unitaire</FormLabel>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              {...form.register(`items.${index}.unitPrice`, {
                                valueAsNumber: true,
                                onChange: (e) => {
                                  const raw = e.target.value;
                                  if (raw === '' || raw === '-') return;
                                  const newPrice = parseFloat(raw);
                                  if (Number.isNaN(newPrice)) return;
                                  const currentQty = form.getValues(`items.${index}.quantity`) || 1;
                                  form.setValue(`items.${index}.unitPrice`, newPrice, { shouldDirty: true });
                                  form.setValue(`items.${index}.total`, currentQty * newPrice, { shouldDirty: true, shouldValidate: false });
                                }
                              })}
                            />
                          </div>
                          <span className="text-sm pb-2 text-muted-foreground">TND</span>
                        </div>

                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">Total</p>
                          <p className="font-semibold text-lg">{field.total.toFixed(2)} TND</p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <FormField
                      control={form.control}
                      name={`items.${index}.description`}
                      render={({ field: formField }) => (
                        <FormItem>
                          <FormLabel>Description / Personnalisation (optionnel)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Ajouter une note ou une personnalisation pour cet article..."
                              {...formField}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2 mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setProductModalOpen(true)}
              >
                <Search className="mr-2 h-4 w-4" />
                Parcourir les produits
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPackModalOpen(true)}
              >
                <Package className="mr-2 h-4 w-4" />
                Ajouter un pack
              </Button>
            </div>

            {form.formState.errors.items && (
              <FormMessage className="mt-2">
                Veuillez ajouter au moins un produit à la commande
              </FormMessage>
            )}
          </CardContent>
        </Card>

        {/* Section: Paiement */}
        <Card>
          <CardHeader>
            <CardTitle>Informations de Paiement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="advance"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <FormLabel>Avance (TND)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      {...field}
                      onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="hasDiscount"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="font-normal">
                    Appliquer une remise
                  </FormLabel>
                </FormItem>
              )}
            />

            {watchHasDiscount && (
              <FormField
                control={form.control}
                name="discount"
                render={({ field }) => (
                  <FormItem className="max-w-xs">
                    <FormLabel>Montant de la remise (TND)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        {...field}
                        onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="hasSecondAdvance"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="font-normal">
                    Ajouter une deuxième avance
                  </FormLabel>
                </FormItem>
              )}
            />

            {watchHasSecondAdvance && (
              <FormField
                control={form.control}
                name="secondAdvance"
                render={({ field }) => (
                  <FormItem className="max-w-xs">
                    <FormLabel>Montant de la 2ème avance (TND)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        {...field}
                        onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="paymentType"
              render={({ field }) => (
                <FormItem className="max-w-xs">
                  <FormLabel>Type de paiement</FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir le type de paiement" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="especes">Espèces</SelectItem>
                        <SelectItem value="carte">Carte</SelectItem>
                        <SelectItem value="cheque">Chèque</SelectItem>
                        <SelectItem value="virement">Virement</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="needsInvoice"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormLabel className="font-normal">
                    Avec facture
                  </FormLabel>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Département</FormLabel>
                  <div className="grid grid-cols-2 gap-4">
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <input
                          type="radio"
                          value="01"
                          checked={field.value === "01"}
                          onChange={(e) => field.onChange(e.target.value)}
                          className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </FormControl>
                      <FormLabel className="font-normal">01 - SIPA</FormLabel>
                    </FormItem>
                    
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <input
                          type="radio"
                          value="02"
                          checked={field.value === "02"}
                          onChange={(e) => field.onChange(e.target.value)}
                          className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </FormControl>
                      <FormLabel className="font-normal">02 - STD</FormLabel>
                    </FormItem>
                    
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <input
                          type="radio"
                          value="03"
                          checked={field.value === "03"}
                          onChange={(e) => field.onChange(e.target.value)}
                          className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </FormControl>
                      <FormLabel className="font-normal">03 - Space</FormLabel>
                    </FormItem>
                    
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <input
                          type="radio"
                          value="04"
                          checked={field.value === "04"}
                          onChange={(e) => field.onChange(e.target.value)}
                          className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </FormControl>
                      <FormLabel className="font-normal">04 - Superb</FormLabel>
                    </FormItem>
                    
                    <FormItem className="flex items-center space-x-3 space-y-0">
                      <FormControl>
                        <input
                          type="radio"
                          value="05"
                          checked={field.value === "05"}
                          onChange={(e) => field.onChange(e.target.value)}
                          className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </FormControl>
                      <FormLabel className="font-normal">05 - Le Gourmet</FormLabel>
                    </FormItem>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes supplémentaires (optionnel)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Notes, instructions spéciales, etc..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>

          <CardFooter className="flex flex-col gap-4 pt-6 border-t">
            {/* Summary section */}
            <div className="w-full space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Sous-total:</span>
                <span className="font-bold">{subtotal.toFixed(2)} TND</span>
              </div>

              {watchHasDiscount && watchDiscount && watchDiscount > 0 && (
                <div className="flex justify-between items-center text-destructive">
                  <span className="text-muted-foreground">Remise:</span>
                  <span className="font-bold">- {watchDiscount.toFixed(2)} TND</span>
                </div>
              )}

              <div className="flex justify-between items-center border-t pt-2">
                <span className="text-muted-foreground">Total:</span>
                <span className="font-bold text-primary text-lg">{total.toFixed(2)} TND</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Avance(s) versée(s):</span>
                <span className="font-medium">
                  {((watchAdvance || 0) + (watchHasSecondAdvance ? (watchSecondAdvance || 0) : 0)).toFixed(2)} TND
                </span>
              </div>

              <div className="flex justify-between items-center border-t pt-2">
                <span className="text-muted-foreground">Reste à payer:</span>
                <span className={`font-bold text-lg ${remaining > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                  {remaining.toFixed(2)} TND
                </span>
              </div>
            </div>
          </CardFooter>
        </Card>

        {/* Bouton de soumission */}
        <div className="flex flex-col sm:flex-row justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            className="w-full sm:w-auto"
          >
            Annuler
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || fields.length === 0}
            className="w-full sm:w-auto"
          >
            {isSubmitting ? 'Enregistrement...' : 'Enregistrer le Bon de Commande'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
