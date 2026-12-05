import React from 'react';
import {
  CheckCircle, Printer, ArrowLeft, ShieldCheck, Package, Building, Award, Download, Clock
} from 'lucide-react';
import { useShop } from '../context/ShopContext';
import { downloadOrderInvoicePdf } from '../utils/invoicePdf';
import {
  formatPickupSlotSummary,
  formatWeight,
  getPaymentMethodLabel,
  isOrderInvoiceReady
} from '../utils/shipping';
import { formatVariantInlineLabel, getEffectiveProductPrice } from '../utils/productVariants';

export const OrderConfirmationPage: React.FC<{ orderId: string }> = ({ orderId }) => {
  const { myOrders, orders, navigate } = useShop();

  const order = myOrders.find(o => o.id === orderId) || orders.find(o => o.id === orderId);

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center mx-auto">
          <Package className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-gray-900">Commande introuvable</h1>
        <p className="text-sm text-gray-600">
          Connectez-vous ou vérifiez le numéro de commande <span className="font-mono font-bold">{orderId}</span>.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl"
        >
          Retour à la boutique
        </button>
      </div>
    );
  }

  const computedSubtotal =
    order.subtotal ??
    order.items.reduce((acc, i) => acc + getEffectiveProductPrice(i.product, i.selectedVariant) * i.quantity, 0);
  const tvaRate = 0.20;
  const totalHT = order.totalAmount / (1 + tvaRate);
  const totalTVA = order.totalAmount - totalHT;
  const invoiceReady = isOrderInvoiceReady(order);

  return (
    <div className="max-w-4xl mx-auto py-8 space-y-6 print:py-0">
      {/* Top action bar (hidden when printing) */}
      <div className="flex items-center justify-between flex-wrap gap-3 print:hidden">
        <button
          onClick={() => navigate('/commandes')}
          className="inline-flex items-center gap-2 text-xs font-bold text-blue-700 hover:text-blue-900"
        >
          <ArrowLeft className="w-4 h-4" /> Mes commandes
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {invoiceReady ? (
            <button
              type="button"
              onClick={() => downloadOrderInvoicePdf(order)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 shadow-sm"
            >
              <Download className="w-4 h-4" /> Télécharger Facture PDF
            </button>
          ) : (
            <span className="px-3.5 py-2 bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs rounded-xl inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-600" /> Facture générée après retrait &amp; validation boutique
            </span>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 shadow-sm"
          >
            <Printer className="w-4 h-4" /> {invoiceReady ? 'Imprimer la facture' : 'Imprimer le bon de réservation'}
          </button>
        </div>
      </div>

      {/* Confirmation Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-gray-900">
              {invoiceReady ? `Commande ${order.id} confirmée` : `Réservation Click & Collect ${order.id}`}
            </h1>
            <p className="text-xs text-blue-900">
              Statut actuel : <strong>{order.status}</strong> • Suivi : <span className="font-mono font-bold">{order.trackingNumber}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-100 px-3 py-1.5 rounded-full">
          <Award className="w-4 h-4" /> +{order.loyaltyPointsEarned} pts fidélité
        </div>
      </div>

      {!invoiceReady && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-3 print:hidden">
          <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold">Bon de réservation provisoire (pas encore de facture comptable)</div>
            <p className="text-amber-900/90">
              Votre facture définitive au format PDF sera générée automatiquement dès que vous aurez récupéré votre commande à la parapharmacie Myrlan et que l’administrateur aura validé la vente.
            </p>
          </div>
        </div>
      )}

      {/* Printable Invoice / Reservation Sheet */}
      <div className="bg-white rounded-3xl border border-gray-200 p-8 sm:p-10 space-y-8 shadow-xs print:border-0 print:shadow-none print:rounded-none">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between gap-6 border-b border-gray-200 pb-6">
          <div className="space-y-1">
            <div className="text-2xl font-black text-blue-900">Myrlan Parapharmacie</div>
            <div className="text-xs text-gray-600">Myrlan Parapharmacie — RCS Draguignan 984 231 092</div>
            <div className="text-xs text-gray-600">6 boulevard Général Leclerc, 83300 Draguignan, France</div>
            <div className="text-xs text-gray-600">TVA Intracommunautaire : FR32984231092</div>
          </div>

          <div className="sm:text-right space-y-1">
            <div className={`text-xs font-bold uppercase tracking-widest ${invoiceReady ? 'text-blue-600' : 'text-amber-700'}`}>
              {invoiceReady ? 'Facture Client' : 'Bon de Réservation Click & Collect'}
            </div>
            <div className="text-lg font-mono font-black text-gray-900">
              {invoiceReady ? (order.invoiceNumber || `FAC-${order.id}`) : `RES-${order.id}`}
            </div>
            <div className="text-xs text-gray-600">
              {invoiceReady ? `Date facture : ${order.invoiceGeneratedAt || order.date}` : `Réservé le : ${order.date}`}
            </div>
            <div className="text-xs text-gray-600">Mode : <span className="uppercase font-semibold">{order.carrier}</span></div>
          </div>
        </div>

        {/* Billing & Shipping Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-gray-700">
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-1">
            <div className="font-bold text-gray-900 uppercase tracking-wider text-[11px] mb-1">Client &amp; Facturation</div>
            {order.shippingAddress.isCompany && (
              <div className="font-bold text-blue-900 flex items-center gap-1">
                <Building className="w-3.5 h-3.5" /> {order.shippingAddress.companyName}
                {order.shippingAddress.vatNumber ? ` (TVA : ${order.shippingAddress.vatNumber})` : ''}
              </div>
            )}
            <div className="font-bold text-gray-900">{order.shippingAddress.fullName}</div>
            <div>{order.shippingAddress.address}</div>
            <div>{order.shippingAddress.postalCode} {order.shippingAddress.city}, {order.shippingAddress.country}</div>
            <div>{order.shippingAddress.email} • {order.shippingAddress.phone}</div>
          </div>

          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 space-y-1">
            <div className="font-bold text-gray-900 uppercase tracking-wider text-[11px] mb-1">Règlement &amp; Livraison</div>
            <div><strong>Paiement :</strong> {getPaymentMethodLabel(order.paymentMethod, order.paymentStatus)}</div>
            <div><strong>Transporteur :</strong> <span className="uppercase">{order.carrier}</span></div>
            {order.pickupSlot && (
              <div className="text-emerald-800">
                <strong>Créneau Click &amp; Collect :</strong> <span className="font-semibold">{formatPickupSlotSummary(order.pickupSlot)}</span>
              </div>
            )}
            {order.pickupValidatedAt && (
              <div className="text-emerald-800">
                <strong>Retrait validé le :</strong> <span className="font-mono">{order.pickupValidatedAt}</span>
              </div>
            )}
            {order.totalWeightGrams ? (
              <div><strong>Poids total du colis :</strong> <span className="font-mono font-semibold">{formatWeight(order.totalWeightGrams)}</span></div>
            ) : null}
            <div><strong>Numéro de suivi :</strong> <span className="font-mono">{order.trackingNumber}</span></div>
            <div><strong>Statut :</strong> {order.status}</div>
          </div>
        </div>

        {/* Line items table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-gray-50 text-gray-600 uppercase font-bold border-y border-gray-200">
              <tr>
                <th className="p-3">Désignation / EAN</th>
                <th className="p-3 text-right">Prix Unit. TTC</th>
                <th className="p-3 text-right">Qté</th>
                <th className="p-3 text-right">Total TTC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {order.items.map((item, idx) => {
                const unitPrice = getEffectiveProductPrice(item.product, item.selectedVariant);
                const varLabel = formatVariantInlineLabel(item.product, item.selectedVariant);
                return (
                  <tr key={idx}>
                    <td className="p-3">
                      <div className="font-bold text-gray-900">{item.product.name}</div>
                      <div className="text-[11px] text-gray-500">
                        {item.product.brand} • EAN {item.selectedVariant?.sku || item.product.ean}
                      </div>
                      {varLabel && (
                        <div className="text-[11px] text-slate-600 flex items-center gap-1.5 mt-0.5">
                          {item.selectedVariant?.colorHex && (
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-slate-300 shrink-0"
                              style={{ backgroundColor: item.selectedVariant.colorHex }}
                            />
                          )}
                          <span>{varLabel}</span>
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-right">{unitPrice.toFixed(2)} €</td>
                    <td className="p-3 text-right font-bold">{item.quantity}</td>
                    <td className="p-3 text-right font-bold text-gray-900">{(unitPrice * item.quantity).toFixed(2)} €</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-full sm:w-72 space-y-2 text-xs tabular-nums border-t border-gray-200 pt-4">
            <div className="flex justify-between text-gray-600">
              <span>Sous-total articles TTC</span>
              <span className="font-bold text-gray-900">{computedSubtotal.toFixed(2)} €</span>
            </div>
            {order.discountAmount ? (
              <div className="flex justify-between text-blue-700 font-semibold">
                <span>Remise ({order.promoCode || 'Code promo'})</span>
                <span>-{order.discountAmount.toFixed(2)} €</span>
              </div>
            ) : null}
            <div className="flex justify-between text-gray-600">
              <span>Frais de port</span>
              <span className="font-bold text-gray-900">
                {(order.shippingFee ?? 0) === 0 ? 'Gratuit' : `${(order.shippingFee ?? 0).toFixed(2)} €`}
              </span>
            </div>
            <div className="flex justify-between text-gray-500 pt-1 border-t border-gray-100">
              <span>Dont Total HT</span>
              <span>{totalHT.toFixed(2)} €</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Dont TVA (20%)</span>
              <span>{totalTVA.toFixed(2)} €</span>
            </div>
            <div className="flex justify-between text-base font-black text-blue-900 pt-2 border-t border-gray-200">
              <span>{order.paymentStatus === 'pending_store' ? 'Total TTC à régler en boutique' : 'Total Réglé TTC'}</span>
              <span>{order.totalAmount.toFixed(2)} €</span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-gray-100 flex items-center gap-2 text-[11px] text-gray-500">
          <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
          <span>
            {invoiceReady
              ? 'Document comptable officiel émis par Myrlan Parapharmacie — Merci pour votre confiance.'
              : 'Bon de réservation Click & Collect (ne constitue pas une facture comptable). La facture sera générée après retrait et validation de la vente en boutique.'}
          </span>
        </div>
      </div>
    </div>
  );
};
