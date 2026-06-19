'use client'

import { useState, useEffect, useMemo } from 'react';
import { CheckCircle, XCircle, Clock, AlertTriangle, Factory, Shield, Scale, ChevronRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { useRole } from '@/hooks/use-role';
import { VerticalStepper, type Step } from '@/components/ui/vertical-stepper';
import type { ProductionValidation, ValidationStatus, ValidationType, ValidationPriority } from '@/lib/types';
import {
  getProductionValidations,
  createProductionValidation,
  updateProductionValidation,
  updateProductionOrderStatus,
  type ProductionOrder
} from '@/lib/supabase-service';
import { cn } from '@/lib/utils';

interface ProductionValidationWorkflowProps {
  productionOrderId: string;
  currentStatus: string;
  onStatusChange?: (newStatus: string) => void;
  linkedOrderSummaries?: Array<{
    id: string;
    orderNumber: string;
    clientName: string;
    deliveryDate?: Date;
    deliveryTime?: string;
    status?: string;
    notes?: string;
    items?: Array<{
      id: string;
      productName?: string;
      quantity?: number;
      unit?: string;
      description?: string;
    }>;
  }>;
}

export function ProductionValidationWorkflow({
  productionOrderId,
  currentStatus,
  onStatusChange,
  linkedOrderSummaries = []
}: ProductionValidationWorkflowProps) {
  const [validations, setValidations] = useState<ProductionValidation[]>([]);
  const [loading, setLoading] = useState(true);
  const [isValidationDialogOpen, setIsValidationDialogOpen] = useState(false);
  const [currentValidationType, setCurrentValidationType] = useState<ValidationType>('production');
  const { toast } = useToast();
  const { role } = useRole();

  // Form state
  const [validationForm, setValidationForm] = useState({
    status: 'en_attente' as ValidationStatus,
    notes: '',
    nonConformityReason: '',
    correctiveAction: '',
    priority: 'normal' as ValidationPriority,
    confirmProductionOrder: false,
    confirmCommand: false,
    hygieneChecks: {
      equipmentCleanliness: false,
      personalHygiene: false,
      tempControl: false,
      noContaminants: false,
      packagingCompliance: false,
    },
    deliveryChecks: {
      transportTemp: false,
      packagingState: false,
      deliveryTime: false,
      clientSignature: false,
    }
  });

  useEffect(() => {
    loadValidations();
  }, [productionOrderId]);

  const loadValidations = async () => {
    setLoading(true);
    try {
      const validationsData = await getProductionValidations(productionOrderId);
      setValidations(validationsData);
    } catch (error) {
      console.error('Erreur lors du chargement des validations:', error);
    } finally {
      setLoading(false);
    }
  };

  const validationTypes: ValidationType[] = ['production', 'hygiene', 'qualite', 'quantite', 'delivery'];

  const getValidationLabel = (type: ValidationType) => {
    switch (type) {
      case 'production': return 'Production';
      case 'hygiene': return 'Hygiène';
      case 'qualite': return 'Qualité';
      case 'quantite': return 'Quantité';
      case 'delivery': return 'Livraison';
      default: return 'Validation';
    }
  };

  const getOwnerRole = (type: ValidationType): string => {
    switch (type) {
      case 'production': return 'Production';
      case 'hygiene':
      case 'qualite':
      case 'quantite': return 'Quality';
      case 'delivery': return 'Sales'; // or Admin
      default: return 'Admin';
    }
  };

  const canUserValidateType = (type: ValidationType): boolean => {
    const ownerRole = getOwnerRole(type);
    if ((role as string) === 'Admin') return true;
    if (type === 'delivery') return (role as string) === 'Sales' || (role as string) === 'Admin';
    return role === ownerRole;
  };

  // Determine active step index
  const activeStepIndex = useMemo(() => {
    for (let i = 0; i < validationTypes.length; i++) {
      const type = validationTypes[i];
      const validation = validations.find(v => v.validationType === type);
      if (!validation || validation.status !== 'valide') {
        return i;
      }
    }
    return validationTypes.length - 1; // Last step if all valid
  }, [validations]);

  const steps: Step[] = validationTypes.map((type, index) => {
    const validation = validations.find(v => v.validationType === type);
    let status: Step['status'] = 'pending';

    if (index < activeStepIndex) status = 'completed';
    else if (index === activeStepIndex) {
      status = validation?.status === 'non_conforme' ? 'error' : 'current';
    }

    const icons = {
      production: <Factory className="h-4 w-4" />,
      hygiene: <Shield className="h-4 w-4" />,
      qualite: <CheckCircle className="h-4 w-4" />,
      quantite: <Scale className="h-4 w-4" />,
      delivery: <ChevronRight className="h-4 w-4" />
    };

    return {
      id: type,
      title: getValidationLabel(type),
      description: getOwnerRole(type),
      status,
      icon: icons[type]
    };
  });

  const openValidationDialog = (type: ValidationType) => {
    const validation = validations.find(v => v.validationType === type);
    setCurrentValidationType(type);
    setValidationForm({
      status: validation?.status || 'en_attente',
      notes: validation?.notes || '',
      nonConformityReason: validation?.nonConformityReason || '',
      correctiveAction: validation?.correctiveAction || '',
      priority: validation?.priority || 'normal',
      confirmProductionOrder: false,
      confirmCommand: false,
      hygieneChecks: {
        equipmentCleanliness: false,
        personalHygiene: false,
        tempControl: false,
        noContaminants: false,
        packagingCompliance: false,
      },
      deliveryChecks: {
        transportTemp: false,
        packagingState: false,
        deliveryTime: false,
        clientSignature: false,
      }
    });
    setIsValidationDialogOpen(true);
  };

  const handleValidationSubmit = async () => {
    try {
      const productionPreparationStarted = ['en_fabrication', 'validation_qualite', 'qualite_validee', 'production_terminee', 'termine'].includes(currentStatus);

      if (currentValidationType === 'qualite' && validationForm.status === 'valide') {
        if (!validationForm.confirmProductionOrder || !validationForm.confirmCommand) {
          toast({
            title: "Confirmations manquantes",
            description: "Veuillez confirmer l'ordre de fabrication et la commande pour valider la qualité.",
            variant: "destructive"
          });
          return;
        }
      }

      const existingValidation = validations.find(v => v.validationType === currentValidationType);

      if (currentValidationType === 'production' && validationForm.status === 'valide' && !productionPreparationStarted) {
        await updateProductionOrderStatus(productionOrderId, 'en_fabrication');
        await loadValidations();
        setIsValidationDialogOpen(false);
        onStatusChange && onStatusChange('en_fabrication');

        toast({
          title: "Préparation démarrée",
          description: "La commande passe en fabrication. Une deuxième validation sera nécessaire pour clôturer la production.",
        });
        return;
      }

      if (existingValidation) {
        await updateProductionValidation(existingValidation.id, {
          status: validationForm.status,
          notes: validationForm.notes,
          nonConformityReason: validationForm.status === 'non_conforme' ? validationForm.nonConformityReason : undefined,
          correctiveAction: validationForm.status === 'non_conforme' ? validationForm.correctiveAction : undefined,
          priority: validationForm.status === 'non_conforme' ? validationForm.priority : undefined,
        });
      } else {
        await createProductionValidation({
          productionOrderId,
          validationType: currentValidationType,
          status: validationForm.status,
          notes: validationForm.notes,
          nonConformityReason: validationForm.status === 'non_conforme' ? validationForm.nonConformityReason : undefined,
          correctiveAction: validationForm.status === 'non_conforme' ? validationForm.correctiveAction : undefined,
          priority: validationForm.status === 'non_conforme' ? validationForm.priority : undefined,
        } as any);
      }

      await loadValidations();
      setIsValidationDialogOpen(false);

      toast({
        title: "Validation enregistrée",
        description: currentValidationType === 'production' && validationForm.status === 'valide'
          ? 'Fin de production validée, passage au contrôle qualité'
          : `Étape ${getValidationLabel(currentValidationType)} mise à jour`,
      });

      // Update global order status
      if (validationForm.status === 'non_conforme') {
        await updateProductionOrderStatus(productionOrderId, 'non_conforme');
        onStatusChange && onStatusChange('non_conforme');
      } else if (validationForm.status === 'valide') {
        // Logic for updating global status based on completed step
        let nextStatus: string = currentStatus;
        if (currentValidationType === 'production') nextStatus = 'validation_qualite';
        else if (currentValidationType === 'hygiene') nextStatus = 'validation_qualite';
        else if (currentValidationType === 'qualite' || currentValidationType === 'quantite') {
          const qualiteV = validations.find(v => v.validationType === 'qualite');
          const quantiteV = validations.find(v => v.validationType === 'quantite');
          if ((currentValidationType === 'qualite' && quantiteV?.status === 'valide') ||
            (currentValidationType === 'quantite' && qualiteV?.status === 'valide')) {
            nextStatus = 'qualite_validee';
          } else {
            nextStatus = 'validation_qualite';
          }
        } else if (currentValidationType === 'delivery') nextStatus = 'termine';

        if (nextStatus !== currentStatus) {
          await updateProductionOrderStatus(productionOrderId, nextStatus as any);
          onStatusChange && onStatusChange(nextStatus);
        }
      }

    } catch (error) {
      console.error('Erreur lors de la validation:', error);
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer la validation",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Workflow de Validation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const activeType = validationTypes[activeStepIndex];
  const activeValidation = validations.find(v => v.validationType === activeType);
  const isAuthorized = canUserValidateType(activeType);
  const shouldShowOrderContext = currentValidationType === 'qualite' || currentValidationType === 'quantite';
  const isProductionPreparationStarted = ['en_fabrication', 'validation_qualite', 'qualite_validee', 'production_terminee', 'termine'].includes(currentStatus);
  const isProductionReadyForQuality = ['validation_qualite', 'qualite_validee', 'production_terminee', 'termine'].includes(currentStatus);
  const isProductionStartPhase = currentValidationType === 'production' && !isProductionPreparationStarted;
  const isProductionFinishPhase = currentValidationType === 'production' && isProductionPreparationStarted && !isProductionReadyForQuality;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-muted/50 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Workflow de Validation</CardTitle>
          <Badge variant="outline" className="bg-background">
            {currentStatus}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="flex flex-col md:flex-row min-h-[400px]">
          {/* Left Side: Stepper */}
          <div className="w-full md:w-1/3 bg-muted/20 p-6 border-r">
            <VerticalStepper
              steps={steps}
              activeStepIndex={activeStepIndex}
            />
          </div>

          {/* Right Side: Active Step Form/Info */}
          <div className="flex-1 p-6 flex flex-col">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-4">
                <h3 className="text-xl font-bold">{getValidationLabel(activeType)}</h3>
                {activeValidation?.status === 'valide' && (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                )}
              </div>

              <div className="space-y-4">
                {activeType === 'production' && (
                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                    <div className="text-sm font-medium text-blue-900">
                      {!isProductionPreparationStarted
                        ? 'Étape 1: démarrer la préparation'
                        : !isProductionReadyForQuality
                          ? 'Étape 2: confirmer la fin de production'
                          : 'Production terminée, passage en qualité'}
                    </div>
                    <p className="mt-1 text-xs text-blue-800">
                      {!isProductionPreparationStarted
                        ? 'La production lance la préparation de la commande. Le statut passe alors en fabrication.'
                        : !isProductionReadyForQuality
                          ? 'Quand la fabrication est terminée, la production valide la fin de production pour envoyer l’ordre au contrôle qualité.'
                          : 'Cette étape est déjà terminée. Les validations qualité peuvent continuer.'}
                    </p>
                  </div>
                )}

                <div className="p-4 rounded-lg bg-primary/5 border border-primary/10">
                  <div className="flex items-start gap-3">
                    <Shield className="h-5 w-5 text-primary mt-0.5" />
                    <div>
                      <p className="text-sm font-medium">Responsabilité</p>
                      <p className="text-xs text-muted-foreground">
                        Cette section doit être validée par le service <strong>{getOwnerRole(activeType)}</strong>.
                      </p>
                    </div>
                  </div>
                </div>

                {activeValidation && (
                  <div className={cn(
                    "p-4 rounded-lg border",
                    activeValidation.status === 'valide' ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
                  )}>
                    <p className="text-sm font-semibold flex items-center gap-2">
                      {activeValidation.status === 'valide' ? (
                        <> <CheckCircle className="h-4 w-4 text-green-600" /> État: Validé</>
                      ) : (
                        <> <XCircle className="h-4 w-4 text-red-600" /> État: Non conforme</>
                      )}
                    </p>
                    {activeValidation.notes && (
                      <p className="text-sm mt-2 font-medium">Notes:</p>
                    )}
                    {activeValidation.notes && (
                      <p className="text-xs italic text-muted-foreground line-clamp-3">{activeValidation.notes}</p>
                    )}
                  </div>
                )}

                {!isAuthorized && (
                  <div className="p-4 rounded-lg bg-yellow-50 border border-yellow-200">
                    <div className="flex items-center gap-2 text-yellow-800 font-medium text-sm">
                      <AlertTriangle className="h-4 w-4" />
                      Action restreinte
                    </div>
                    <p className="text-xs text-yellow-700 mt-1">
                      Vous n'avez pas les droits nécessaires pour effectuer cette validation.
                      Veuillez contacter le service {getOwnerRole(activeType)}.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t">
              {isAuthorized && (
                <Button
                  className="w-full"
                  onClick={() => openValidationDialog(activeType)}
                  disabled={activeStepIndex === validationTypes.length - 1 && activeValidation?.status === 'valide'}
                >
                  {activeType === 'production'
                    ? !isProductionPreparationStarted
                      ? 'Commencer la préparation'
                      : !isProductionReadyForQuality
                        ? 'Finir la production'
                        : (activeValidation ? 'Modifier la validation' : 'Procéder à la validation')
                    : (activeValidation ? 'Modifier la validation' : 'Procéder à la validation')}
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>

      {/* Validation Dialog (Shared for all types) */}
      <Dialog open={isValidationDialogOpen} onOpenChange={setIsValidationDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isProductionStartPhase
                ? 'Production - Démarrer la préparation'
                : isProductionFinishPhase
                  ? 'Production - Fin de production'
                  : `Validation - ${getValidationLabel(currentValidationType)}`}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {shouldShowOrderContext && (
              <div className="space-y-4 rounded-lg border bg-muted/20 p-4">
                <div>
                  <h4 className="text-sm font-semibold">Détails de commande utiles au contrôle</h4>
                  <p className="text-xs text-muted-foreground">
                    Vérifiez ici les bons de commande liés avant de valider la qualité ou la quantité.
                  </p>
                </div>

                {linkedOrderSummaries.length > 0 ? (
                  <div className="space-y-3">
                    {linkedOrderSummaries.map((linkedOrder) => (
                      <div key={linkedOrder.id} className="rounded-lg border bg-background p-3">
                        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                          <div>
                            <div className="font-medium">{linkedOrder.orderNumber}</div>
                            <div className="text-sm text-muted-foreground">
                              Client: {linkedOrder.clientName}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Livraison: {linkedOrder.deliveryDate ? linkedOrder.deliveryDate.toLocaleDateString('fr-FR') : 'Non définie'}
                              {linkedOrder.deliveryTime ? ` à ${linkedOrder.deliveryTime}` : ''}
                            </div>
                            {linkedOrder.status && (
                              <div className="text-sm text-muted-foreground">Statut: {linkedOrder.status}</div>
                            )}
                          </div>

                          <Badge variant="outline">
                            {linkedOrder.items?.length || 0} produit(s)
                          </Badge>
                        </div>

                        {linkedOrder.notes && (
                          <div className="mt-3 rounded-md bg-muted p-2 text-sm">
                            <span className="font-medium">Notes commande:</span> {linkedOrder.notes}
                          </div>
                        )}

                        {linkedOrder.items && linkedOrder.items.length > 0 && (
                          <div className="mt-3 space-y-2">
                            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                              Produits commandés
                            </div>
                            <div className="grid gap-2">
                              {linkedOrder.items.map((item) => (
                                <div key={item.id} className="rounded-md border p-2 text-sm">
                                  <div className="font-medium">{item.productName || 'Produit'}</div>
                                  <div className="text-muted-foreground">
                                    Quantité: {item.quantity || 0} {item.unit || 'unité'}
                                  </div>
                                  {item.description && (
                                    <div className="text-muted-foreground">Détail: {item.description}</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                    Aucun détail de commande lié n’est disponible pour cet ordre de fabrication.
                  </div>
                )}
              </div>
            )}

            <div>
              <Label htmlFor="status">Résultat</Label>
              <Select
                value={validationForm.status}
                onValueChange={(value: ValidationStatus) => setValidationForm(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="valide">
                    {isProductionStartPhase
                      ? '✅ Commencer la préparation'
                      : isProductionFinishPhase
                        ? '✅ Fin de production, passer à la qualité'
                        : '✅ Conforme / Validé'}
                  </SelectItem>
                  <SelectItem value="non_conforme">❌ Non conforme / Rejeté</SelectItem>
                  <SelectItem value="en_attente">⏳ En attente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="notes">Notes & Observations</Label>
              <Textarea
                id="notes"
                value={validationForm.notes}
                onChange={(e) => setValidationForm(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Détails sur la validation..."
                className="mt-1 min-h-[100px]"
              />
            </div>

            {validationForm.status === 'non_conforme' && (
              <div className="space-y-4 p-4 bg-red-50 rounded-lg border border-red-100">
                <h4 className="text-sm font-bold text-red-900">Détails de non-conformité</h4>
                <div>
                  <Label htmlFor="nonConformityReason" className="text-xs text-red-800">Motif du rejet</Label>
                  <Textarea
                    id="nonConformityReason"
                    value={validationForm.nonConformityReason}
                    onChange={(e) => setValidationForm(prev => ({ ...prev, nonConformityReason: e.target.value }))}
                    placeholder="Pourquoi est-ce non conforme ?"
                    className="mt-1 text-sm"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="correctiveAction" className="text-xs text-red-800">Action corrective</Label>
                  <Textarea
                    id="correctiveAction"
                    value={validationForm.correctiveAction}
                    onChange={(e) => setValidationForm(prev => ({ ...prev, correctiveAction: e.target.value }))}
                    placeholder="Action à prendre pour corriger..."
                    className="mt-1 text-sm"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="priority" className="text-xs text-red-800">Priorité</Label>
                  <Select
                    value={validationForm.priority}
                    onValueChange={(value: ValidationPriority) => setValidationForm(prev => ({ ...prev, priority: value }))}
                  >
                    <SelectTrigger className="mt-1 text-sm h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Basse</SelectItem>
                      <SelectItem value="normal">Normale</SelectItem>
                      <SelectItem value="high">Haute</SelectItem>
                      <SelectItem value="urgent">Urgente</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {currentValidationType === 'hygiene' && validationForm.status === 'valide' && (
              <div className="space-y-3 p-4 bg-purple-50 rounded-lg border border-purple-100">
                <h4 className="text-sm font-bold text-purple-900">Points de contrôle Hygiène</h4>
                <div className="grid grid-cols-1 gap-2">
                  {Object.entries(validationForm.hygieneChecks).map(([key, value]) => (
                    <div key={key} className="flex items-center space-x-2">
                      <Checkbox
                        id={key}
                        checked={value}
                        onCheckedChange={(checked) => setValidationForm(prev => ({
                          ...prev, hygieneChecks: { ...prev.hygieneChecks, [key]: !!checked }
                        }))}
                      />
                      <Label htmlFor={key} className="text-xs">
                        {key === 'equipmentCleanliness' ? 'Propreté des équipements' :
                          key === 'personalHygiene' ? 'Hygiène du personnel' :
                            key === 'tempControl' ? 'Contrôle des températures' :
                              key === 'noContaminants' ? 'Absence de contaminants' :
                                key === 'packagingCompliance' ? 'Conformité de l\'emballage' : key}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentValidationType === 'delivery' && validationForm.status === 'valide' && (
              <div className="space-y-3 p-4 bg-orange-50 rounded-lg border border-orange-100">
                <h4 className="text-sm font-bold text-orange-900">Contrôle Final Livraison</h4>
                <div className="grid grid-cols-1 gap-2">
                  {Object.entries(validationForm.deliveryChecks).map(([key, value]) => (
                    <div key={key} className="flex items-center space-x-2">
                      <Checkbox
                        id={key}
                        checked={value}
                        onCheckedChange={(checked) => setValidationForm(prev => ({
                          ...prev, deliveryChecks: { ...prev.deliveryChecks, [key]: !!checked }
                        }))}
                      />
                      <Label htmlFor={key} className="text-xs">
                        {key === 'transportTemp' ? 'Température de transport' :
                          key === 'packagingState' ? 'État de l\'emballage' :
                            key === 'deliveryTime' ? 'Respect heure de livraison' :
                              key === 'clientSignature' ? 'Signature client' : key}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentValidationType === 'qualite' && validationForm.status === 'valide' && (
              <div className="space-y-3 p-4 bg-blue-50 rounded-lg border border-blue-100">
                <h4 className="text-sm font-bold text-blue-900">Confirmations requises</h4>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="confirmProductionOrder"
                    checked={validationForm.confirmProductionOrder}
                    onCheckedChange={(checked) => setValidationForm(prev => ({ ...prev, confirmProductionOrder: !!checked }))}
                  />
                  <Label htmlFor="confirmProductionOrder" className="text-sm">Conformité à l'ordre de fabrication</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="confirmCommand"
                    checked={validationForm.confirmCommand}
                    onCheckedChange={(checked) => setValidationForm(prev => ({ ...prev, confirmCommand: !!checked }))}
                  />
                  <Label htmlFor="confirmCommand" className="text-sm">Conformité à la commande client</Label>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsValidationDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleValidationSubmit}>
              {isProductionStartPhase
                ? 'Démarrer la préparation'
                : isProductionFinishPhase
                  ? 'Valider la fin de production'
                  : 'Enregistrer la validation'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
