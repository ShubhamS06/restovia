import mongoose from 'mongoose';
import { AppError } from '../../common/errors.js';
import { assertBranchAccess } from '../../common/branch-access.js';
import type { AuthContext } from '../auth/auth.types.js';
import { CategoryModel } from '../catalog/models.js';
import { BranchModel } from '../branches/branch.model.js';
import { DiningTableModel } from '../dining/models.js';
import { OrderModel } from '../orders/models.js';
import { emitRealtimeEvent } from '../../realtime/socket.js';
import { KitchenStationModel, KitchenTicketModel } from './models.js';

function validId(id: string, label: string) { if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'INVALID_ID', `${label} is invalid.`); }

export async function listStations(auth: AuthContext, branchId?: string) {
  const branches = branchId ? [(await assertBranchAccess(auth, branchId))._id] : auth.allBranches ? undefined : auth.branchIds;
  const query = { tenantId: auth.tenantId, active: true, ...(branches ? { branchId: { $in: branches } } : {}) };
  const stations = await KitchenStationModel.find(query).populate('categoryIds', 'name').sort({ branchId: 1, name: 1 }).lean();
  return stations;
}
export async function createStation(auth: AuthContext, input: { branchId: string; name: string; categoryIds: string[]; isDefault: boolean }) {
  const branch = await assertBranchAccess(auth, input.branchId);
  if (input.categoryIds.length && await CategoryModel.countDocuments({ tenantId: auth.tenantId, _id: { $in: input.categoryIds } }) !== new Set(input.categoryIds).size) throw new AppError(400, 'INVALID_CATEGORIES', 'Select categories in this workspace.');
  if (input.isDefault) await KitchenStationModel.updateMany({ tenantId: auth.tenantId, branchId: branch._id }, { $set: { isDefault: false } });
  const station = await KitchenStationModel.create({ ...input, tenantId: auth.tenantId, branchId: branch._id });
  emitRealtimeEvent('kitchen', auth.tenantId, branch.id, 'station.created', { stationId: station.id });
  return station;
}
export async function updateStation(auth: AuthContext, stationId: string, input: Partial<{ name: string; categoryIds: string[]; isDefault: boolean; active: boolean }>) {
  validId(stationId, 'Station ID');
  const station = await KitchenStationModel.findOne({ _id: stationId, tenantId: auth.tenantId });
  if (!station) throw new AppError(404, 'STATION_NOT_FOUND', 'Kitchen station not found.');
  const branch = await assertBranchAccess(auth, station.branchId.toString());
  if (input.categoryIds && await CategoryModel.countDocuments({ tenantId: auth.tenantId, _id: { $in: input.categoryIds } }) !== new Set(input.categoryIds).size) throw new AppError(400, 'INVALID_CATEGORIES', 'Select categories in this workspace.');
  if (input.isDefault) await KitchenStationModel.updateMany({ tenantId: auth.tenantId, branchId: station.branchId, _id: { $ne: station._id } }, { $set: { isDefault: false } });
  Object.assign(station, input); await station.save();
  emitRealtimeEvent('kitchen', auth.tenantId, branch.id, 'station.updated', { stationId: station.id });
  return station;
}

export async function createKitchenTickets(auth: AuthContext, order: { _id: unknown; id: string; tenantId: unknown; branchId: unknown; orderNumber: string; tableId?: unknown | null; items: Array<{ productId: unknown; categoryId?: unknown; name: string; quantity: number }>; notes?: string }) {
  const branchId = String(order.branchId);
  let stations = await KitchenStationModel.find({ tenantId: auth.tenantId, branchId, active: true }).sort({ isDefault: -1, name: 1 });
  let fallback = stations.find((station) => station.isDefault);
  if (!fallback) {
    fallback = await KitchenStationModel.create({ tenantId: auth.tenantId, branchId, name: 'Kitchen', categoryIds: [], isDefault: true });
    stations = [...stations, fallback];
  }
  const routes = new Map<string, { station: (typeof stations)[number]; items: typeof order.items }>();
  for (const item of order.items) {
    const station = stations.find((candidate) => candidate.categoryIds.some((categoryId) => String(categoryId) === String(item.categoryId))) ?? fallback;
    const key = station.id;
    const route = routes.get(key) ?? { station, items: [] };
    route.items.push(item);
    routes.set(key, route);
  }
  const table = order.tableId ? await DiningTableModel.findOne({ _id: order.tableId, tenantId: auth.tenantId }).select('name') : null;
  const tickets = [...routes.values()];
  for (const [index, { station, items }] of tickets.entries()) {
    const ticket = await KitchenTicketModel.create({
      tenantId: auth.tenantId, branchId, orderId: order._id as mongoose.Types.ObjectId, orderNumber: order.orderNumber, tableName: table?.name ?? '',
      ticketNumber: `${order.orderNumber}-K${index + 1}`, stationId: station._id, stationName: station.name,
      items: items.map((item) => ({ productId: item.productId, categoryId: item.categoryId, name: item.name, quantity: item.quantity, notes: order.notes ?? '' })),
      notes: order.notes ?? '', createdBy: auth.userId,
    });
    emitRealtimeEvent('kitchen', auth.tenantId, branchId, 'ticket.created', { ticketId: ticket.id, orderId: String(order._id), orderNumber: order.orderNumber, stationId: ticket.stationId?.toString(), status: ticket.status });
  }
  await OrderModel.updateOne({ _id: order._id, tenantId: auth.tenantId }, { $set: { kitchenStatus: 'queued' } });
}

