import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import * as controller from './theme.controller.js';
const router = Router();
router.use(authenticate);
router.get('/theme', requirePermission('tenant.read'), controller.get);
router.put('/theme', requirePermission('tenant.update'), controller.save);
export default router;
