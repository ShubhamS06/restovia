import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { jwtVerify } from 'jose';
import { env } from '../config/env.js';
import { accessKey } from '../modules/auth/token.service.js';
import { SessionModel } from '../modules/auth/session.model.js';
import { UserModel } from '../modules/auth/user.model.js';
import { TenantModel } from '../modules/tenants/tenant.model.js';
import { RoleModel } from '../modules/rbac/role.model.js';
import { BranchModel } from '../modules/branches/branch.model.js';
import type { AuthContext } from '../modules/auth/auth.types.js';

type Channel = 'orders' | 'kitchen' | 'tables';
type RealtimeSocket = Socket & { data: { auth?: AuthContext; branchRooms?: string[]; tokenExpiresAt?: number } };
let realtime: Server | undefined;
const room = (tenantId: string, branchId: string, channel: Channel) => `restovia:${tenantId}:${branchId}:${channel}`;
const allows = (auth: AuthContext, permission: string) => auth.permissions.includes('*') || auth.permissions.includes(permission);

async function authenticateSocket(socket: RealtimeSocket, next: (error?: Error) => void) {
  try {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string') throw new Error('Sign in to connect to live updates.');
    const { payload } = await jwtVerify(token, accessKey, { issuer: 'restovia-api', audience: 'restovia-web' });
    const userId = payload.sub; const sessionId = payload.sid; const tenantId = payload.tid;
    if (typeof userId !== 'string' || typeof sessionId !== 'string' || typeof tenantId !== 'string') throw new Error('The access token is invalid.');
    const [session, user, tenant] = await Promise.all([
      SessionModel.findOne({ _id: sessionId, userId, tenantId, revokedAt: null, expiresAt: { $gt: new Date() } }).select('_id'),
      UserModel.findOne({ _id: userId, status: 'active', emailVerifiedAt: { $ne: null } }).select('memberships'),
      TenantModel.findOne({ _id: tenantId, status: 'active' }).select('_id'),
    ]);
    const membership = user?.memberships.find((item) => item.tenantId.toString() === tenantId && item.status === 'active');
    if (!session || !membership || !tenant) throw new Error('Your workspace session is no longer active.');
    const role = await RoleModel.findOne({ _id: membership.roleId, tenantId }).select('permissions allBranches');
    if (!role) throw new Error('Your workspace role is unavailable.');
    socket.data.auth = { userId, sessionId, tenantId, membershipId: membership._id.toString(), roleId: membership.roleId.toString(), branchIds: membership.branchIds.map(String), allBranches: role.allBranches, permissions: role.permissions };
    socket.data.tokenExpiresAt = payload.exp ? payload.exp * 1000 : Date.now() + env.ACCESS_TOKEN_TTL_SECONDS * 1000;
    next();
  } catch (error) { next(error instanceof Error ? error : new Error('Socket authentication failed.')); }
}

export function attachRealtime(server: HttpServer) {
  realtime = new Server(server, { cors: { origin: env.WEB_ORIGIN, credentials: true }, transports: ['websocket', 'polling'] });
  realtime.use((socket, next) => { void authenticateSocket(socket as RealtimeSocket, next); });
  realtime.on('connection', (rawSocket) => {
    const socket = rawSocket as RealtimeSocket;
    const auth = socket.data.auth!;
    void (async () => {
      const branches = auth.allBranches
        ? await BranchModel.find({ tenantId: auth.tenantId, status: 'active', deletedAt: null }).select('_id').lean()
        : auth.branchIds.map((id: string) => ({ _id: id }));
      const rooms: string[] = [];
      for (const branch of branches) {
        const branchId = branch._id.toString();
        if (allows(auth, 'order.read') || allows(auth, 'order.create') || allows(auth, 'order.manage')) rooms.push(room(auth.tenantId, branchId, 'orders'));
        if (allows(auth, 'kitchen.read') || allows(auth, 'kitchen.manage')) rooms.push(room(auth.tenantId, branchId, 'kitchen'));
        if (allows(auth, 'table.read') || allows(auth, 'table.manage') || allows(auth, 'table.reserve') || allows(auth, 'table.seat')) rooms.push(room(auth.tenantId, branchId, 'tables'));
      }
      socket.data.branchRooms = rooms;
      await socket.join(rooms);
      socket.emit('restovia:connected', { channels: rooms.length });
    })().catch(() => socket.disconnect(true));

    const validateSession = setInterval(() => {
      if (Date.now() >= Number(socket.data.tokenExpiresAt)) { socket.disconnect(true); return; }
      void SessionModel.exists({ _id: auth.sessionId, userId: auth.userId, tenantId: auth.tenantId, revokedAt: null, expiresAt: { $gt: new Date() } }).then((active) => { if (!active) socket.disconnect(true); }).catch(() => socket.disconnect(true));
    }, 30_000);
    validateSession.unref();
    socket.on('disconnect', () => clearInterval(validateSession));
  });
  return realtime;
}

export function emitRealtimeEvent(channel: Channel, tenantId: string, branchId: string, event: string, data: Record<string, unknown>) {
  realtime?.to(room(tenantId, branchId, channel)).emit(`${channel}:event`, { event, tenantId, branchId, ...data, emittedAt: new Date().toISOString() });
}
