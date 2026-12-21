import nodemailer from 'nodemailer';
import { AppError } from './errors.js';
import { env } from '../config/env.js';

export async function deliverSecurityLink(email: string, subject: string, link: string) {
  const text = `Use this one-time link: ${link}`;
  const html = `<p>Use this one-time link:</p><p><a href="${link}">${link}</a></p>`;

  if (env.EMAIL_PROVIDER === 'resend') {
    if (!env.RESEND_API_KEY) throw new AppError(503, 'EMAIL_PROVIDER_UNAVAILABLE', 'Email delivery is not configured. Contact support.');
    let response: Response;
    try {
      response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: env.SMTP_FROM, to: [email], subject, text, html }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new AppError(502, 'EMAIL_PROVIDER_UNAVAILABLE', 'Could not reach the email provider. Try again later.');
    }
    if (!response.ok) throw new AppError(502, 'EMAIL_DELIVERY_FAILED', 'The email provider rejected the message. Check the API key and verified sender address.');
    return undefined;
  }

  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD) {
    const transport = nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } });
    await transport.sendMail({ from: env.SMTP_FROM, to: email, subject, text, html });
    return undefined;
  }
  if (env.NODE_ENV === 'production') throw new AppError(503, 'EMAIL_PROVIDER_UNAVAILABLE', 'Email delivery is not configured. Contact support.');
  return link;
}
