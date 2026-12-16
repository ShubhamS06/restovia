import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import { requireCurrentSubscription } from '../../middleware/subscription-access.js';
import * as controller from './controller.js';

const router = Router();
router.use(authenticate);
router.use(requireCurrentSubscription);
router.get('/', requirePermission('table.read'), controller.list);
router.post('/', requirePermission('table.manage'), controller.create);
router.patch('/:tableId', requirePermission('table.manage'), controller.update);
router.delete('/:tableId', requirePermission('table.manage'), controller.remove);
router.post('/:tableId/qr-link', requirePermission('table.manage'), controller.createQrLink);
export default router;
