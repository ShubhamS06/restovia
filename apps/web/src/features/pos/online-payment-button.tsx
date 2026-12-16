import { useState } from 'react';
import { apiPost, ApiError } from '@/services/api';

type Invoice = { _id: string; orderId: string; invoiceNumber: string; issuedAt: string; seller: { name: string; gstin: string; address: string }; buyer: { name: string; phone: string; gstin: string; supplyState: string }; items: Array<{ name: string; quantity: number; unitPricePaise: number; gstRateBps: number; totalPaise: number }>; subtotalPaise: number; discountPaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; totalPaise: number; payments: Array<{ method: string; amountPaise: number; reference: string }> };
type Session = { attemptId: string; providerOrderId: string; amountPaise: number; currency: string; adapter: 'development' | 'razorpay'; keyId?: string };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open(): void; on(name: string, callback: (event: { error?: { description?: string } }) => void): void } } }
function loadCheckout() { return new Promise<void>((resolve, reject) => { if (window.Razorpay) return resolve(); const script = document.createElement('script'); script.src = 'https://checkout.razorpay.com/v1/checkout.js'; script.onload = () => resolve(); script.onerror = () => reject(new Error('Could not load Razorpay Checkout.')); document.head.appendChild(script); }); }

export function OnlinePaymentButton({ orderId, onPaid }: { orderId: string; onPaid: (invoice: Invoice) => void }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const pay = async () => {
    setBusy(true); setError('');
    try {
      const session = await apiPost<Session>('/payments/session', { orderId });
      if (session.adapter === 'development') {
        const result = await apiPost<{ invoice: Invoice }>(`/payments/development/${session.attemptId}/confirm`, {});
        if (!result.invoice) throw new Error('Payment succeeded but invoice was not returned.');
        onPaid(result.invoice); return;
      }
      await loadCheckout();
      if (!window.Razorpay || !session.keyId) throw new Error('Razorpay Checkout is not configured.');
      const checkout = new window.Razorpay({ key: session.keyId, amount: session.amountPaise, currency: session.currency, order_id: session.providerOrderId, name: 'Restovia', description: 'Restaurant order payment', handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        try { const result = await apiPost<{ invoice: Invoice }>('/payments/razorpay/confirm', { providerOrderId: response.razorpay_order_id, providerPaymentId: response.razorpay_payment_id, signature: response.razorpay_signature }); if (!result.invoice) throw new Error('Payment succeeded but invoice was not returned.'); onPaid(result.invoice); }
        catch (reason) { setError(reason instanceof ApiError ? reason.message : reason instanceof Error ? reason.message : 'Payment verification failed.'); }
      } });
      checkout.on('payment.failed', (event) => setError(event.error?.description ?? 'Payment was not completed.'));
      checkout.open();
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : reason instanceof Error ? reason.message : 'Could not start payment.'); }
    finally { setBusy(false); }
  };
  return <div className="online-payment-action"><button className="secondary-action" disabled={busy} onClick={() => void pay()}>{busy ? 'Starting…' : 'Pay online'}</button>{error && <small className="form-error">{error}</small>}</div>;
}
