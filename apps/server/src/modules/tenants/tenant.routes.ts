import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import * as controller from './tenant.controller.js';

const router = Router();
router.use(authenticate);
router.get('/mine', controller.listMine);
router.get('/current', requirePermission('tenant.read'), controller.getCurrent);
router.patch('/current', requirePermission('tenant.update'), controller.updateCurrent);
router.post('/:tenantId/switch', controller.switchTenant);
export default router;
