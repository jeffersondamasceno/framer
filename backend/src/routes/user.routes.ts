import { Router } from 'express';
import { PlanController } from '../controllers/plan.controller';
import { requireArtistRole } from '../middlewares/role.middleware';
import { UserController } from '../controllers/user.controller';
import {
  authMiddleware,
  optionalAuthMiddleware,
} from '../middlewares/auth.middleware';

const userRoutes = Router();

userRoutes.get('/me', authMiddleware, UserController.getMe);
userRoutes.patch('/me', authMiddleware, UserController.updateProfile);
userRoutes.patch('/me/role', authMiddleware, UserController.updateRole);

userRoutes.get('/me/plan', authMiddleware, PlanController.getMyPlan);
userRoutes.post('/me/plan/subscribe', authMiddleware, requireArtistRole, PlanController.subscribe);
userRoutes.post('/me/plan/cancel', authMiddleware, requireArtistRole, PlanController.cancel);
userRoutes.get('/me/stats', authMiddleware, requireArtistRole, UserController.getMyStats);

userRoutes.get('/:id/profile', optionalAuthMiddleware, UserController.getProfile);
userRoutes.post('/:id/follow', authMiddleware, UserController.follow);
userRoutes.delete('/:id/follow', authMiddleware, UserController.unfollow);

export { userRoutes };
