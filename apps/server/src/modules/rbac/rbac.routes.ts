import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import * as controller from './role.controller.js';

const router = Router();
router.use(authenticate);
router.get('/permissions', requirePermission('role.read'), controller.permissions);
router.get('/roles', requirePermission('role.read'), controller.list);
router.post('/roles', requirePermission('role.create'), controller.create);
router.patch('/roles/:roleId', requirePermission('role.update'), controller.update);
router.delete('/roles/:roleId', requirePermission('role.delete'), controller.remove);
export default router;
