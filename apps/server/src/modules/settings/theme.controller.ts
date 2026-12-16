import { asyncHandler } from '../../middleware/async-handler.js';
import { sendOk } from '../../common/response.js';
import * as service from './theme.service.js';
export const get = asyncHandler(async (request, response) => sendOk(response, await service.getTheme(request.auth!.tenantId)));
export const save = asyncHandler(async (request, response) => sendOk(response, await service.saveTheme(request.auth!, request.body), 'Theme saved.'));
