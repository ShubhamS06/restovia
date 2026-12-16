import type { RequestHandler } from 'express';
import { AppError } from '../common/errors.js';
import { SubscriptionModel } from '../modules/subscriptions/subscription.model.js';

export const requireCurrentSubscription: RequestHandler = async (request, _response, next) => {
  try {
    if (!request.auth) return next(new AppError(401, 'AUTHENTICATION_REQUIRED', 'Sign in to continue.'));
    const subscription = await SubscriptionModel.findOne({ tenantId: request.auth.tenantId }).select('status trialEndsAt currentPeriodEndsAt').lean();
    const now = new Date();
    const validPeriod = Boolean(subscription && subscription.currentPeriodEndsAt > now);
    const trialValid = Boolean(subscription?.status === 'trialing' && subscription.trialEndsAt && subscription.trialEndsAt > now && validPeriod);
    const paidValid = Boolean(subscription?.status === 'active' && validPeriod);
    const cancelPeriod = Boolean(subscription?.status === 'canceled' && validPeriod);
    if (!trialValid && !paidValid && !cancelPeriod) return next(new AppError(402, 'SUBSCRIPTION_REQUIRED', 'This workspace subscription is inactive or expired. Choose a plan to continue.'));
    next();
  } catch (error) { next(error); }
};
