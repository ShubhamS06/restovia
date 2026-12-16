import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import { requireCurrentSubscription } from '../../middleware/subscription-access.js';
import * as controller from './reservation.controller.js';

const router = Router();
router.use(authenticate);
router.use(requireCurrentSubscription);
router.get('/', requirePermission('table.read'), controller.list);
router.post('/', requirePermission('table.reserve'), controller.create);
router.post('/:reservationId/seat', requirePermission('table.seat'), controller.seat);
router.post('/:reservationId/cancel', requirePermission('table.reserve'), controller.cancel);
export default router;
