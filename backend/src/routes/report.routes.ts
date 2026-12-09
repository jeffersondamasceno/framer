import { Router } from 'express';
import { ReportController } from '../controllers/report.controller';
import { authMiddleware } from '../middlewares/auth.middleware';

const reportRoutes = Router();

reportRoutes.post('/', authMiddleware, ReportController.create);

export { reportRoutes };
