import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as controller from './auth.controller.js';
import { authenticate } from '../../middleware/authenticate.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many authentication attempts. Try again later.' } } });

router.post('/register', authLimiter, controller.register);
router.post('/verify-email', authLimiter, controller.verifyEmail);
router.post('/resend-verification', authLimiter, controller.resendVerification);
router.post('/login', authLimiter, controller.login);
router.post('/refresh', authLimiter, controller.refresh);
router.post('/forgot-password', authLimiter, controller.forgotPassword);
router.post('/reset-password', authLimiter, controller.resetPassword);
router.post('/logout', controller.logout);
router.post('/logout-all', authenticate, controller.logoutAll);
router.get('/me', authenticate, controller.me);
router.get('/sessions', authenticate, controller.sessions);
router.delete('/sessions/:sessionId', authenticate, controller.revokeOneSession);

export default router;
