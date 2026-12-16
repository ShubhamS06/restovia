import type { Request, Response } from 'express';
import { asyncHandler } from '../../middleware/async-handler.js';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import { AppError } from '../../common/errors.js';
import * as service from './service.js';
import { categoryInput, categoryPatch, menuInput, menuPatch, productInput, productPatch } from './validation.js';

const input = (value: object) => value as Record<string, unknown>;
const id = (request: Request, key: string) => pathParam(request.params[key]!, key);
export const categories = asyncHandler(async (request, response) => sendOk(response, await service.listCategories(request.auth!)));
export const createCategory = asyncHandler(async (request, response) => sendOk(response, await service.createCategory(request.auth!, input(categoryInput.parse(request.body))), 'Category created.', 201));
export const updateCategory = asyncHandler(async (request, response) => sendOk(response, await service.updateCategory(request.auth!, id(request, 'categoryId'), input(categoryPatch.parse(request.body)))));
export const deleteCategory = asyncHandler(async (request, response) => sendOk(response, await service.deleteCategory(request.auth!, id(request, 'categoryId'))));
export const products = asyncHandler(async (request, response) => sendOk(response, await service.listProducts(request.auth!, typeof request.query.categoryId === 'string' ? request.query.categoryId : undefined)));
export const createProduct = asyncHandler(async (request, response) => sendOk(response, await service.createProduct(request.auth!, input(productInput.parse(request.body))), 'Product created.', 201));
export const updateProduct = asyncHandler(async (request, response) => sendOk(response, await service.updateProduct(request.auth!, id(request, 'productId'), input(productPatch.parse(request.body)))));
export const uploadProductImage = asyncHandler(async (request, response) => {
  if (!Buffer.isBuffer(request.body)) throw new AppError(400, 'INVALID_IMAGE', 'Send an image file using an image/jpeg, image/png, or image/webp content type.');
  sendOk(response, await service.uploadProductImage(request.auth!, id(request, 'productId'), request.body, request.header('content-type')?.split(';')[0]?.trim() ?? ''), 'Product image uploaded.');
});
export const removeProductImage = asyncHandler(async (request, response) => sendOk(response, await service.removeProductImage(request.auth!, id(request, 'productId')), 'Product image removed.'));
export const deleteProduct = asyncHandler(async (request, response) => sendOk(response, await service.deleteProduct(request.auth!, id(request, 'productId'))));
export const menus = asyncHandler(async (request, response) => sendOk(response, await service.listMenus(request.auth!, typeof request.query.branchId === 'string' ? request.query.branchId : undefined)));
export const createMenu = asyncHandler(async (request, response) => sendOk(response, await service.createMenu(request.auth!, input(menuInput.parse(request.body))), 'Menu created.', 201));
export const updateMenu = asyncHandler(async (request, response) => sendOk(response, await service.updateMenu(request.auth!, id(request, 'menuId'), input(menuPatch.parse(request.body)))));
export const deleteMenu = asyncHandler(async (request, response) => sendOk(response, await service.deleteMenu(request.auth!, id(request, 'menuId'))));
