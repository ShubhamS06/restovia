import { Router } from 'express';
import { authenticate, requirePermission } from '../../middleware/authenticate.js';
import { requireCurrentSubscription } from '../../middleware/subscription-access.js';
import * as controller from './controller.js';

const orders = Router();
orders.use(authenticate);
orders.use(requireCurrentSubscription);
orders.get('/', requirePermission('order.read'), controller.list);
orders.post('/', requirePermission('order.create'), controller.create);
orders.get('/:orderId', requirePermission('order.read'), controller.get);
orders.patch('/:orderId', requirePermission('order.create'), controller.update);
orders.post('/:orderId/cancel', requirePermission('order.manage'), controller.cancel);
orders.post('/:orderId/checkout', requirePermission('order.manage'), controller.checkout);
orders.get('/:orderId/receipt', requirePermission('order.read'), controller.receipt);

const invoices = Router();
invoices.use(authenticate);
invoices.use(requireCurrentSubscription);
invoices.get('/', requirePermission('order.read'), controller.invoices);
invoices.get('/:invoiceId', requirePermission('order.read'), controller.invoice);

export { orders as orderRoutes, invoices as invoiceRoutes };
