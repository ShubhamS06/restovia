import nodemailer from 'nodemailer';
import { AppError } from './errors.js';
import { env } from '../config/env.js';

export async function deliverSecurityLink(email: string, subject: string, link: string) {
  if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD) {
    const transport = nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } });
    await transport.sendMail({ from: env.SMTP_FROM, to: email, subject, text: `Use this one-time link: ${link}`, html: `<p>Use this one-time link:</p><p><a href="${link}">${link}</a></p>` });
    return undefined;
  }
  if (env.NODE_ENV === 'production') throw new AppError(503, 'EMAIL_PROVIDER_UNAVAILABLE', 'Email delivery is not configured. Contact support.');
  return link;
}