export async function listTickets(auth: AuthContext, branchId: string, status?: string, stationId?: string) {
  const branch = await assertBranchAccess(auth, branchId);
  const allowedStatuses = ['queued', 'preparing', 'ready', 'served', 'cancelled'] as const;
  const statusFilter: (typeof allowedStatuses)[number] | { $in: ('queued'|'preparing'|'ready')[] } = status && allowedStatuses.includes(status as (typeof allowedStatuses)[number]) ? status as (typeof allowedStatuses)[number] : { $in: ['queued', 'preparing', 'ready'] };
  const query = { tenantId: auth.tenantId, branchId: branch._id, status: statusFilter, ...(stationId && mongoose.isValidObjectId(stationId) ? { stationId } : {}) };
  return KitchenTicketModel.find(query).sort({ createdAt: 1 }).limit(300).lean();
}

const allowedNext: Record<string, string[]> = { queued: ['preparing'], preparing: ['ready'], ready: ['served'] };
export async function updateTicketStatus(auth: AuthContext, ticketId: string, status: 'preparing' | 'ready' | 'served') {
  validId(ticketId, 'Ticket ID');
  const ticket = await KitchenTicketModel.findOne({ _id: ticketId, tenantId: auth.tenantId });
  if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'Kitchen ticket not found.');
  const branch = await assertBranchAccess(auth, ticket.branchId.toString());
  if (!allowedNext[ticket.status]?.includes(status)) throw new AppError(409, 'INVALID_KITCHEN_TRANSITION', `A ${ticket.status} ticket cannot move to ${status}.`);
  const now = new Date();
  ticket.status = status;
  if (status === 'preparing') ticket.startedAt = now;
  if (status === 'ready') ticket.readyAt = now;
  if (status === 'served') ticket.servedAt = now;
  ticket.items.forEach((item) => { item.status = status; });
  await ticket.save();
  const tickets = await KitchenTicketModel.find({ tenantId: auth.tenantId, orderId: ticket.orderId }).select('status').lean();
  const kitchenStatus = tickets.every((item) => item.status === 'served') ? 'served' : tickets.every((item) => item.status === 'ready' || item.status === 'served') ? 'ready' : tickets.some((item) => item.status === 'preparing') ? 'preparing' : 'queued';
  await OrderModel.updateOne({ _id: ticket.orderId, tenantId: auth.tenantId }, { $set: { kitchenStatus } });
  emitRealtimeEvent('kitchen', auth.tenantId, branch.id, 'ticket.updated', { ticketId: ticket.id, orderId: ticket.orderId.toString(), orderNumber: ticket.orderNumber, status, kitchenStatus });
  emitRealtimeEvent('orders', auth.tenantId, branch.id, 'order.kitchen-status', { orderId: ticket.orderId.toString(), orderNumber: ticket.orderNumber, kitchenStatus });
  return ticket;
}

export async function cancelTickets(auth: AuthContext, orderId: string, branchId: string) {
  const branch = await assertBranchAccess(auth, branchId);
  const tickets = await KitchenTicketModel.find({ tenantId: auth.tenantId, orderId, branchId: branch._id, status: { $in: ['queued', 'preparing', 'ready'] } });
  await Promise.all(tickets.map(async (ticket) => { ticket.status = 'cancelled'; ticket.items.forEach((item) => { item.status = 'cancelled'; }); await ticket.save(); emitRealtimeEvent('kitchen', auth.tenantId, branch.id, 'ticket.cancelled', { ticketId: ticket.id, orderId, orderNumber: ticket.orderNumber, status: 'cancelled' }); }));
}
