import type { Request, Response } from 'express';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import { AppError } from '../../common/errors.js';
import * as service from './tenant.service.js';
import { tenantUpdateSchema } from '../auth/auth.validation.js';

export const listMine = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.listMine(request.auth!.userId)));
export const getCurrent = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.getCurrent(request.auth!.tenantId)));
export const updateCurrent = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.updateCurrent(request.auth!.tenantId, tenantUpdateSchema.parse(request.body))));
export const switchTenant = asyncHandler(async (request: Request, response: Response) => {
  const result = await service.switchWorkspace(request.auth!.userId, request.auth!.sessionId, pathParam(request.params.tenantId, 'tenant id'));
  return sendOk(response, { accessToken: result.accessToken, tenant: result.tenant }, 'Workspace switched.');
});
export const rejectUnknownTenantParam = (_request: Request, _response: Response, next: (error?: unknown) => void) => next(new AppError(404, 'NOT_FOUND', 'Route not found.'));
