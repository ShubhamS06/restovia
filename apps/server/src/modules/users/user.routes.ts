import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import * as controller from './user.controller.js';

const router = Router();
router.get('/invitations/:token', controller.previewInvitation);
router.post('/invitations/accept', controller.acceptInvitation);
router.use(authenticate);
router.get('/', requirePermission('user.read'), controller.list);
router.post('/invitations', requirePermission('user.invite'), controller.invite);
export default router;
