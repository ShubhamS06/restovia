import { createHash, randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import { env } from '../../config/env.js';

const accessKey = new TextEncoder().encode(env.ACCESS_TOKEN_SECRET);
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const newOpaqueToken = () => randomBytes(48).toString('base64url');

export function signAccessToken(userId: string, sessionId: string, tenantId: string) {
  return new SignJWT({ sid: sessionId, tid: tenantId })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(userId)
    .setIssuer('restovia-api')
    .setAudience('restovia-web')
    .setIssuedAt()
    .setExpirationTime(`${env.ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(accessKey);
}

export { accessKey };
