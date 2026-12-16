import { AppError } from '../../common/errors.js';
import { env } from '../../config/env.js';
import type { AuthContext } from '../auth/auth.types.js';
import { InvoiceModel, OrderModel } from '../orders/models.js';
import { checkoutOrder, getOrder } from '../orders/service.js';
import { PaymentAttemptModel, WhatsAppLogModel } from './models.js';
import { DevelopmentPaymentProvider } from './payment-provider.js';
import { paymentProvider, whatsappProvider } from './providers.js';
import { receiptForOrder, getInvoice } from '../orders/service.js';
import { thermalPrinterAdapter } from '../orders/thermal-printer.js';

export function adapterStatus() { return { payments: env.PAYMENT_ADAPTER, messaging: env.WHATSAPP_ADAPTER, printer: env.PRINTER_ADAPTER }; }
export async function printInvoice(auth: AuthContext, invoiceId: string) {
  const invoice = await getInvoice(auth, invoiceId);
  const receipt = await receiptForOrder(auth, String(invoice.orderId));
  await thermalPrinterAdapter().print(Buffer.from(receipt.data, 'base64'));
  return { adapter: env.PRINTER_ADAPTER, invoiceId, bytes: Buffer.from(receipt.data, 'base64').length, status: env.PRINTER_ADAPTER === 'development' ? 'simulated' : 'sent' };
}
export async function createPaymentSession(auth: AuthContext, orderId: string) {
  const order = await getOrder(auth, orderId);
  if (order.status !== 'open') throw new AppError(409, 'ORDER_NOT_OPEN', 'Only an open order can be paid online.');
  const pending = await PaymentAttemptModel.exists({ tenantId: auth.tenantId, orderId: order._id, status: 'created' });
  if (pending) throw new AppError(409, 'PAYMENT_ATTEMPT_PENDING', 'This order already has a pending online payment.');
  const provider = paymentProvider();
  const created = await provider.createOrder({ amountPaise: order.totalPaise, receipt: order.orderNumber, notes: { restoviaOrderId: order.id, tenantId: auth.tenantId } });
  const attempt = await PaymentAttemptModel.create({ tenantId: auth.tenantId, branchId: order.branchId, orderId: order._id, adapter: created.adapter, providerOrderId: created.id, amountPaise: order.totalPaise, createdBy: auth.userId });
  return { attemptId: attempt.id, providerOrderId: created.id, amountPaise: created.amountPaise, currency: created.currency, adapter: created.adapter, ...(created.keyId ? { keyId: created.keyId } : {}) };
}
async function settlePayment(providerOrderId: string, paymentId: string, amountPaise: number) {
  const attempt = await PaymentAttemptModel.findOne({ providerOrderId });
  if (!attempt) throw new AppError(404, 'PAYMENT_ATTEMPT_NOT_FOUND', 'Payment attempt was not found.');
  if (attempt.status === 'paid') return { alreadyProcessed: true, orderId: attempt.orderId.toString(), invoice: await InvoiceModel.findOne({ tenantId: attempt.tenantId, orderId: attempt.orderId }) };
  if (attempt.status !== 'created') throw new AppError(409, 'PAYMENT_ATTEMPT_CLOSED', 'Payment attempt is no longer active.');
  if (amountPaise !== attempt.amountPaise) throw new AppError(400, 'PAYMENT_AMOUNT_MISMATCH', 'The provider payment amount does not match the order total.');
  const order = await OrderModel.findOne({ _id: attempt.orderId, tenantId: attempt.tenantId, branchId: attempt.branchId });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order associated with this payment was not found.');
  let invoice;
  if (order.status === 'open') invoice = (await checkoutOrder({ userId: attempt.createdBy.toString(), tenantId: attempt.tenantId.toString(), branchIds: [attempt.branchId.toString()], allBranches: true } as AuthContext, order.id, [{ method: 'upi', amountPaise, reference: paymentId }])).invoice;
  else if (order.status === 'paid') invoice = await InvoiceModel.findOne({ tenantId: attempt.tenantId, orderId: order._id });
  else throw new AppError(409, 'ORDER_NOT_PAYABLE', 'This order cannot be paid.');
  await PaymentAttemptModel.updateOne({ _id: attempt._id, status: 'created' }, { $set: { status: 'paid', providerPaymentId: paymentId, paidAt: new Date() } });
  return { alreadyProcessed: false, orderId: order.id, invoice };
}
export async function confirmDevelopmentPayment(auth: AuthContext, attemptId: string) {
  if (env.PAYMENT_ADAPTER !== 'development' || env.NODE_ENV === 'production') throw new AppError(404, 'DEV_ADAPTER_DISABLED', 'Development payment confirmation is disabled.');
  const attempt = await PaymentAttemptModel.findOne({ _id: attemptId, tenantId: auth.tenantId, adapter: 'development' });
  if (!attempt) throw new AppError(404, 'PAYMENT_ATTEMPT_NOT_FOUND', 'Development payment attempt was not found.');
  if (!auth.allBranches && !auth.branchIds.includes(attempt.branchId.toString())) throw new AppError(404, 'PAYMENT_ATTEMPT_NOT_FOUND', 'Development payment attempt was not found.');
  const provider = paymentProvider();
  if (!(provider instanceof DevelopmentPaymentProvider)) throw new AppError(409, 'PAYMENT_ADAPTER_MISMATCH', 'Development adapter is not active.');
  const payment = provider.createCapturedPayment(attempt.providerOrderId);
  const result = await settlePayment(attempt.providerOrderId, payment.id, attempt.amountPaise);
  return { ...result, paymentId: payment.id, adapter: 'development' as const };
}
export async function confirmRazorpayCheckout(auth: AuthContext, input: { providerOrderId: string; providerPaymentId: string; signature: string }) {
  const attempt = await PaymentAttemptModel.findOne({ providerOrderId: input.providerOrderId, tenantId: auth.tenantId, adapter: 'razorpay' });
  if (!attempt) throw new AppError(404, 'PAYMENT_ATTEMPT_NOT_FOUND', 'Razorpay payment attempt was not found.');
  if (!auth.allBranches && !auth.branchIds.includes(attempt.branchId.toString())) throw new AppError(404, 'PAYMENT_ATTEMPT_NOT_FOUND', 'Razorpay payment attempt was not found.');
  const provider = paymentProvider();
  if (!('verifyCheckoutSignature' in provider) || !provider.verifyCheckoutSignature(input.providerOrderId, input.providerPaymentId, input.signature)) throw new AppError(400, 'PAYMENT_SIGNATURE_INVALID', 'Razorpay payment signature is invalid.');
  const payment = await provider.getPayment(input.providerPaymentId);
  if (payment.order_id !== input.providerOrderId || payment.amount !== attempt.amountPaise || payment.status !== 'captured') throw new AppError(409, 'PAYMENT_NOT_CAPTURED', 'Razorpay has not confirmed a captured payment for this order.');
  return { ...(await settlePayment(input.providerOrderId, input.providerPaymentId, payment.amount)), paymentId: payment.id, adapter: 'razorpay' as const };
}
export async function processRazorpayWebhook(rawBody: Buffer, signature: string) {
  const provider = paymentProvider();
  if (!provider.verifyWebhook(rawBody, signature)) throw new AppError(401, 'WEBHOOK_SIGNATURE_INVALID', 'Razorpay webhook signature is invalid.');
  const event = JSON.parse(rawBody.toString('utf8')) as { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; status?: string } } } };
  const payment = event.payload?.payment?.entity;
  if (event.event === 'payment.captured' && payment?.id && payment.order_id && typeof payment.amount === 'number') return settlePayment(payment.order_id, payment.id, payment.amount);
  if (event.event === 'payment.failed' && payment?.order_id) await PaymentAttemptModel.updateOne({ providerOrderId: payment.order_id, status: 'created' }, { $set: { status: 'failed', providerPaymentId: payment.id ?? '' } });
  return { ignored: true };
}
export async function sendWhatsAppTemplate(auth: AuthContext, input: { to: string; name: string; language: string; components?: unknown[] }) {
  const result = await whatsappProvider().sendTemplate(input);
  await WhatsAppLogModel.create({ tenantId: auth.tenantId, to: input.to, templateName: input.name, adapter: result.adapter, providerMessageId: result.messageId, status: result.status, createdBy: auth.userId });
  return result;
}
export async function verifyWhatsAppChallenge(mode: string, token: string, challenge: string) {
  if (env.WHATSAPP_ADAPTER !== 'cloud-api' || mode !== 'subscribe' || !env.WHATSAPP_VERIFY_TOKEN || token !== env.WHATSAPP_VERIFY_TOKEN) throw new AppError(403, 'WEBHOOK_VERIFICATION_FAILED', 'WhatsApp webhook verification failed.');
  return challenge;
}
export function verifyWhatsAppWebhook(rawBody: Buffer, signature: string) {
  if (env.WHATSAPP_ADAPTER !== 'cloud-api' || !whatsappProvider().verifyWebhook(rawBody, signature)) throw new AppError(401, 'WEBHOOK_SIGNATURE_INVALID', 'WhatsApp webhook signature is invalid.');
  return { accepted: true };
}
