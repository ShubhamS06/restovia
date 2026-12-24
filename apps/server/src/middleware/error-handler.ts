import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../common/errors.js';

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  if (error instanceof AppError) return response.status(error.status).json({ success: false, error: { code: error.code, message: error.message } });
  if (error instanceof ZodError) return response.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Request validation failed.', details: error.issues.map(({ path, message }) => ({ path: path.join('.'), message })) } });
  if (typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number' && error.status >= 400 && error.status < 500) {
    const status = error.status;
    return response.status(status).json({ success: false, error: { code: status === 404 ? 'IMAGE_NOT_FOUND' : status === 413 ? 'IMAGE_TOO_LARGE' : 'INVALID_REQUEST', message: status === 404 ? 'Product image not found.' : status === 413 ? 'Compressed product images must be 4 MB or smaller.' : 'Request could not be processed.' } });
  }
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
    const duplicate = error as { message?: unknown; keyPattern?: Record<string, unknown> };
    const collection = typeof duplicate.message === 'string' ? duplicate.message.match(/collection:\s+[^\s.]+\.(\w+)/)?.[1] : undefined;
    const messages: Record<string, string> = {
      products: 'A product with this SKU already exists in the workspace. Enter a different SKU.',
      menus: 'A menu with this name already exists in the workspace. Enter a different name.',
      categories: 'A category with this name already exists in the workspace. Enter a different name.',
    };
    const message = messages[collection ?? ''] ?? (duplicate.keyPattern?.sku
      ? 'A resource with this SKU already exists in the workspace. Enter a different SKU.'
      : duplicate.keyPattern?.name
        ? 'A resource with this name already exists in the workspace. Enter a different name.'
        : 'A resource with those details already exists.');
    return response.status(409).json({ success: false, error: { code: 'DUPLICATE_RESOURCE', message } });
  }
  return response.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' } });
};
