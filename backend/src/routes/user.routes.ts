import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import {
  authMiddleware,
  optionalAuthMiddleware,
} from '../middlewares/auth.middleware';

const userRoutes = Router();

userRoutes.get('/me', authMiddleware, UserController.getMe);
userRoutes.patch('/me', authMiddleware, UserController.updateProfile);
userRoutes.patch('/me/role', authMiddleware, UserController.updateRole);

userRoutes.get('/:id/profile', optionalAuthMiddleware, UserController.getProfile);
userRoutes.post('/:id/follow', authMiddleware, UserController.follow);
userRoutes.delete('/:id/follow', authMiddleware, UserController.unfollow);

export { userRoutes };
