import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { AppError } from '../../common/errors.js';
import { env } from '../../config/env.js';
import type { AuthContext } from './auth.types.js';
import { ImageKitStorage } from '../catalog/imagekit.js';
import { UserModel } from './user.model.js';

const imageMime = new Map([['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp']]);
const imageRoot = resolve(process.cwd(), env.IMAGE_UPLOAD_DIR, 'products');
type StoredImage = { provider: string; key: string };

function avatarPath(key: string) {
  const path = resolve(imageRoot, key);
  if (!path.startsWith(`${imageRoot}/`) && !path.startsWith(`${imageRoot}\\`)) throw new AppError(400, 'INVALID_IMAGE_KEY', 'Profile image key is invalid.');
  return path;
}

function validImage(buffer: Buffer, mime: string) {
  if (mime === 'image/jpeg') return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mime === 'image/png') return buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === 'image/webp') return buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

async function removeStoredImage(image: StoredImage) {
  if (!image.key) return;
  if (image.provider === 'local') await unlink(avatarPath(image.key)).catch(() => undefined);
  if (image.provider === 'imagekit' && env.IMAGEKIT_PRIVATE_KEY) await new ImageKitStorage(env.IMAGEKIT_PRIVATE_KEY).delete(image.key).catch(() => undefined);
}

export async function updateProfile(auth: AuthContext, input: { name: string }) {
  const user = await UserModel.findOneAndUpdate({ _id: auth.userId, status: 'active' }, { $set: { name: input.name } }, { new: true, runValidators: true });
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Your account was not found.');
  return { id: user.id, name: user.name, email: user.email, emailVerifiedAt: user.emailVerifiedAt, profileImageUrl: user.profileImageUrl ?? '' };
}

export async function uploadProfileImage(auth: AuthContext, buffer: Buffer, mime: string) {
  if (!imageMime.has(mime) || !validImage(buffer, mime)) throw new AppError(415, 'INVALID_IMAGE', 'Upload a valid JPEG, PNG, or WebP image.');
  if (buffer.length > 4 * 1024 * 1024) throw new AppError(413, 'IMAGE_TOO_LARGE', 'Compressed profile images must be 4 MB or smaller.');
  const user = await UserModel.findOne({ _id: auth.userId, status: 'active' });
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Your account was not found.');
  const previous = { provider: user.profileImageStorageProvider, key: user.profileImageStorageKey };
  const extension = imageMime.get(mime)!;

  if (env.IMAGE_STORAGE_PROVIDER === 'imagekit') {
    const storage = new ImageKitStorage(env.IMAGEKIT_PRIVATE_KEY!);
    const uploaded = await storage.upload({ buffer, mime, fileName: `${randomUUID()}.${extension}`, folder: `/restovia/users/${user.id}` });
    user.profileImageUrl = uploaded.url;
    user.profileImageStorageProvider = 'imagekit';
    user.profileImageStorageKey = uploaded.fileId;
    try { await user.save(); }
    catch (error) { await storage.delete(uploaded.fileId).catch(() => undefined); throw error; }
    await removeStoredImage(previous);
    return { id: user.id, name: user.name, email: user.email, emailVerifiedAt: user.emailVerifiedAt, profileImageUrl: user.profileImageUrl };
  }
  if (env.IMAGE_STORAGE_PROVIDER !== 'local') throw new AppError(501, 'UPLOAD_UNAVAILABLE', 'The configured image provider accepts image URLs only.');

  const key = `users/${user.id}/${randomUUID()}.${extension}`;
  const path = avatarPath(key);
  await mkdir(resolve(path, '..'), { recursive: true });
  await writeFile(path, buffer, { flag: 'wx' });
  user.profileImageUrl = `/api/v1/catalog/images/${key}`;
  user.profileImageStorageProvider = 'local';
  user.profileImageStorageKey = key;
  try { await user.save(); }
  catch (error) { await unlink(path).catch(() => undefined); throw error; }
  await removeStoredImage(previous);
  return { id: user.id, name: user.name, email: user.email, emailVerifiedAt: user.emailVerifiedAt, profileImageUrl: user.profileImageUrl };
}

export async function removeProfileImage(auth: AuthContext) {
  const user = await UserModel.findOne({ _id: auth.userId, status: 'active' });
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Your account was not found.');
  const previous = { provider: user.profileImageStorageProvider, key: user.profileImageStorageKey };
  user.profileImageUrl = '';
  user.profileImageStorageProvider = 'url';
  user.profileImageStorageKey = '';
  await user.save();
  await removeStoredImage(previous);
  return { id: user.id, name: user.name, email: user.email, emailVerifiedAt: user.emailVerifiedAt, profileImageUrl: '' };
}
