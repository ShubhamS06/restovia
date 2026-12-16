import type { Request, Response } from 'express';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import * as service from './branch.service.js';
import { createBranchSchema, updateBranchSchema } from './branch.validation.js';

export const list = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.listBranches(request.auth!)));
export const get = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.getBranch(request.auth!, pathParam(request.params.branchId, 'branch id'))));
export const create = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.createBranch(request.auth!, createBranchSchema.parse(request.body)), 'Branch created.', 201));
export const update = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.updateBranch(request.auth!, pathParam(request.params.branchId, 'branch id'), updateBranchSchema.parse(request.body))));
export const archive = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.archiveBranch(request.auth!, pathParam(request.params.branchId, 'branch id')), 'Branch archived.'));
