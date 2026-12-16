import { asyncHandler } from '../../middleware/async-handler.js';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import * as service from './service.js';
import { tableInput, tablePatch } from './validation.js';
import * as qrService from './qr.service.js';

export const list = asyncHandler(async (request, response) => sendOk(response, await service.listTables(request.auth!, typeof request.query.branchId === 'string' ? request.query.branchId : undefined)));
export const create = asyncHandler(async (request, response) => sendOk(response, await service.createTable(request.auth!, tableInput.parse(request.body)), 'Table created.', 201));
export const update = asyncHandler(async (request, response) => sendOk(response, await service.updateTable(request.auth!, pathParam(request.params.tableId!, 'table id'), tablePatch.parse(request.body))));
export const remove = asyncHandler(async (request, response) => sendOk(response, await service.deleteTable(request.auth!, pathParam(request.params.tableId!, 'table id'))));
export const createQrLink = asyncHandler(async (request, response) => sendOk(response, await qrService.rotateTableQr(request.auth!, pathParam(request.params.tableId!, 'table id')), 'Table QR link generated.'));
