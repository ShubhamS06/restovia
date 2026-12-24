import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { AppError } from '../../common/errors.js';
import { pathParam } from '../../common/path-param.js';
import { sendOk } from '../../common/response.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import * as service from './auth.service.js';
import { forgotPasswordSchema, loginSchema, profilePatchSchema, registerSchema, resetPasswordSchema, tokenSchema } from './auth.validation.js';
import * as profileService from './profile.service.js';

const cookieName = 'restovia_refresh';
const cookieOptions = () => ({ httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const, path: '/api/v1/auth' });
const metadata = (request: Request) => ({ userAgent: request.get('user-agent')?.slice(0, 400), ipAddress: request.ip?.slice(0, 80) });
// A session cookie ends with the browser session; the server-side refresh session
// still has a rolling expiry of at least one day (14 days by default).
const setRefreshCookie = (response: Response, token: string) => response.cookie(cookieName, token, cookieOptions());
const clearRefreshCookie = (response: Response) => response.clearCookie(cookieName, cookieOptions());

export const register = asyncHandler(async (request, response) => sendOk(response, await service.register(registerSchema.parse(request.body)), 'Check your email to verify your account.', 201));
export const verifyEmail = asyncHandler(async (request, response) => sendOk(response, await service.verifyEmail(tokenSchema.parse(request.body).token), 'Email verified. You can sign in now.'));
export const resendVerification = asyncHandler(async (request, response) => sendOk(response, await service.resendVerification(forgotPasswordSchema.parse(request.body).email), 'If the account requires verification, we sent a link.'));
export const login = asyncHandler(async (request, response) => {
  const result = await service.login(loginSchema.parse(request.body), metadata(request));
  setRefreshCookie(response, result.refreshToken);
  const { refreshToken: _refreshToken, refreshExpiresAt: _refreshExpiresAt, ...publicResult } = result;
  return sendOk(response, publicResult, 'Signed in successfully.');
});
export const refresh = asyncHandler(async (request, response) => {
  const token = request.cookies?.[cookieName] as string | undefined;
  if (!token) throw new AppError(401, 'SESSION_REFRESH_REQUIRED', 'Sign in again to continue.');
  const result = await service.rotateRefreshToken(token, metadata(request));
  setRefreshCookie(response, result.refreshToken);
  const { refreshToken: _refreshToken, refreshExpiresAt: _refreshExpiresAt, ...publicResult } = result;
  return sendOk(response, publicResult, 'Session refreshed.');
});
export const logout = asyncHandler(async (request, response) => {
  await service.revokeRefreshToken(request.cookies?.[cookieName] as string | undefined);
  if (request.auth) await service.revokeSession(request.auth.sessionId, request.auth.userId);
  clearRefreshCookie(response);
  return sendOk(response, null, 'Signed out.');
});
export const logoutAll = asyncHandler(async (request, response) => {
  await service.revokeAllSessions(request.auth!.userId);
  clearRefreshCookie(response);
  return sendOk(response, null, 'All sessions have been signed out.');
});
export const forgotPassword = asyncHandler(async (request, response) => sendOk(response, await service.requestPasswordReset(forgotPasswordSchema.parse(request.body).email), 'If the account exists, password reset instructions have been sent.'));
export const resetPassword = asyncHandler(async (request, response) => {
  const { token, password } = resetPasswordSchema.parse(request.body);
  await service.resetPassword(token, password);
  clearRefreshCookie(response);
  return sendOk(response, null, 'Password updated. Sign in with your new password.');
});
export const me = asyncHandler(async (request, response) => sendOk(response, await service.currentProfile(request.auth!.userId, request.auth!.tenantId)));
export const updateProfile = asyncHandler(async (request, response) => sendOk(response, await profileService.updateProfile(request.auth!, profilePatchSchema.parse(request.body)), 'Profile updated.'));
export const uploadProfileImage = asyncHandler(async (request, response) => sendOk(response, await profileService.uploadProfileImage(request.auth!, request.body as Buffer, request.header('content-type')?.split(';')[0]?.trim() ?? ''), 'Profile photo updated.'));
export const removeProfileImage = asyncHandler(async (request, response) => sendOk(response, await profileService.removeProfileImage(request.auth!), 'Profile photo removed.'));
export const sessions = asyncHandler(async (request, response) => sendOk(response, await service.listSessions(request.auth!.userId)));
export const revokeOneSession = asyncHandler(async (request, response) => {
  await service.revokeSession(pathParam(request.params.sessionId, 'session id'), request.auth!.userId);
  return sendOk(response, null, 'Session revoked.');
});
