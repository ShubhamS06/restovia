import { createHash, randomBytes } from 'node:crypto';
import { AppError } from '../../common/errors.js';
import { env } from '../../config/env.js';
import type { AuthContext } from '../auth/auth.types.js';
import { BranchModel } from '../branches/branch.model.js';
import { CategoryModel, MenuModel, ProductModel } from '../catalog/models.js';
import { isMenuAvailableNow } from '../catalog/service.js';
import { DiningTableModel } from './models.js';
import { TenantModel } from '../tenants/tenant.model.js';
import { createOrder } from '../orders/service.js';
const digest = (token: string) => createHash('sha256').update(token).digest('hex');
export async function rotateTableQr(auth: AuthContext, tableId: string) {
  const table = await DiningTableModel.findOne({ _id: tableId, tenantId: auth.tenantId });
  if (!table) throw new AppError(404, 'TABLE_NOT_FOUND', 'Table not found.');
  const token = randomBytes(32).toString('base64url');
  table.qrTokenHash = digest(token); await table.save();
  return { token, url: `${env.FRONTEND_URL}/qr/${token}`, tableId: table.id, tableName: table.name };
}
async function resolveTable(token: string) {
  if (token.length < 32 || token.length > 128) throw new AppError(404, 'QR_LINK_INVALID', 'This table ordering link is invalid.');
  const table = await DiningTableModel.findOne({ qrTokenHash: digest(token), active: true }).select('+qrTokenHash');
  if (!table) throw new AppError(404, 'QR_LINK_INVALID', 'This table ordering link is invalid or has been rotated.');
  const [branch, tenant] = await Promise.all([BranchModel.findOne({ _id: table.branchId, tenantId: table.tenantId, status: { $ne: 'archived' } }), TenantModel.findOne({ _id: table.tenantId, status: 'active' })]);
  if (!branch || !tenant) throw new AppError(404, 'QR_LINK_UNAVAILABLE', 'This restaurant is not accepting orders right now.');
  return { table, branch, tenant };
}
export async function publicQrMenu(token: string) {
  const { table, branch, tenant } = await resolveTable(token);
  const menus = (await MenuModel.find({ tenantId: tenant._id, active: true, $or: [{ branchIds: { $size: 0 } }, { branchIds: branch._id }] }).select('productIds startsAt endsAt').lean()).filter((menu) => isMenuAvailableNow(menu, branch.timeZone));
  const allowedIds = menus.length ? [...new Set(menus.flatMap((menu) => menu.productIds.map(String)))] : undefined;
  const products = await ProductModel.find({ tenantId: tenant._id, available: true, ...(allowedIds ? { _id: { $in: allowedIds } } : {}) }).select('categoryId name description pricePaise gstRateBps foodType imageUrl isBestseller').sort({ name: 1 }).lean();
  const categoryIds = [...new Set(products.map((product) => String(product.categoryId)))];
  const categories = await CategoryModel.find({ tenantId: tenant._id, _id: { $in: categoryIds } }).select('name').lean();
  const categoryNames = new Map(categories.map((category) => [String(category._id), category.name]));
  return { restaurantName: tenant.name, branchName: branch.name, table: { name: table.name, section: table.section }, products: products.map((product) => ({ ...product, category: categoryNames.get(String(product.categoryId)) ?? 'Menu' })) };
}
export async function createPublicQrOrder(token: string, input: { clientRequestId: string; customerName: string; customerPhone: string; notes: string; items: Array<{ productId: string; quantity: number }> }) {
  const { table, branch, tenant } = await resolveTable(token);
  const context = { userId: tenant.ownerId.toString(), tenantId: tenant.id, branchIds: [branch.id], allBranches: true, membershipId: 'qr-ordering', roleId: 'qr-ordering', sessionId: 'qr-ordering', permissions: ['order.create'] } as AuthContext;
  return createOrder(context, { branchId: branch.id, tableId: table.id, orderType: 'dine-in', items: input.items, discountPaise: 0, notes: input.notes, customerName: input.customerName, customerPhone: input.customerPhone, customerGstin: '', clientRequestId: input.clientRequestId, source: 'qr', allowOccupiedTable: true });
}
