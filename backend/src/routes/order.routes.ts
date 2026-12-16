import { Router } from 'express';
import { OrderController } from '../controllers/order.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { requireArtistRole } from '../middlewares/role.middleware';

const orderRoutes = Router();

orderRoutes.post('/', authMiddleware, OrderController.create);
orderRoutes.get('/mine', authMiddleware, OrderController.listMine);
orderRoutes.get(
  '/sales',
  authMiddleware,
  requireArtistRole,
  OrderController.listSales,
);
orderRoutes.patch(
  '/artist-orders/:id/:action',
  authMiddleware,
  OrderController.applyAction,
);

export { orderRoutes };
