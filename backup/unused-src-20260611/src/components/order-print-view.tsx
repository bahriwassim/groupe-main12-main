'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Printer, 
  Download, 
  FileText, 
  Calendar, 
  User, 
  Phone, 
  MapPin,
  Package,
  DollarSign,
  CheckCircle
} from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { Logo } from '@/components/logo';

interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  total: number;
  description: string;
}

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
}

interface Order {
  id: string;
  orderNumber: string;
  client: Client;
  items: OrderItem[];
  status: string;
  createdAt: Date;
  deliveryDate: Date;
  advance: number;
  discount: number;
  total: number;
  remaining: number;
}

interface OrderPrintViewProps {
  order: Order;
  onClose?: () => void;
}

export function OrderPrintView({ order, onClose }: OrderPrintViewProps) {
  const [currentRole, setCurrentRole] = useState('Admin');
  const [isClient, setIsClient] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  
  // Deux refs : une pour le contenu et une pour react-to-print
  const contentRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);

  // Utiliser useEffect pour éviter les erreurs d'hydratation
  useEffect(() => {
    setIsClient(true);
    
    // Charger le rôle uniquement côté client
    try {
      const { useRole } = require('@/hooks/use-role');
      const roleHook = useRole();
      setCurrentRole(roleHook?.role || 'Admin');
    } catch {
      setCurrentRole('Admin');
    }
  }, []);

  // Fonction d'impression corrigée
  const handlePrint = useReactToPrint({
    content: () => contentRef.current, // Utiliser content avec une fonction
    documentTitle: `BC-${order.orderNumber}`,
    onBeforeGetContent: () => {
      setIsPrinting(true);
      console.log('Préparation de l\'impression...');
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsPrinting(false);
      console.log('Impression terminée');
    },
    onPrintError: (errorLocation, error) => {
      setIsPrinting(false);
      console.error('Erreur d\'impression:', errorLocation, error);
      
      // Fallback : impression native
      setTimeout(() => {
        handleNativePrint();
      }, 100);
    },
    removeAfterPrint: false,
    copyStyles: true,
    pageStyle: `
      @page {
        size: A4;
        margin: 20mm;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .no-print {
          display: none !important;
        }
      }
    `
  });

  // Fonction alternative d'impression native
  const handleNativePrint = useCallback(() => {
    if (!contentRef.current) {
      console.error('Aucun contenu à imprimer');
      return;
    }

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      alert('Veuillez autoriser les popups pour l\'impression');
      return;
    }

    const htmlContent = contentRef.current.innerHTML;
    
    // Styles pour l'impression
    const styles = Array.from(document.styleSheets)
      .map(sheet => {
        try {
          return Array.from(sheet.cssRules || []).map(rule => rule.cssText).join('\n');
        } catch {
          return '';
        }
      })
      .join('\n');

    const printHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bon de Commande - ${order.orderNumber}</title>
          <style>
            ${styles}
            @page {
              size: A4;
              margin: 20mm;
            }
            @media print {
              body {
                margin: 0;
                padding: 0;
                font-family: Arial, sans-serif;
              }
              .no-print {
                display: none !important;
              }
              * {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            }
            body {
              font-family: Arial, sans-serif;
              padding: 20px;
            }
            .print-header {
              text-align: center;
              margin-bottom: 30px;
            }
            .print-section {
              margin-bottom: 20px;
              page-break-inside: avoid;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 20px;
            }
            th, td {
              border: 1px solid #ddd;
              padding: 8px;
              text-align: left;
            }
            .total-row {
              font-weight: bold;
              background-color: #f5f5f5;
            }
          </style>
        </head>
        <body>
          ${htmlContent}
          <script>
            window.onload = function() {
              window.focus();
              window.print();
              setTimeout(function() {
                window.close();
              }, 1000);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(printHTML);
    printWindow.document.close();
  }, [order.orderNumber]);

  // Fonction de téléchargement HTML
  const handleDownload = useCallback(() => {
    if (!contentRef.current) return;
    
    const htmlContent = contentRef.current.innerHTML;
    const styles = `
      <style>
        @media print {
          @page {
            size: A4;
            margin: 20mm;
          }
          body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
          }
          .no-print {
            display: none !important;
          }
        }
        body {
          font-family: Arial, sans-serif;
          padding: 20px;
        }
        .print-header {
          text-align: center;
          margin-bottom: 30px;
        }
        .print-section {
          margin-bottom: 20px;
          page-break-inside: avoid;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }
        .total-row {
          font-weight: bold;
          background-color: #f5f5f5;
        }
      </style>
    `;
    
    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>BC-${order.orderNumber}</title>
          ${styles}
        </head>
        <body>
          ${htmlContent}
        </body>
      </html>
    `;
    
    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `BC-${order.orderNumber}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }, [order.orderNumber]);

  const formatDate = (date: Date) => {
    if (!isClient) return '';
    return new Date(date).toLocaleDateString('fr-FR');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Saisi': return 'bg-gray-100 text-gray-800';
      case 'En attente': return 'bg-yellow-100 text-yellow-800';
      case 'En fabrication': return 'bg-blue-100 text-blue-800';
      case 'Terminé': return 'bg-green-100 text-green-800';
      case 'Livré': return 'bg-green-100 text-green-800';
      case 'Annulé': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Ne pas rendre avant d'être côté client
  if (!isClient) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* En-tête avec actions - masqué à l'impression */}
        <div className="p-6 border-b flex items-center justify-between no-print">
          <div>
            <h2 className="text-2xl font-bold">Bon de Commande - {order.orderNumber}</h2>
            <p className="text-muted-foreground">
              Prévisualisation pour impression et téléchargement
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => handlePrint()} 
              variant="outline"
              disabled={isPrinting}
            >
              <Printer className="mr-2 h-4 w-4" />
              {isPrinting ? 'Impression...' : 'Imprimer'}
            </Button>
            <Button 
              onClick={handleNativePrint} 
              variant="outline"
            >
              <Printer className="mr-2 h-4 w-4" />
              Imprimer (alternative)
            </Button>
            <Button 
              onClick={handleDownload} 
              variant="outline"
            >
              <Download className="mr-2 h-4 w-4" />
              Télécharger
            </Button>
            {onClose && (
              <Button onClick={onClose} variant="outline">
                Fermer
              </Button>
            )}
          </div>
        </div>

        {/* Contenu imprimable */}
        <div ref={contentRef} className="p-6 print:p-0">
          {/* Wrapper pour éviter les erreurs de ref */}
          <div ref={printRef}>
            <div className="text-center mb-8 print:mb-4">
              <div className="flex justify-center mb-4">
                <Logo variant="large" />
              </div>
              <h1 className="text-2xl font-bold print:text-xl">Bon de Commande</h1>
              <div className="text-lg text-muted-foreground print:text-base">N° {order.orderNumber}</div>
            </div>

            <div className="space-y-6 print:space-y-4">
              {/* Informations basiques */}
              <div className="grid grid-cols-2 gap-4 print:grid-cols-2">
                <div className="print-section">
                  <p className="text-sm text-muted-foreground">Date de commande</p>
                  <p className="font-medium">{formatDate(order.createdAt)}</p>
                </div>
                <div className="print-section">
                  <p className="text-sm text-muted-foreground">Date de livraison</p>
                  <p className="font-medium">{formatDate(order.deliveryDate)}</p>
                </div>
              </div>

              {/* Statut */}
              <div className="print-section">
                <p className="text-sm text-muted-foreground mb-2">Statut</p>
                <Badge className={getStatusColor(order.status)}>
                  {order.status}
                </Badge>
              </div>

              {/* Client */}
              <div className="border rounded-lg p-4 print-section">
                <h3 className="font-semibold mb-2">Client</h3>
                <p className="font-medium">{order.client.name}</p>
                <p className="text-sm text-muted-foreground">{order.client.phone}</p>
                <p className="text-sm text-muted-foreground">{order.client.address}</p>
              </div>

              {/* Items */}
              <div className="border rounded-lg p-4 print-section">
                <h3 className="font-semibold mb-4">Produits</h3>
                <div className="space-y-3">
                  {order.items.map((item, index) => (
                    <div key={item.id} className="flex justify-between items-center border-b pb-2 print:border-b">
                      <div>
                        <p className="font-medium">Produit #{index + 1}</p>
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{item.quantity} x {item.unitPrice.toFixed(2)} TND</p>
                        <p className="text-lg font-bold">{item.total.toFixed(2)} TND</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totaux (masqué pour certains rôles) */}
              {currentRole !== 'Quality' && currentRole !== 'Hygiene' && (
                <div className="border rounded-lg p-4 print-section">
                  <h3 className="font-semibold mb-4">Résumé financier</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total:</span>
                      <span className="font-bold">{order.total.toFixed(2)} TND</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Avance:</span>
                      <span>{order.advance.toFixed(2)} TND</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold text-primary">
                      <span>Reste à payer:</span>
                      <span>{order.remaining.toFixed(2)} TND</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Pied de page */}
              <div className="text-center text-muted-foreground mt-8 pt-4 border-t print-section">
                <p>Merci de votre confiance</p>
                <p className="text-xs mt-2">
                  Document généré le {new Date().toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}