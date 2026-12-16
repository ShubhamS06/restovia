import { createHmac, timingSafeEqual } from 'node:crypto';
import { AppError } from '../../common/errors.js';

export type WhatsAppTemplate = { to: string; name: string; language: string; components?: unknown[] };
export interface WhatsAppProvider { sendTemplate(input: WhatsAppTemplate): Promise<{ adapter: 'development' | 'cloud-api' | 'disabled'; messageId: string; status: 'simulated' | 'accepted' }>; verifyWebhook(rawBody: Buffer, signature: string): boolean; }
export class DevelopmentWhatsAppProvider implements WhatsAppProvider {
  readonly adapter = 'development' as const;
  async sendTemplate(input: WhatsAppTemplate) { return { adapter: this.adapter, messageId: `dev_wa_${crypto.randomUUID()}`, status: 'simulated' as const, to: input.to, template: input.name }; }
  verifyWebhook(): boolean { return false; }
}
export class DisabledWhatsAppProvider implements WhatsAppProvider {
  async sendTemplate(): Promise<{ adapter: 'disabled'; messageId: string; status: 'accepted' }> { throw new AppError(503, 'MESSAGING_UNAVAILABLE', 'WhatsApp messaging is not configured.'); }
  verifyWebhook(): boolean { return false; }
}
export class WhatsAppCloudProvider implements WhatsAppProvider {
  readonly adapter = 'cloud-api' as const;
  constructor(private readonly accessToken: string, private readonly phoneNumberId: string, private readonly appSecret: string, private readonly apiVersion = 'v27.0', private readonly fetcher: typeof fetch = fetch) {}
  async sendTemplate(input: WhatsAppTemplate) {
    const response = await this.fetcher(`https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages`, { method: 'POST', headers: { authorization: `Bearer ${this.accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: input.to, type: 'template', template: { name: input.name, language: { code: input.language }, ...(input.components ? { components: input.components } : {}) } }) });
    const body = await response.json().catch(() => ({})) as { messages?: Array<{ id?: string }>; error?: { message?: string } };
    const messageId = body.messages?.[0]?.id;
    if (!response.ok || !messageId) throw new AppError(502, 'WHATSAPP_PROVIDER_ERROR', body.error?.message ?? 'WhatsApp could not accept the template message.');
    return { adapter: this.adapter, messageId, status: 'accepted' as const };
  }
  verifyWebhook(rawBody: Buffer, signature: string) {
    const match = /^sha256=([a-f\d]{64})$/i.exec(signature);
    if (!match) return false;
    const expected = createHmac('sha256', this.appSecret).update(rawBody).digest(); const supplied = Buffer.from(match[1], 'hex');
    return supplied.length === expected.length && timingSafeEqual(expected, supplied);
  }
}
