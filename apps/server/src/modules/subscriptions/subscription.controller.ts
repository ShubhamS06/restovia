import type { Request, Response } from 'express';
import { sendOk } from '../../common/response.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import * as service from './subscription.service.js';
import { changePlanSchema } from './subscription.validation.js';

export const plans = asyncHandler(async (_request: Request, response: Response) => sendOk(response, await service.listPlans()));
export const current = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.currentSubscription(request.auth!.tenantId)));
export const changePlan = asyncHandler(async (request: Request, response: Response) => {
  const result = await service.changePlan(request.auth!, changePlanSchema.parse(request.body).planKey);
  return sendOk(response, result, result.checkoutRequired ? 'Plan change is awaiting payment.' : 'Subscription updated.', result.checkoutRequired ? 202 : 200);
});
export const cancel = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.cancelAtPeriodEnd(request.auth!.tenantId), 'Cancellation scheduled for the end of the current period.'));
