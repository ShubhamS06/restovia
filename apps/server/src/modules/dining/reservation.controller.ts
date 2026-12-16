import type { Request } from 'express';
import { asyncHandler } from '../../middleware/async-handler.js';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import * as service from './reservation.service.js';
import { reservationInput } from './validation.js';

export const list = asyncHandler(async (request, response) => {
  if (typeof request.query.branchId !== 'string') return sendOk(response, [], 'Choose a branch to view reservations.');
  return sendOk(response, await service.listReservations(request.auth!, request.query.branchId, request.query.history === 'true'));
});
export const create = asyncHandler(async (request, response) => sendOk(response, await service.createReservation(request.auth!, reservationInput.parse(request.body)), 'Table reserved.', 201));
export const seat = asyncHandler(async (request, response) => sendOk(response, await service.seatReservation(request.auth!, pathParam(request.params.reservationId, 'reservation id'))));
export const cancel = asyncHandler(async (request, response) => sendOk(response, await service.cancelReservation(request.auth!, pathParam(request.params.reservationId, 'reservation id'))));
