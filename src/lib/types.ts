export type ProductCategory =
  | 'Labo traditionnel'
  | 'Laboratoire biscuit'
  | 'Viennoiserie'
  | 'Laboratoire cheese'
  | 'Laboratoire gâteaux français'
  | 'Laboratoire cake'
  | 'Laboratoire tarte'
  | 'Laboratoire gâteaux tunisiens'
  | 'Laboratoire salés';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  /** Optional sub-family grouping within a category (e.g., Entremets, Gâteaux classiques) */
  subFamily?: string;
  price: number;
  unit: 'pièce' | 'kg' | 'carton' | 'paquet' | 'litre';
  imageUrl: string;
  description: string;
  'data-ai-hint'?: string;
  /** The ID displayed to the user (e.g. LT0015) if available, otherwise references id */
  displayId?: string;
}

export interface Client {
  id: string;
  name: string;
  taxId: string;
  contact: string;
  phone?: string;
  phone2?: string;
  address: string;
}

export type OrderStatus = 'Saisi' | 'Validé' | 'En fabrication' | 'Terminé' | 'Annulé' | 'valide_admin' | 'en_fabrication' | 'en_attente' | 'livre' | 'pret' | 'controle_qualite' | 'annule' | 'termine';

export type PaymentType = 'virement' | 'espece' | 'cheque' | 'especes' | 'carte';

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  total: number;
  description?: string;
  packId?: string; // ID of the pack this item belongs to
  packItemId?: string; // ID of the pack item (from pack_items table)
  packName?: string; // Name of the pack for display
}

export interface StatusChange {
  status: OrderStatus;
  timestamp: Date;
  note?: string;
  changedBy?: string;
}

export interface OrderModification {
  id: string;
  type: string;
  description: string;
  modifiedAt: Date;
}

export interface Order {
  id: string;
  orderNumber: string;
  clientId: string;
  orderDate: Date;
  deliveryDate: Date;
  deliveryTime?: string;
  status: OrderStatus;
  statusHistory: StatusChange[];
  modificationHistory?: OrderModification[];
  items: OrderItem[];
  total: number;
  discount: number;
  advance: number;
  secondAdvance: number;
  remaining: number;
  paymentType?: PaymentType;
  needsInvoice?: boolean;
  notes?: string;
  labDeliveryHours?: number; // Nouveau: temps de livraison laboratoire (défaut 2h)
  qualityDetails?: OrderQualityDetails; // Nouveau: détails qualité/quantité
  createdBy?: string; // Nom de l'utilisateur qui a créé la commande
  sipa?: boolean;
  std?: boolean;
  space?: boolean;
  superb?: boolean;
  leGourmet?: boolean;
  department?: string;
  deliveryType?: 'pickup' | 'delivery';
  pickupLocation?: 'salon_de_the' | 'point_de_vente_akouda';
  deliveryAddress?: string;
  clientName?: string;
  clientPhone?: string;
  clientPhone2?: string;
  clientTaxId?: string;
  clientAddress?: string;
}

// Nouveaux types pour la validation de production
export type ProductionStatus =
  | 'cree'                    // Créé
  | 'validation_production'   // En attente validation production
  | 'production_validee'      // Production validée
  | 'validation_qualite'      // En attente validation qualité/quantité/hygiène
  | 'qualite_validee'         // Qualité validée
  | 'non_conforme'           // Non conforme
  | 'en_fabrication'         // En fabrication
  | 'production_terminee'     // Production terminée
  | 'termine'                // Terminé (Prêt)
  | 'livre'                  // Livré
  | 'annule';                // Annulé

export type ValidationStatus = 'en_attente' | 'valide' | 'non_conforme';
export type ValidationType = 'production' | 'qualite' | 'quantite' | 'hygiene' | 'delivery';
export type ValidationPriority = 'urgent' | 'high' | 'normal' | 'low';

export interface ProductionValidation {
  id: string;
  productionOrderId: string;
  validationType: ValidationType;
  status: ValidationStatus;
  validatorId?: string;
  validatedAt?: Date;
  notes?: string;

  // Pour les non-conformités
  nonConformityReason?: string;
  correctiveAction?: string;
  correctiveActionProposed?: string; // Solution corrective proposée par service hygiène
  priority?: ValidationPriority;

