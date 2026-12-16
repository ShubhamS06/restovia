import { createHmac, timingSafeEqual } from 'node:crypto';
import { AppError } from '../../common/errors.js';

export type PaymentOrder = { id: string; amountPaise: number; currency: 'INR'; keyId?: string; adapter: 'development' | 'razorpay' | 'disabled' };
export interface PaymentProvider { createOrder(input: { amountPaise: number; receipt: string; notes: Record<string, string> }): Promise<PaymentOrder>; verifyWebhook(rawBody: Buffer, signature: string): boolean; }
export class DevelopmentPaymentProvider implements PaymentProvider {
  readonly adapter = 'development' as const;
  async createOrder(input: { amountPaise: number }): Promise<PaymentOrder> { return { id: `dev_pay_${crypto.randomUUID()}`, amountPaise: input.amountPaise, currency: 'INR', adapter: this.adapter }; }
  verifyWebhook(): boolean { return false; }
  createCapturedPayment(orderId: string) { return { id: `pay_dev_${crypto.randomUUID()}`, orderId, status: 'captured' as const }; }
}
export class DisabledPaymentProvider implements PaymentProvider {
  async createOrder(): Promise<PaymentOrder> { throw new AppError(503, 'PAYMENT_UNAVAILABLE', 'Online payments are not configured. Use an enabled payment method or contact the workspace administrator.'); }
  verifyWebhook(): boolean { return false; }
}
export class RazorpayPaymentProvider implements PaymentProvider {
  readonly adapter = 'razorpay' as const;
  constructor(private readonly keyId: string, private readonly keySecret: string, private readonly webhookSecret: string, private readonly fetcher: typeof fetch = fetch) {}
  async createOrder(input: { amountPaise: number; receipt: string; notes: Record<string, string> }): Promise<PaymentOrder> {
    const response = await this.fetcher('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}`, 'content-type': 'application/json' }, body: JSON.stringify({ amount: input.amountPaise, currency: 'INR', receipt: input.receipt, notes: input.notes }) });
    const body = await response.json().catch(() => ({})) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
    if (!response.ok || !body.id || body.amount !== input.amountPaise || body.currency !== 'INR') throw new AppError(502, 'PAYMENT_PROVIDER_ERROR', body.error?.description ?? 'Razorpay could not create a payment order.');
    return { id: body.id, amountPaise: body.amount, currency: 'INR', keyId: this.keyId, adapter: this.adapter };
  }
  verifyWebhook(rawBody: Buffer, signature: string): boolean {
    if (!/^[a-f\d]{64}$/i.test(signature)) return false;
    const expected = createHmac('sha256', this.webhookSecret).update(rawBody).digest();
    const supplied = Buffer.from(signature, 'hex');
    return supplied.length === expected.length && timingSafeEqual(expected, supplied);
  }
  verifyCheckoutSignature(providerOrderId: string, providerPaymentId: string, signature: string) {
    if (!/^[a-f\d]{64}$/i.test(signature)) return false;
    const expected = createHmac('sha256', this.keySecret).update(`${providerOrderId}|${providerPaymentId}`).digest();
    const supplied = Buffer.from(signature, 'hex');
    return supplied.length === expected.length && timingSafeEqual(expected, supplied);
  }
  async getPayment(paymentId: string) {
    const response = await this.fetcher(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, { headers: { authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}` } });
    const body = await response.json().catch(() => ({})) as { id?: string; order_id?: string; amount?: number; status?: string; error?: { description?: string } };
    if (!response.ok || !body.id) throw new AppError(502, 'PAYMENT_PROVIDER_ERROR', body.error?.description ?? 'Could not verify payment status with Razorpay.');
    return body;
  }
}
