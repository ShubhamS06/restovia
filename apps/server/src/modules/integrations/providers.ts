import { env } from '../../config/env.js';
import { DisabledPaymentProvider, DevelopmentPaymentProvider, RazorpayPaymentProvider } from './payment-provider.js';
import { DisabledWhatsAppProvider, DevelopmentWhatsAppProvider, WhatsAppCloudProvider } from './whatsapp-provider.js';
export function paymentProvider() { if (env.PAYMENT_ADAPTER === 'razorpay') return new RazorpayPaymentProvider(env.RAZORPAY_KEY_ID!, env.RAZORPAY_KEY_SECRET!, env.RAZORPAY_WEBHOOK_SECRET!); if (env.PAYMENT_ADAPTER === 'disabled') return new DisabledPaymentProvider(); return new DevelopmentPaymentProvider(); }
export function whatsappProvider() { if (env.WHATSAPP_ADAPTER === 'cloud-api') return new WhatsAppCloudProvider(env.WHATSAPP_ACCESS_TOKEN!, env.WHATSAPP_PHONE_NUMBER_ID!, env.WHATSAPP_APP_SECRET!, env.WHATSAPP_API_VERSION); if (env.WHATSAPP_ADAPTER === 'disabled') return new DisabledWhatsAppProvider(); return new DevelopmentWhatsAppProvider(); }
