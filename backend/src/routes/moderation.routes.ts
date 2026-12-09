import { Router } from 'express';
import { ModerationController } from '../controllers/moderation.controller';
import { ReportController } from '../controllers/report.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { requireModeratorRole } from '../middlewares/role.middleware';

const moderationRoutes = Router();
const moderationController = new ModerationController();

moderationRoutes.use(authMiddleware, requireModeratorRole);

moderationRoutes.get('/submissions', moderationController.listSubmissions);
moderationRoutes.patch(
  '/submissions/:id/review',
  moderationController.reviewSubmission
);
moderationRoutes.patch(
  '/submissions/:id/notifications/read',
  moderationController.markSubmissionNotificationsRead
);

moderationRoutes.get(
  '/notifications',
  moderationController.listNotifications
);
moderationRoutes.patch(
  '/notifications/read-all',
  moderationController.markAllNotificationsRead
);
moderationRoutes.patch(
  '/notifications/:id/read',
  moderationController.markNotificationRead
);

moderationRoutes.get('/reports', ReportController.list);
moderationRoutes.patch('/reports/:id/resolve', ReportController.resolve);

export { moderationRoutes };