  createdAt: Date;
  updatedAt: Date;
}

export interface OrderQualityDetails {
  id: string;
  orderId: string;

  // Détails qualitatifs
  qualitySpecifications?: Record<string, any>;
  qualityNotes?: string;
  qualityRequirements?: string;

  // Détails quantitatifs
  quantitySpecifications?: Record<string, any>;
  quantityNotes?: string;
  weightRequirements?: string;
  dimensionsRequirements?: string;

  // Détails d'hygiène (combiné qualité + quantité)
  hygieneRequirements?: string;
  hygieneNotes?: string;
  hygieneCorrectiveActions?: string[]; // Solutions correctives proposées
  canExamineBCWithoutPrice?: boolean;  // Permission d'examiner BC sans prix

  createdAt: Date;
  updatedAt: Date;
}

// Types pour les Packs (ensembles de produits)
export interface PackItem {
  productId: string;
  quantity: number;
  notes?: string;
}

export interface Pack {
  id: string;
  name: string;
  description?: string;
  items: PackItem[];
  totalPrice: number; // Prix total du pack (peut être différent de la somme des produits)
  discount?: number; // Réduction appliquée au pack
  imageUrl?: string;
  isActive: boolean; // Le pack est-il disponible à la vente
  createdAt: Date;
  updatedAt: Date;
  createdBy?: string; // Nom de l'utilisateur qui a créé le pack
}

// Types pour les articles d'ordre de fabrication
export type ItemProductionStatus = 'pending' | 'in_progress' | 'validated' | 'rejected' | 'approved';
export type ItemQualityStatus = 'pending' | 'validated' | 'rejected' | 'approved';
export type ItemHygieneStatus = 'pending' | 'validated' | 'rejected' | 'approved';

export interface ProductionOrderItem {
  id: string;
  productionOrderId?: string;
  productId: string;
  productName?: string;
  quantityRequired?: number;
  quantityProduced?: number;
  quantityRemaining?: number;
  laboratory?: ProductCategory | string;
  specialInstructions?: string;
  notes?: string;
  productionStatus?: ItemProductionStatus;
  productionValidatedAt?: Date;
  productionValidatedBy?: string;
  qualityStatus?: ItemQualityStatus;
  qualityValidatedAt?: Date;
  qualityValidatedBy?: string;
  hygieneStatus?: ItemHygieneStatus;
  hygieneValidatedAt?: Date;
  hygieneValidatedBy?: string;
  hygieneNotes?: string;
  validationNotes?: string;
  productionCompleted?: boolean;
  createdAt?: Date;
  imageUrl?: string;
  unit?: string;
  // For backwards compatibility with existing type
  quantity?: number;
}

// Type pour l'historique des validations d'articles
export interface ProductionItemValidationHistory {
  id: string;
  productionOrderItemId: string;
  validationType: 'production' | 'quality' | 'hygiene';
  action: 'validate' | 'reject' | 'partial_validate';
  oldStatus?: string;
  newStatus?: string;
  quantityValidated?: number;
  notes?: string;
  validatedBy?: string;
  validatedAt: Date;
  createdAt: Date;
}

// Type pour les ordres de fabrication mis à jour
export interface ProductionOrder {
  id: string;
  orderNumber: string;
  title?: string;
  bcOrigins?: Array<{
    orderId: string;
    orderNumber: string;
    percentage: number;
  }>;
  bc_origins?: Array<{
    orderId?: string;
    order_id?: string;
    orderNumber?: string;
    order_number?: string;
    percentage?: number;
  }>;
  laboratory: string;
  status: ProductionStatus;
  priority: ValidationPriority;
  createdAt: Date;
  targetDate: Date;
  items: ProductionOrderItem[];
  qualityApprovedAt?: Date;
  qualityApprovedBy?: string;
  quantityApprovedAt?: Date;
  quantityApprovedBy?: string;
  startedAt?: Date;
  completedAt?: Date;
  notes?: string;
  autoGenerated?: boolean;
  generatedFromDates?: {
    dates: string[];
    includeToday: boolean;
    includeTomorrow: boolean;
  };
}

// Type pour les logs d'audit
export interface AuditLog {
  id: string;
  userId?: string;
  action: string;
  tableName: string;
  recordId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}
