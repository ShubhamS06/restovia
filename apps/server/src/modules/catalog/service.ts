import mongoose from 'mongoose';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { AppError } from '../../common/errors.js';
import { assertBranchAccess } from '../../common/branch-access.js';
import type { AuthContext } from '../auth/auth.types.js';
import { env } from '../../config/env.js';
import { CategoryModel, MenuModel, ProductModel } from './models.js';
import { ImageKitStorage } from './imagekit.js';

function validId(id: string, label: string) { if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'INVALID_ID', `${label} is invalid.`); }

export const listCategories = (auth: AuthContext) => CategoryModel.find({ tenantId: auth.tenantId }).sort({ sortOrder: 1, name: 1 }).lean();
export async function createCategory(auth: AuthContext, input: Record<string, unknown>) { return CategoryModel.create({ ...input, tenantId: auth.tenantId }); }
export async function updateCategory(auth: AuthContext, id: string, input: Record<string, unknown>) { validId(id, 'Category ID'); const doc = await CategoryModel.findOneAndUpdate({ _id: id, tenantId: auth.tenantId }, { $set: input }, { new: true, runValidators: true }); if (!doc) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.'); return doc; }
export async function deleteCategory(auth: AuthContext, id: string) { validId(id, 'Category ID'); if (await ProductModel.exists({ tenantId: auth.tenantId, categoryId: id })) throw new AppError(409, 'CATEGORY_IN_USE', 'Move or remove its products before deleting this category.'); const result = await CategoryModel.deleteOne({ _id: id, tenantId: auth.tenantId }); if (!result.deletedCount) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found.'); return { id }; }

export const listProducts = (auth: AuthContext, categoryId?: string) => ProductModel.find({ tenantId: auth.tenantId, ...(categoryId ? { categoryId } : {}) }).sort({ name: 1 }).lean();
export async function createProduct(auth: AuthContext, input: Record<string, unknown>) { if (!await CategoryModel.exists({ _id: input.categoryId, tenantId: auth.tenantId })) throw new AppError(400, 'INVALID_CATEGORY', 'Choose a category in this workspace.'); return ProductModel.create({ ...input, tenantId: auth.tenantId }); }
async function removeStoredImage(provider: string, key: string) {
  if (!key) return;
  if (provider === 'local') await unlink(imagePath(key)).catch(() => undefined);
  if (provider === 'imagekit' && env.IMAGEKIT_PRIVATE_KEY) await new ImageKitStorage(env.IMAGEKIT_PRIVATE_KEY).delete(key).catch(() => undefined);
}
export async function updateProduct(auth: AuthContext, id: string, input: Record<string, unknown>) {
  validId(id, 'Product ID');
  if (input.categoryId && !await CategoryModel.exists({ _id: input.categoryId, tenantId: auth.tenantId })) throw new AppError(400, 'INVALID_CATEGORY', 'Choose a category in this workspace.');
  const doc = await ProductModel.findOne({ _id: id, tenantId: auth.tenantId });
  if (!doc) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  const previous = typeof input.imageUrl === 'string' ? { provider: doc.imageStorageProvider, key: doc.imageStorageKey } : null;
  if (typeof input.imageUrl === 'string') { input.imageStorageProvider = 'url'; input.imageStorageKey = ''; }
  Object.assign(doc, input);
  await doc.save();
  if (previous) await removeStoredImage(previous.provider, previous.key);
  return doc;
}
export async function deleteProduct(auth: AuthContext, id: string) { validId(id, 'Product ID'); const doc = await ProductModel.findOneAndUpdate({ _id: id, tenantId: auth.tenantId }, { $set: { available: false } }, { new: true }); if (!doc) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.'); return { id, available: false }; }

const imageMime = new Map([['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp']]);
const imageRoot = resolve(process.cwd(), env.IMAGE_UPLOAD_DIR, 'products');
function imagePath(key: string) {
  const path = resolve(imageRoot, key);
  if (!path.startsWith(`${imageRoot}/`) && !path.startsWith(`${imageRoot}\\`)) throw new AppError(400, 'INVALID_IMAGE_KEY', 'Product image key is invalid.');
  return path;
}
function verifyImage(buffer: Buffer, mime: string) {
  if (mime === 'image/jpeg' && buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  if (mime === 'image/png' && buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return true;
  if (mime === 'image/webp' && buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return true;
  return false;
}
export async function uploadProductImage(auth: AuthContext, id: string, buffer: Buffer, mime: string) {
  validId(id, 'Product ID');
  if (!imageMime.has(mime) || !verifyImage(buffer, mime)) throw new AppError(415, 'INVALID_IMAGE', 'Upload a valid JPEG, PNG, or WebP image.');
  if (buffer.length > 4 * 1024 * 1024) throw new AppError(413, 'IMAGE_TOO_LARGE', 'Compressed product images must be 4 MB or smaller.');
  const product = await ProductModel.findOne({ _id: id, tenantId: auth.tenantId });
  if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  const previous = { provider: product.imageStorageProvider, key: product.imageStorageKey };
  if (env.IMAGE_STORAGE_PROVIDER === 'imagekit') {
    const extension = imageMime.get(mime)!;
    const uploaded = await new ImageKitStorage(env.IMAGEKIT_PRIVATE_KEY!).upload({ buffer, mime, fileName: `${randomUUID()}.${extension}`, folder: `/restovia/${auth.tenantId}` });
    product.imageUrl = uploaded.url;
    product.imageStorageProvider = 'imagekit';
    product.imageStorageKey = uploaded.fileId;
    try { await product.save(); }
    catch (error) { await new ImageKitStorage(env.IMAGEKIT_PRIVATE_KEY!).delete(uploaded.fileId).catch(() => undefined); throw error; }
    await removeStoredImage(previous.provider, previous.key);
    return product;
  }
  if (env.IMAGE_STORAGE_PROVIDER !== 'local') throw new AppError(501, 'UPLOAD_UNAVAILABLE', 'The configured image provider accepts image URLs only.');
  const key = `${auth.tenantId}/${randomUUID()}.${imageMime.get(mime)}`;
  const file = imagePath(key);
  await mkdir(resolve(file, '..'), { recursive: true });
  await writeFile(file, buffer, { flag: 'wx' });
  product.imageUrl = `/api/v1/catalog/images/${key}`;
  product.imageStorageProvider = 'local';
  product.imageStorageKey = key;
  await product.save();
  await removeStoredImage(previous.provider, previous.key);
  return product;
}
export async function removeProductImage(auth: AuthContext, id: string) {
  validId(id, 'Product ID');
  const product = await ProductModel.findOne({ _id: id, tenantId: auth.tenantId });
  if (!product) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
  const previous = { provider: product.imageStorageProvider, key: product.imageStorageKey };
  product.imageUrl = '';
  product.imageStorageKey = '';
  product.imageStorageProvider = 'url';
  await product.save();
  await removeStoredImage(previous.provider, previous.key);
  return product;
}

export function isMenuAvailableNow(menu: { startsAt: string; endsAt: string }, timeZone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const current = Number(parts.find((part) => part.type === 'hour')?.value ?? 0) * 60 + Number(parts.find((part) => part.type === 'minute')?.value ?? 0);
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const start = minutes(menu.startsAt); const end = minutes(menu.endsAt);
  return start <= end ? current >= start && current <= end : current >= start || current <= end;
}

export async function listMenus(auth: AuthContext, branchId?: string) {
  const branch = branchId ? await assertBranchAccess(auth, branchId) : null;
  const menus = await MenuModel.find({ tenantId: auth.tenantId }).sort({ name: 1 }).lean();
  return menus.filter((menu) => (!branchId || menu.branchIds.length === 0 || menu.branchIds.some((id) => id.toString() === branchId)) && (auth.allBranches || menu.branchIds.length === 0 || menu.branchIds.some((id) => auth.branchIds.includes(id.toString()))) && (!branch || (menu.active && isMenuAvailableNow(menu, branch.timeZone))));
}
async function validateMenuReferences(auth: AuthContext, branchIds: string[], productIds: string[]) {
  for (const branchId of branchIds) await assertBranchAccess(auth, branchId);
  if (new Set(productIds).size !== productIds.length) throw new AppError(400, 'DUPLICATE_MENU_PRODUCT', 'A product can only be added once to a menu.');
  if (productIds.length && await ProductModel.countDocuments({ tenantId: auth.tenantId, _id: { $in: productIds }, available: true }) !== productIds.length) throw new AppError(400, 'INVALID_MENU_PRODUCTS', 'Menus can only include available products in this workspace.');
}
export async function createMenu(auth: AuthContext, input: Record<string, unknown>) { const branchIds = input.branchIds as string[]; const productIds = input.productIds as string[]; await validateMenuReferences(auth, branchIds, productIds); return MenuModel.create({ ...input, tenantId: auth.tenantId }); }
export async function updateMenu(auth: AuthContext, id: string, input: Record<string, unknown>) { validId(id, 'Menu ID'); const current = await MenuModel.findOne({ _id: id, tenantId: auth.tenantId }); if (!current) throw new AppError(404, 'MENU_NOT_FOUND', 'Menu not found.'); const branchIds = (input.branchIds as string[] | undefined) ?? current.branchIds.map(String); const productIds = (input.productIds as string[] | undefined) ?? current.productIds.map(String); await validateMenuReferences(auth, branchIds, productIds); Object.assign(current, input); await current.save(); return current; }
export async function deleteMenu(auth: AuthContext, id: string) { validId(id, 'Menu ID'); const result = await MenuModel.deleteOne({ _id: id, tenantId: auth.tenantId }); if (!result.deletedCount) throw new AppError(404, 'MENU_NOT_FOUND', 'Menu not found.'); return { id }; }
