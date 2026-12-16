import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import * as controller from './subscription.controller.js';

const router = Router();
router.use(authenticate);
router.get('/plans', requirePermission('subscription.read'), controller.plans);
router.get('/current', requirePermission('subscription.read'), controller.current);
router.post('/change-plan', requirePermission('subscription.manage'), controller.changePlan);
router.post('/cancel', requirePermission('subscription.manage'), controller.cancel);
export default router;
