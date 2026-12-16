import { asyncHandler } from '../../middleware/async-handler.js';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import * as service from './service.js';
import { checkoutInput, orderInput, orderPatch } from './validation.js';

const id = (request: Request, key: string) => pathParam(request.params[key], key);
export const list = asyncHandler(async (request, response) => {
  const status = ['open', 'paid', 'cancelled'].includes(request.query.status as string) ? request.query.status as 'open' | 'paid' | 'cancelled' : undefined;
  return sendOk(response, await service.listOrders(request.auth!, typeof request.query.branchId === 'string' ? request.query.branchId : undefined, status));
});
export const create = asyncHandler(async (request, response) => sendOk(response, await service.createOrder(request.auth!, orderInput.parse(request.body)), 'Order opened.', 201));
export const get = asyncHandler(async (request, response) => sendOk(response, await service.getOrder(request.auth!, id(request, 'orderId'))));
export const update = asyncHandler(async (request, response) => sendOk(response, await service.updateOrder(request.auth!, id(request, 'orderId'), orderPatch.parse(request.body))));
export const cancel = asyncHandler(async (request, response) => sendOk(response, await service.cancelOrder(request.auth!, id(request, 'orderId'))));
export const checkout = asyncHandler(async (request, response) => {
  const result = await service.checkoutOrder(request.auth!, id(request, 'orderId'), checkoutInput.parse(request.body).payments);
  return sendOk(response, result.invoice, result.alreadyIssued ? 'Invoice already issued.' : 'Payment recorded and invoice issued.', result.alreadyIssued ? 200 : 201);
});
export const invoices = asyncHandler(async (request, response) => sendOk(response, await service.listInvoices(request.auth!, typeof request.query.branchId === 'string' ? request.query.branchId : undefined)));
export const invoice = asyncHandler(async (request, response) => sendOk(response, await service.getInvoice(request.auth!, id(request, 'invoiceId'))));
export const receipt = asyncHandler(async (request, response) => sendOk(response, await service.receiptForOrder(request.auth!, id(request, 'orderId'))));
import type { Request } from 'express';
