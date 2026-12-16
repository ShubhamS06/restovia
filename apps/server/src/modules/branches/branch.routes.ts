import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import { requireCurrentSubscription } from '../../middleware/subscription-access.js';
import * as controller from './branch.controller.js';

const router = Router();
router.use(authenticate);
router.use(requireCurrentSubscription);
router.get('/', requirePermission('branch.read'), controller.list);
router.post('/', requirePermission('branch.create'), controller.create);
router.get('/:branchId', requirePermission('branch.read'), controller.get);
router.patch('/:branchId', requirePermission('branch.update'), controller.update);
router.delete('/:branchId', requirePermission('branch.delete'), controller.archive);
export default router;
