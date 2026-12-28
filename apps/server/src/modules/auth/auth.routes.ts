import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as controller from './auth.controller.js';
import { authenticate } from '../../middleware/authenticate.js';

const router = Router();
const rateLimitMessage = { success: false, error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' } };
// Failed sign-ins count toward the limit; normal successful sign-ins do not.
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, standardHeaders: 'draft-8', legacyHeaders: false, message: rateLimitMessage });
// Keep refresh traffic separate so normal session renewal cannot consume login attempts.
const refreshLimiter = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false, message: rateLimitMessage });
const accountActionLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: rateLimitMessage });

router.post('/register', accountActionLimiter, controller.register);
router.post('/verify-email', accountActionLimiter, controller.verifyEmail);
router.post('/resend-verification', accountActionLimiter, controller.resendVerification);
router.post('/login', loginLimiter, controller.login);
router.post('/refresh', refreshLimiter, controller.refresh);
router.post('/forgot-password', accountActionLimiter, controller.forgotPassword);
router.post('/reset-password', accountActionLimiter, controller.resetPassword);
router.post('/logout', controller.logout);
router.post('/logout-all', authenticate, controller.logoutAll);
router.patch('/me', authenticate, controller.updateProfile);
router.post('/me/avatar', authenticate, express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '4mb' }), controller.uploadProfileImage);
router.delete('/me/avatar', authenticate, controller.removeProfileImage);
router.get('/me', authenticate, controller.me);
router.get('/sessions', authenticate, controller.sessions);
router.delete('/sessions/:sessionId', authenticate, controller.revokeOneSession);

export default router;
