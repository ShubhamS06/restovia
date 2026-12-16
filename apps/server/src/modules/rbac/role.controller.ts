import type { Request, Response } from 'express';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import * as service from './role.service.js';
import { createRoleSchema, updateRoleSchema } from './role.validation.js';

export const permissions = asyncHandler(async (_request: Request, response: Response) => sendOk(response, await service.listPermissions()));
export const list = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.listRoles(request.auth!)));
export const create = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.createRole(request.auth!, createRoleSchema.parse(request.body)), 'Role created.', 201));
export const update = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.updateRole(request.auth!, pathParam(request.params.roleId, 'role id'), updateRoleSchema.parse(request.body))));
export const remove = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.deleteRole(request.auth!, pathParam(request.params.roleId, 'role id')), 'Role deleted.'));
