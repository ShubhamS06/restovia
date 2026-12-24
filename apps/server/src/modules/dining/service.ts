import { AppError } from '../../common/errors.js';
import { assertBranchAccess } from '../../common/branch-access.js';
import type { AuthContext } from '../auth/auth.types.js';
import { DiningTableModel, ReservationModel } from './models.js';
import { OrderModel } from '../orders/models.js';
import { PlanModel } from '../subscriptions/plan.model.js';
import { SubscriptionModel } from '../subscriptions/subscription.model.js';
import { emitRealtimeEvent } from '../../realtime/socket.js';

export async function listTables(auth: AuthContext, branchId?: string) { const branches = branchId ? [(await assertBranchAccess(auth, branchId)).id] : auth.allBranches ? undefined : auth.branchIds; return DiningTableModel.find({ tenantId: auth.tenantId, ...(branches ? { branchId: { $in: branches } } : {}) }).sort({ branchId: 1, name: 1 }).lean(); }
export async function createTable(auth: AuthContext, input: Record<string, unknown>) {
  const branch = await assertBranchAccess(auth, input.branchId as string);
  const subscription = await SubscriptionModel.findOne({ tenantId: auth.tenantId, status: { $in: ['active', 'trialing'] } }).select('planId');
  const plan = subscription ? await PlanModel.findOne({ _id: subscription.planId, active: true }).select('limits.tables') : null;
  const tableCount = await DiningTableModel.countDocuments({ tenantId: auth.tenantId, active: true });
  if (!plan?.limits || tableCount >= plan.limits.tables) throw new AppError(403, 'PLAN_LIMIT_REACHED', `Your plan allows ${plan?.limits?.tables ?? 0} active tables.`);
  const table = await DiningTableModel.create({ ...input, tenantId: auth.tenantId, branchId: branch._id });
  emitRealtimeEvent('tables', auth.tenantId, branch.id, 'table.created', { tableId: table.id, name: table.name, state: table.state });
  return table;
}
export async function updateTable(auth: AuthContext, id: string, input: Record<string, unknown>) {
  const table = await DiningTableModel.findOne({ _id: id, tenantId: auth.tenantId });
  if (!table) throw new AppError(404, 'TABLE_NOT_FOUND', 'Table not found.');
  const branch = await assertBranchAccess(auth, table.branchId.toString());
  if (table.state !== 'available' && input.active === false) throw new AppError(409, 'TABLE_IN_USE', 'An occupied or reserved table cannot be deactivated.');
  const nextState = input.state as 'available' | 'occupied' | 'reserved' | undefined;
  if (nextState && nextState !== table.state) {
    if (nextState === 'occupied') throw new AppError(409, 'TABLE_STATE_ORDER_MANAGED', 'Open an order to mark a table occupied.');
    const openOrder = await OrderModel.exists({ tenantId: auth.tenantId, branchId: table.branchId, tableId: table._id, status: 'open' });
    if (openOrder) throw new AppError(409, 'TABLE_HAS_OPEN_ORDER', 'Close or cancel the open order before changing this table state.');
    if (nextState === 'available') {
      const activeReservation = await ReservationModel.exists({ tenantId: auth.tenantId, branchId: table.branchId, tableId: table._id, $or: [{ status: 'seated' }, { status: 'reserved', endsAt: { $gt: new Date() } }] });
      if (activeReservation) throw new AppError(409, 'TABLE_HAS_ACTIVE_RESERVATION', 'Cancel or complete the active reservation before making this table available.');
    }
  }
  Object.assign(table, input);
  await table.save();
  emitRealtimeEvent('tables', auth.tenantId, branch.id, 'table.updated', { tableId: table.id, name: table.name, state: table.state });
  return table;
}
export async function deleteTable(auth: AuthContext, id: string) { const table = await DiningTableModel.findOne({ _id: id, tenantId: auth.tenantId }); if (!table) throw new AppError(404, 'TABLE_NOT_FOUND', 'Table not found.'); const branch = await assertBranchAccess(auth, table.branchId.toString()); if (table.state !== 'available') throw new AppError(409, 'TABLE_IN_USE', 'An occupied or reserved table cannot be deleted.'); await table.deleteOne(); emitRealtimeEvent('tables', auth.tenantId, branch.id, 'table.deleted', { tableId: id }); return { id }; }
