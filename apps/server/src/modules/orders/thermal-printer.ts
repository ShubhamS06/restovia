export type InvoiceReceipt = {
  seller: { name: string; gstin: string; address: string; state: string };
  buyer: { name: string; phone: string; gstin: string; supplyState: string };
  invoiceNumber: string; issuedAt: Date; items: Array<{ name: string; quantity: number; unitPricePaise: number; gstRateBps: number; totalPaise: number }>;
  subtotalPaise: number; discountPaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; totalPaise: number;
  payments: Array<{ method: string; amountPaise: number; reference: string }>;
};

export interface ThermalPrinterAdapter { print(payload: Uint8Array): Promise<void>; }
export class DevelopmentThermalPrinterAdapter implements ThermalPrinterAdapter {
  readonly jobs: Uint8Array[] = [];
  async print(payload: Uint8Array) { this.jobs.push(Uint8Array.from(payload)); }
}
export class DisabledThermalPrinterAdapter implements ThermalPrinterAdapter {
  async print(): Promise<void> { throw new AppError(503, 'PRINTER_UNAVAILABLE', 'A thermal printer is not configured for this workspace.'); }
}
export class NetworkThermalPrinterAdapter implements ThermalPrinterAdapter {
  constructor(private readonly host: string, private readonly port = 9100, private readonly timeoutMs = 5000) {}
  print(payload: Uint8Array): Promise<void> {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection({ host: this.host, port: this.port });
      let settled = false;
      const finish = (error?: Error) => { if (settled) return; settled = true; socket.destroy(); if (error) reject(error); else resolve(); };
      socket.setTimeout(this.timeoutMs, () => finish(new AppError(504, 'PRINTER_TIMEOUT', 'Thermal printer did not respond before timeout.')));
      socket.once('error', (error) => finish(new AppError(502, 'PRINTER_UNAVAILABLE', error.message)));
      socket.once('connect', () => socket.end(Buffer.from(payload)));
      socket.once('close', (hadError) => { if (!hadError) finish(); });
    });
  }
}
const developmentPrinter = new DevelopmentThermalPrinterAdapter();
export function thermalPrinterAdapter(): ThermalPrinterAdapter {
  if (env.PRINTER_ADAPTER === 'escpos-network') return new NetworkThermalPrinterAdapter(env.PRINTER_HOST!, env.PRINTER_PORT);
  if (env.PRINTER_ADAPTER === 'disabled') return new DisabledThermalPrinterAdapter();
  return developmentPrinter;
}
const money = (paise: number) => `Rs ${(paise / 100).toFixed(2)}`;
const row = (left: string, right: string, width = 32) => `${left.slice(0, Math.max(0, width - right.length)).padEnd(Math.max(0, width - right.length))}${right}`;

export function encodeThermalReceipt(invoice: InvoiceReceipt): Uint8Array {
  const esc = '\u001b'; const gs = '\u001d';
  const lines = [
    `${esc}@${esc}a\u0001${esc}E\u0001${invoice.seller.name.slice(0, 32)}${esc}E\u0000${esc}a\u0000`,
    invoice.seller.address, invoice.seller.gstin ? `GSTIN: ${invoice.seller.gstin}` : '',
    invoice.buyer.name ? `Customer: ${invoice.buyer.name}` : '', invoice.buyer.gstin ? `Buyer GSTIN: ${invoice.buyer.gstin}` : '',
    `Invoice: ${invoice.invoiceNumber}`, `Date: ${invoice.issuedAt.toISOString()}`,
    '-'.repeat(32), row('ITEM', 'AMOUNT'), ...invoice.items.flatMap((item) => [row(`${item.name} x${item.quantity}`, money(item.totalPaise)), `  GST ${item.gstRateBps / 100}%`]),
    '-'.repeat(32), row('Subtotal', money(invoice.subtotalPaise)),
    ...(invoice.discountPaise ? [row('Discount', `-${money(invoice.discountPaise)}`)] : []),
    ...(invoice.cgstPaise ? [row('CGST', money(invoice.cgstPaise)), row('SGST', money(invoice.sgstPaise))] : []),
    ...(invoice.igstPaise ? [row('IGST', money(invoice.igstPaise))] : []),
    `${esc}E\u0001${row('TOTAL', money(invoice.totalPaise))}${esc}E\u0000`,
    ...invoice.payments.map((payment) => row(payment.method.toUpperCase(), money(payment.amountPaise))),
    '', 'Thank you!', '', '', `${gs}V\u0001`,
  ].filter((line) => line !== '');
  return new TextEncoder().encode(lines.join('\n'));
}
import net from 'node:net';
import { AppError } from '../../common/errors.js';
import { env } from '../../config/env.js';
