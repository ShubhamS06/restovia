import type { Request } from 'express';
import { asyncHandler } from '../../middleware/async-handler.js';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import * as service from './service.js';
import { stationInput, stationPatch, ticketStatusInput } from './validation.js';

const id = (request: Request, key: string) => pathParam(request.params[key], key);
export const stations = asyncHandler(async (request, response) => sendOk(response, await service.listStations(request.auth!, typeof request.query.branchId === 'string' ? request.query.branchId : undefined)));
export const createStation = asyncHandler(async (request, response) => sendOk(response, await service.createStation(request.auth!, stationInput.parse(request.body)), 'Kitchen station created.', 201));
export const updateStation = asyncHandler(async (request, response) => sendOk(response, await service.updateStation(request.auth!, id(request, 'stationId'), stationPatch.parse(request.body))));
export const tickets = asyncHandler(async (request, response) => {
  if (typeof request.query.branchId !== 'string') return sendOk(response, [], 'Choose a branch to view kitchen tickets.');
  return sendOk(response, await service.listTickets(request.auth!, request.query.branchId, typeof request.query.status === 'string' ? request.query.status : undefined, typeof request.query.stationId === 'string' ? request.query.stationId : undefined));
});
export const updateTicket = asyncHandler(async (request, response) => sendOk(response, await service.updateTicketStatus(request.auth!, id(request, 'ticketId'), ticketStatusInput.parse(request.body).status)));
