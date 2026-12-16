import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import { requireCurrentSubscription } from '../../middleware/subscription-access.js';
import * as controller from './controller.js';

const router = Router();
router.use(authenticate);
router.use(requireCurrentSubscription);
router.get('/stations', requirePermission('kitchen.read'), controller.stations);
router.post('/stations', requirePermission('kitchen.manage'), controller.createStation);
router.patch('/stations/:stationId', requirePermission('kitchen.manage'), controller.updateStation);
router.get('/tickets', requirePermission('kitchen.read'), controller.tickets);
router.patch('/tickets/:ticketId/status', requirePermission('kitchen.manage'), controller.updateTicket);
export default router;
