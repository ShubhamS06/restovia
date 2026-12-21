import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.string().url().default('http://localhost:5174'),
  FRONTEND_URL: z.string().url().default('http://localhost:5174'),
  IMAGE_STORAGE_PROVIDER: z.enum(['local', 'url', 'imagekit']).default('local'),
  IMAGEKIT_PRIVATE_KEY: z.string().optional(),
  IMAGE_UPLOAD_DIR: z.string().default('uploads'),
  MONGODB_URI: z.string().optional(),
  // Optional deployment alias. MONGODB_URI remains the canonical setting.
  ATLAS_MONGODB_URI: z.string().optional(),
  REDIS_URL: z.string().optional(),
  ACCESS_TOKEN_SECRET: z.string().min(32).default('restovia-development-access-secret-change-me'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(14),
  EMAIL_TOKEN_TTL_HOURS: z.coerce.number().int().min(1).max(48).default(24),
  // Temporary onboarding override; keep false once transactional email is configured.
  SKIP_REGISTRATION_EMAIL_VERIFICATION: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  EMAIL_PROVIDER: z.enum(['smtp', 'resend']).default('smtp'),
  RESEND_API_KEY: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().email().default('no-reply@example.com'),
  PAYMENT_ADAPTER: z.enum(['development', 'razorpay', 'disabled']).default('development'),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  WHATSAPP_ADAPTER: z.enum(['development', 'cloud-api', 'disabled']).default('development'),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_APP_SECRET: z.string().optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().optional(),
  WHATSAPP_API_VERSION: z.string().regex(/^v\d+\.0$/).default('v27.0'),
  PRINTER_ADAPTER: z.enum(['development', 'escpos-network', 'disabled']).default('development'),
  PRINTER_HOST: z.string().optional(),
  PRINTER_PORT: z.coerce.number().int().min(1).max(65535).default(9100),
  PLATFORM_ADMIN_TOKEN: z.string().min(32).optional(),
}).superRefine((value, context) => {
  if (value.NODE_ENV === 'production' && value.ACCESS_TOKEN_SECRET === 'restovia-development-access-secret-change-me') {
    context.addIssue({ code: 'custom', path: ['ACCESS_TOKEN_SECRET'], message: 'ACCESS_TOKEN_SECRET must be configured in production.' });
  }
  if (value.NODE_ENV === 'production' && !value.PLATFORM_ADMIN_TOKEN) context.addIssue({ code: 'custom', path: ['PLATFORM_ADMIN_TOKEN'], message: 'PLATFORM_ADMIN_TOKEN must be configured in production.' });
  if (value.NODE_ENV === 'production' && (!(value.MONGODB_URI || value.ATLAS_MONGODB_URI) || !value.WEB_ORIGIN.startsWith('https://') || !value.FRONTEND_URL.startsWith('https://'))) context.addIssue({ code: 'custom', path: ['MONGODB_URI'], message: 'Production requires MongoDB and HTTPS web/frontend origins.' });
  if (value.IMAGE_STORAGE_PROVIDER === 'imagekit' && !value.IMAGEKIT_PRIVATE_KEY) context.addIssue({ code: 'custom', path: ['IMAGEKIT_PRIVATE_KEY'], message: 'ImageKit storage requires IMAGEKIT_PRIVATE_KEY.' });
  if (value.NODE_ENV === 'production' && value.IMAGE_STORAGE_PROVIDER === 'local') context.addIssue({ code: 'custom', path: ['IMAGE_STORAGE_PROVIDER'], message: 'Production product uploads require durable image storage (ImageKit or URL mode). Local disk is ephemeral.' });
  if (value.EMAIL_PROVIDER === 'smtp') {
    const smtpValues = [value.SMTP_HOST, value.SMTP_USER, value.SMTP_PASSWORD].filter(Boolean).length;
    if (smtpValues !== 0 && smtpValues !== 3) context.addIssue({ code: 'custom', path: ['SMTP_HOST'], message: 'Configure SMTP_HOST, SMTP_USER, and SMTP_PASSWORD together.' });
  }
  if (value.PAYMENT_ADAPTER === 'razorpay' && (!value.RAZORPAY_KEY_ID || !value.RAZORPAY_KEY_SECRET || !value.RAZORPAY_WEBHOOK_SECRET)) context.addIssue({ code: 'custom', path: ['RAZORPAY_KEY_ID'], message: 'The Razorpay adapter requires key id, key secret, and webhook secret.' });
  if (value.WHATSAPP_ADAPTER === 'cloud-api' && (!value.WHATSAPP_ACCESS_TOKEN || !value.WHATSAPP_PHONE_NUMBER_ID || !value.WHATSAPP_APP_SECRET || !value.WHATSAPP_VERIFY_TOKEN)) context.addIssue({ code: 'custom', path: ['WHATSAPP_ACCESS_TOKEN'], message: 'WhatsApp Cloud API requires access token, phone number id, app secret, and verify token.' });
  if (value.PRINTER_ADAPTER === 'escpos-network' && !value.PRINTER_HOST) context.addIssue({ code: 'custom', path: ['PRINTER_HOST'], message: 'The network printer adapter requires PRINTER_HOST.' });
  if (value.NODE_ENV === 'production' && (value.PAYMENT_ADAPTER === 'development' || value.WHATSAPP_ADAPTER === 'development' || value.PRINTER_ADAPTER === 'development')) context.addIssue({ code: 'custom', path: ['NODE_ENV'], message: 'Development payment, messaging, and printer adapters cannot be enabled in production. Use a live provider or disabled mode.' });
});

export const env = envSchema.parse(process.env);
// Preserve MONGODB_URI precedence so local and existing Render configs behave as before.
export const mongoUri = env.MONGODB_URI ?? env.ATLAS_MONGODB_URI;
