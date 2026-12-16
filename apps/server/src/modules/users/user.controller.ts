import type { Request, Response } from 'express';
import { env } from '../../config/env.js';
import { sendOk } from '../../common/response.js';
import { pathParam } from '../../common/path-param.js';
import { asyncHandler } from '../../middleware/async-handler.js';
import { acceptInvitationSchema, inviteUserSchema } from './user.validation.js';
import * as service from './user.service.js';

const refreshCookieOptions = (expiresAt: Date) => ({ httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict' as const, path: '/api/v1/auth', expires: expiresAt });
const requestMetadata = (request: Request) => ({ userAgent: request.get('user-agent')?.slice(0, 400), ipAddress: request.ip?.slice(0, 80) });

export const list = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.listMembers(request.auth!)));
export const invite = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.createInvitation(request.auth!, inviteUserSchema.parse(request.body)), 'Invitation created.', 201));
export const previewInvitation = asyncHandler(async (request: Request, response: Response) => sendOk(response, await service.previewInvitation(pathParam(request.params.token, 'invitation token'))));
export const acceptInvitation = asyncHandler(async (request: Request, response: Response) => {
  const input = acceptInvitationSchema.parse(request.body);
  const result = await service.acceptInvitation(input.token, input.name, input.password, requestMetadata(request));
  response.cookie('restovia_refresh', result.refreshToken, refreshCookieOptions(result.refreshExpiresAt));
  const { refreshToken: _refreshToken, refreshExpiresAt: _refreshExpiresAt, ...publicResult } = result;
  return sendOk(response, publicResult, 'Invitation accepted.', 201);
});
