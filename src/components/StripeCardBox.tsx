import React, { forwardRef, useImperativeHandle, useMemo, useState } from 'react';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Lock, ShieldCheck } from 'lucide-react';

export interface StripeBillingDetails {
  name?: string;
  email?: string;
  phone?: string;
  address?: {
    line1?: string;
    city?: string;
    postal_code?: string;
    country?: string;
  };
}

export interface StripeCardBoxHandle {
  confirmCardPayment: (
    clientSecret: string,
    billingDetails: StripeBillingDetails
  ) => Promise<{ paymentIntentId?: string; error?: string }>;
}

const stripePromiseCache = new Map<string, Promise<Stripe | null>>();

function getCachedStripePromise(publishableKey: string): Promise<Stripe | null> {
  const trimmed = publishableKey.trim();
  let existing = stripePromiseCache.get(trimmed);
  if (!existing) {
    existing = loadStripe(trimmed);
    stripePromiseCache.set(trimmed, existing);
  }
  return existing;
}

interface InnerProps {
  disabled?: boolean;
  onCardCompleteChange?: (complete: boolean) => void;
}

const StripeCardInner = forwardRef<StripeCardBoxHandle, InnerProps>(
  ({ disabled, onCardCompleteChange }, ref) => {
    const stripe = useStripe();
    const elements = useElements();
    const [cardError, setCardError] = useState('');
    const [cardFocused, setCardFocused] = useState(false);

    useImperativeHandle(ref, () => ({
      async confirmCardPayment(clientSecret: string, billingDetails: StripeBillingDetails) {
        if (!stripe || !elements) {
          return {
            error: 'Le module de paiement sécurisé Stripe est en cours de chargement. Réessayez dans un instant.'
          };
        }
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
          return {
            error: 'Le champ de carte bancaire n’est pas prêt. Veuillez réessayer.'
          };
        }

        setCardError('');
        const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: billingDetails
          }
        });

        if (error) {
          const msg = error.message || 'Votre carte bancaire n’a pas pu être débitée.';
          setCardError(msg);
          return { error: msg };
        }

        if (paymentIntent && paymentIntent.status === 'succeeded') {
          return { paymentIntentId: paymentIntent.id };
        }

        return {
          error: 'La validation bancaire (3D Secure) n’a pas abouti. Veuillez vérifier avec votre banque.'
        };
      }
    }), [stripe, elements]);

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-bold text-slate-800">
            Coordonnées de votre carte bancaire (Visa, Mastercard, CB)
          </label>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <Lock className="w-3 h-3" />
            3D Secure • SSL
          </span>
        </div>

        <div
          className={`px-3.5 py-3 bg-white rounded-xl border transition-all ${
            cardError
              ? 'border-rose-400 ring-2 ring-rose-500/20'
              : cardFocused
                ? 'border-blue-600 ring-2 ring-blue-500/20'
                : 'border-slate-300'
          } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
        >
          <CardElement
            onFocus={() => setCardFocused(true)}
            onBlur={() => setCardFocused(false)}
            onChange={(event) => {
              setCardError(event.error ? event.error.message : '');
              onCardCompleteChange?.(event.complete);
            }}
            options={{
              hidePostalCode: true,
              disabled: Boolean(disabled),
              style: {
                base: {
                  fontSize: '15px',
                  color: '#0f172a',
                  fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
                  '::placeholder': {
                    color: '#94a3b8'
                  }
                },
                invalid: {
                  color: '#dc2626',
                  iconColor: '#dc2626'
                }
              }
            }}
          />
        </div>

        {cardError && (
          <p className="text-xs font-semibold text-rose-600">{cardError}</p>
        )}

        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-700 shrink-0" />
          <span>
            Paiement traité directement par Stripe : vos numéros de carte ne transitent jamais par nos serveurs.
          </span>
        </div>
      </div>
    );
  }
);

StripeCardInner.displayName = 'StripeCardInner';

interface StripeCardBoxProps {
  publishableKey: string;
  disabled?: boolean;
  onCardCompleteChange?: (complete: boolean) => void;
}

export const StripeCardBox = forwardRef<StripeCardBoxHandle, StripeCardBoxProps>(
  ({ publishableKey, disabled, onCardCompleteChange }, ref) => {
    const stripePromise = useMemo(
      () => (publishableKey ? getCachedStripePromise(publishableKey) : null),
      [publishableKey]
    );

    if (!stripePromise) {
      return null;
    }

    return (
      <Elements stripe={stripePromise} options={{ locale: 'fr' }}>
        <StripeCardInner
          ref={ref}
          disabled={disabled}
          onCardCompleteChange={onCardCompleteChange}
        />
      </Elements>
    );
  }
);

StripeCardBox.displayName = 'StripeCardBox';
