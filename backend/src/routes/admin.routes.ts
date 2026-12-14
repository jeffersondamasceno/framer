import { Router } from 'express';
import { AdminController } from '../controllers/admin.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { requireAdminRole } from '../middlewares/role.middleware';

const adminRoutes = Router();

adminRoutes.use(authMiddleware, requireAdminRole);

adminRoutes.get('/moderators', AdminController.listModerators);
adminRoutes.post('/moderators', AdminController.createModerator);
adminRoutes.patch('/moderators/:id', AdminController.updateModerator);

export { adminRoutes };
