import net from 'node:net';
import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { DevelopmentPaymentProvider, RazorpayPaymentProvider } from '../src/modules/integrations/payment-provider.js';
import { DevelopmentWhatsAppProvider, WhatsAppCloudProvider } from '../src/modules/integrations/whatsapp-provider.js';
import { DevelopmentThermalPrinterAdapter, NetworkThermalPrinterAdapter } from '../src/modules/orders/thermal-printer.js';

describe('development adapters', () => {
  it('simulates payment, messaging, and keeps receipt jobs locally', async () => {
    const payment = new DevelopmentPaymentProvider();
    const order = await payment.createOrder({ amountPaise: 12500, receipt: 'R-1', notes: {} });
    expect(order).toMatchObject({ amountPaise: 12500, currency: 'INR', adapter: 'development' });
    expect(order.id).toMatch(/^dev_pay_/);
    expect(payment.createCapturedPayment(order.id)).toMatchObject({ orderId: order.id, status: 'captured' });
    const whatsapp = await new DevelopmentWhatsAppProvider().sendTemplate({ to: '+919999999999', name: 'receipt', language: 'en' });
    expect(whatsapp).toMatchObject({ adapter: 'development', status: 'simulated' });
    const printer = new DevelopmentThermalPrinterAdapter();
    await printer.print(Uint8Array.from([27, 64, 65]));
    expect([...printer.jobs[0]]).toEqual([27, 64, 65]);
  });
});

describe('live adapters with isolated provider endpoints', () => {
  it('uses Razorpay order/payment endpoints and validates checkout/webhook signatures', async () => {
    const fetcher = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'order_live_1', amount: 4200, currency: 'INR' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'pay_live_1', order_id: 'order_live_1', amount: 4200, status: 'captured' }), { status: 200 }));
    const provider = new RazorpayPaymentProvider('key', 'secret', 'hook', fetcher);
    const order = await provider.createOrder({ amountPaise: 4200, receipt: 'R-7', notes: { tenantId: 't1' } });
    expect(order).toMatchObject({ id: 'order_live_1', keyId: 'key', adapter: 'razorpay' });
    expect(fetcher.mock.calls[0][0]).toBe('https://api.razorpay.com/v1/orders');
    expect((fetcher.mock.calls[0][1]?.headers as Record<string, string>).authorization).toBe(`Basic ${Buffer.from('key:secret').toString('base64')}`);
    const signature = createHmac('sha256', 'secret').update('order_live_1|pay_live_1').digest('hex');
    expect(provider.verifyCheckoutSignature('order_live_1', 'pay_live_1', signature)).toBe(true);
    expect(provider.verifyCheckoutSignature('order_live_1', 'pay_live_1', 'bad')).toBe(false);
    const payment = await provider.getPayment('pay_live_1');
    expect(payment.status).toBe('captured');
    const raw = Buffer.from('{"event":"payment.captured"}');
    const webhook = createHmac('sha256', 'hook').update(raw).digest('hex');
    expect(provider.verifyWebhook(raw, webhook)).toBe(true);
    expect(provider.verifyWebhook(raw, '0'.repeat(64))).toBe(false);
  });

  it('sends WhatsApp Cloud API templates and verifies Meta webhook signatures', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ messages: [{ id: 'wamid.1' }] }), { status: 200 }));
    const provider = new WhatsAppCloudProvider('token', 'phone-1', 'app-secret', 'v27.0', fetcher);
    const result = await provider.sendTemplate({ to: '+919999999999', name: 'order_ready', language: 'en' });
    expect(result).toEqual({ adapter: 'cloud-api', messageId: 'wamid.1', status: 'accepted' });
    expect(fetcher.mock.calls[0][0]).toBe('https://graph.facebook.com/v27.0/phone-1/messages');
    expect((fetcher.mock.calls[0][1]?.headers as Record<string, string>).authorization).toBe('Bearer token');
    const raw = Buffer.from('{"entry":[]}');
    const signature = `sha256=${createHmac('sha256', 'app-secret').update(raw).digest('hex')}`;
    expect(provider.verifyWebhook(raw, signature)).toBe(true);
    expect(provider.verifyWebhook(raw, 'sha256=' + '0'.repeat(64))).toBe(false);
  });

  it('streams receipt bytes to a TCP ESC/POS printer adapter', async () => {
    const received: number[] = [];
    const server = net.createServer((socket) => { socket.on('data', (data) => received.push(...data)); });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as net.AddressInfo).port;
    try {
      await new NetworkThermalPrinterAdapter('127.0.0.1', port).print(Uint8Array.from([27, 64, 82, 49]));
      expect(received).toEqual([27, 64, 82, 49]);
    } finally { await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
  });
});
