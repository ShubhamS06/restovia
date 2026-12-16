import mongoose from 'mongoose';
import { AppError } from '../../common/errors.js';
import { assertBranchAccess } from '../../common/branch-access.js';
import { emitRealtimeEvent } from '../../realtime/socket.js';
import type { AuthContext } from '../auth/auth.types.js';
import { OrderModel } from '../orders/models.js';
import { DiningTableModel, ReservationModel } from './models.js';

function validId(id: string) { if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'INVALID_ID', 'Reservation ID is invalid.'); }

export async function listReservations(auth: AuthContext, branchId: string, includeHistory = false) {
  const branch = await assertBranchAccess(auth, branchId);
  return ReservationModel.find({ tenantId: auth.tenantId, branchId: branch._id, ...(includeHistory ? {} : { status: { $in: ['reserved', 'seated'] }, endsAt: { $gt: new Date() } }) }).populate('tableId', 'name section capacity').sort({ startsAt: 1 }).limit(300).lean();
}

export async function createReservation(auth: AuthContext, input: { branchId: string; tableId: string; guestName: string; phone: string; guestCount: number; startsAt: Date; endsAt: Date; notes: string }) {
  const branch = await assertBranchAccess(auth, input.branchId);
  if (!mongoose.isValidObjectId(input.tableId)) throw new AppError(400, 'INVALID_TABLE_ID', 'Table ID is invalid.');
  const table = await DiningTableModel.findOne({ _id: input.tableId, tenantId: auth.tenantId, branchId: branch._id, active: true });
  if (!table) throw new AppError(404, 'TABLE_NOT_FOUND', 'Table not found.');
  if (input.guestCount > table.capacity) throw new AppError(400, 'TABLE_CAPACITY_EXCEEDED', 'Guest count exceeds this table’s capacity.');
  const overlap = await ReservationModel.exists({ tenantId: auth.tenantId, branchId: branch._id, tableId: table._id, status: { $in: ['reserved', 'seated'] }, startsAt: { $lt: input.endsAt }, endsAt: { $gt: input.startsAt } });
  if (overlap) throw new AppError(409, 'TABLE_ALREADY_RESERVED', 'This table already has a reservation during that time.');
  const reservation = await ReservationModel.create({ ...input, tenantId: auth.tenantId, branchId: branch._id, createdBy: auth.userId });
  if (table.state === 'available') { table.state = 'reserved'; await table.save(); }
  emitRealtimeEvent('tables', auth.tenantId, branch.id, 'reservation.created', { reservationId: reservation.id, tableId: table.id, guestName: reservation.guestName, startsAt: reservation.startsAt, status: reservation.status });
  return reservation;
}

export async function seatReservation(auth: AuthContext, reservationId: string) {
  validId(reservationId);
  const reservation = await ReservationModel.findOne({ _id: reservationId, tenantId: auth.tenantId, status: 'reserved' });
  if (!reservation) throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Active reservation not found.');
  const branch = await assertBranchAccess(auth, reservation.branchId.toString());
  const table = await DiningTableModel.findOne({ _id: reservation.tableId, tenantId: auth.tenantId, branchId: branch._id, active: true });
  if (!table) throw new AppError(404, 'TABLE_NOT_FOUND', 'Reserved table not found.');
  if (table.state === 'occupied') throw new AppError(409, 'TABLE_OCCUPIED', 'This table already has an open order.');
  if (reservation.guestCount > table.capacity) throw new AppError(409, 'TABLE_CAPACITY_CHANGED', 'The table capacity is now below the reservation guest count.');
  reservation.status = 'seated'; await reservation.save();
  table.state = 'reserved'; await table.save();
  emitRealtimeEvent('tables', auth.tenantId, branch.id, 'reservation.seated', { reservationId: reservation.id, tableId: table.id, guestName: reservation.guestName, status: reservation.status });
  return reservation;
}

export async function cancelReservation(auth: AuthContext, reservationId: string) {
  validId(reservationId);
  const reservation = await ReservationModel.findOne({ _id: reservationId, tenantId: auth.tenantId, status: { $in: ['reserved', 'seated'] } });
  if (!reservation) throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Active reservation not found.');
  const branch = await assertBranchAccess(auth, reservation.branchId.toString());
  if (reservation.status === 'seated' && await OrderModel.exists({ tenantId: auth.tenantId, reservationId: reservation._id, status: 'open' })) throw new AppError(409, 'RESERVATION_ORDER_OPEN', 'Cancel the active order before cancelling this seated reservation.');
  reservation.status = 'cancelled'; await reservation.save();
  const pending = await ReservationModel.exists({ tenantId: auth.tenantId, tableId: reservation.tableId, status: 'reserved', endsAt: { $gt: new Date() } });
  await DiningTableModel.updateOne({ _id: reservation.tableId, tenantId: auth.tenantId, branchId: branch._id, state: 'reserved' }, { $set: { state: pending ? 'reserved' : 'available' } });
  emitRealtimeEvent('tables', auth.tenantId, branch.id, 'reservation.cancelled', { reservationId: reservation.id, tableId: reservation.tableId.toString(), status: reservation.status });
  return reservation;
}

export async function completeReservation(auth: AuthContext, reservationId: string) {
  validId(reservationId);
  const reservation = await ReservationModel.findOne({ _id: reservationId, tenantId: auth.tenantId, status: 'seated' });
  if (!reservation) return;
  const branch = await assertBranchAccess(auth, reservation.branchId.toString());
  reservation.status = 'completed'; await reservation.save();
  emitRealtimeEvent('tables', auth.tenantId, branch.id, 'reservation.completed', { reservationId: reservation.id, tableId: reservation.tableId.toString(), status: reservation.status });
}

export async function releaseOrderTable(auth: AuthContext, order: { tableId?: unknown | null; reservationId?: unknown | null; _id: unknown }) {
  if (!order.tableId) return;
  if (order.reservationId) await completeReservation(auth, String(order.reservationId));
  const pending = await ReservationModel.exists({ tenantId: auth.tenantId, tableId: order.tableId, status: 'reserved', endsAt: { $gt: new Date() } });
  const table = await DiningTableModel.findOneAndUpdate({ _id: order.tableId, tenantId: auth.tenantId, state: 'occupied' }, { $set: { state: pending ? 'reserved' : 'available' } }, { returnDocument: 'after' });
  if (table) emitRealtimeEvent('tables', auth.tenantId, table.branchId.toString(), 'table.updated', { tableId: table.id, name: table.name, state: table.state, orderId: String(order._id) });
}
