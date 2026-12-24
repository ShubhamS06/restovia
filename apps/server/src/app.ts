import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { resolve } from 'node:path';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { env, mongoUri } from './config/env.js';
import authRoutes from './modules/auth/auth.routes.js';
import tenantRoutes from './modules/tenants/tenant.routes.js';
import branchRoutes from './modules/branches/branch.routes.js';
import rbacRoutes from './modules/rbac/rbac.routes.js';
import subscriptionRoutes from './modules/subscriptions/subscription.routes.js';
import userRoutes from './modules/users/user.routes.js';
import catalogRoutes from './modules/catalog/routes.js';
import diningRoutes from './modules/dining/routes.js';
import { invoiceRoutes, orderRoutes } from './modules/orders/routes.js';
import kitchenRoutes from './modules/kitchen/routes.js';
import reservationRoutes from './modules/dining/reservation.routes.js';
import operationsRoutes from './modules/operations/routes.js';
import integrationRoutes from './modules/integrations/routes.js';
import qrRoutes from './modules/dining/qr.routes.js';
import themeRoutes from './modules/settings/theme.routes.js';
import platformAdminRoutes from './modules/settings/platform-admin.routes.js';
import { errorHandler } from './middleware/error-handler.js';

export const app = express();
// Render terminates the public connection at one trusted proxy. Keep rate-limit
// keys tied to the actual client instead of sharing one bucket across all users.
app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false);
const imageRoot = resolve(process.cwd(), env.IMAGE_UPLOAD_DIR);
let redisIsReady = false;
export const setRedisReady = (ready: boolean) => { redisIsReady = ready; };
app.disable('x-powered-by');
app.use(helmet());
app.use('/api/v1/catalog/images', express.static(resolve(imageRoot, 'products'), { immutable: true, maxAge: '30d', fallthrough: false }));
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
app.use(express.json({ limit: '1mb', verify: (request, _response, buffer) => { (request as unknown as { rawBody?: Buffer }).rawBody = Buffer.from(buffer); } }));
app.use(cookieParser());

app.get('/health', (_request, response) => response.json({ status: 'ok', service: 'restovia-api' }));
app.get('/api/v1/health', (_request, response) => response.json({ success: true, data: { status: 'ok' } }));
app.get('/ready', (_request, response) => {
  const mongoReady = !mongoUri || mongoose.connection.readyState === 1;
  const redisReady = !env.REDIS_URL || redisIsReady;
  const isReady = mongoReady && redisReady;
  response.status(isReady ? 200 : 503).json({ status: isReady ? 'ready' : 'not-ready', dependencies: { mongo: mongoReady, redis: redisReady } });
});

app.use('/api/v1', (_request, response, next) => {
  if (mongoUri && mongoose.connection.readyState !== 1) {
    return response.status(503).json({ success: false, error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is unavailable. Start MongoDB or restore the database connection, then try again.' } });
  }
  return next();
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/settings', themeRoutes);
app.use('/api/v1/platform-admin', platformAdminRoutes);
app.use('/api/v1/tenants', tenantRoutes);
app.use('/api/v1/branches', branchRoutes);
app.use('/api/v1/rbac', rbacRoutes);
app.use('/api/v1/subscriptions', subscriptionRoutes);
app.use('/api/v1/users', userRoutes);
// Mount anonymous, token-protected QR ordering before the authenticated catalog router.
app.use('/api/v1', qrRoutes);
app.use('/api/v1', catalogRoutes);
app.use('/api/v1/tables', diningRoutes);
app.use('/api/v1/reservations', reservationRoutes);
app.use('/api/v1/kitchen', kitchenRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/invoices', invoiceRoutes);
app.use('/api/v1', operationsRoutes);
app.use('/api/v1', integrationRoutes);
app.use((_request, response) => response.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Route not found.' } }));
app.use(errorHandler);

