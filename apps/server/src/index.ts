import 'dotenv/config';
import mongoose from 'mongoose';
import { createClient } from 'redis';
import pino from 'pino';
import { createServer } from 'node:http';
import { env } from './config/env.js';
import { app, setRedisReady } from './app.js';
import { ensurePlatformCatalog } from './modules/auth/auth.service.js';
import { attachRealtime } from './realtime/socket.js';

const logger = pino({ name: 'restovia-api' });
let redisClient: ReturnType<typeof createClient> | undefined;

async function start() {
  if (env.MONGODB_URI) {
    await mongoose.connect(env.MONGODB_URI);
    await ensurePlatformCatalog();
  }
  if (env.REDIS_URL) {
    redisClient = createClient({ url: env.REDIS_URL });
    redisClient.on('error', (error) => { setRedisReady(false); logger.error({ error }, 'Redis connection error'); });
    redisClient.on('ready', () => setRedisReady(true));
    redisClient.on('end', () => setRedisReady(false));
    try {
      await redisClient.connect();
      setRedisReady(redisClient.isReady);
    } catch (error) {
      // Redis is not used by Phase 2 request paths. Keep the API available for
      // auth/workspace setup, while /ready reports the missing dependency.
      setRedisReady(false);
      logger.warn({ error }, 'Redis is unavailable; continuing without cache/queue services');
    }
  }
  const server = createServer(app);
  const io = attachRealtime(server);
  server.listen(env.PORT, () => logger.info({ port: env.PORT, environment: env.NODE_ENV }, 'Restovia API listening'));
  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down');
    io.close();
    server.close();
    await redisClient?.quit().catch(() => undefined);
    await mongoose.disconnect();
    process.exit(0);
  };
  process.once('SIGINT', () => { void shutdown('SIGINT'); });
  process.once('SIGTERM', () => { void shutdown('SIGTERM'); });
}

start().catch((error: unknown) => { logger.error({ error }, 'API startup failed'); process.exit(1); });
