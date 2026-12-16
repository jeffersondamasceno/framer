import { Router } from 'express';
import { ArtworkController } from '../controllers/artwork.controller';
import {
  authMiddleware,
  optionalAuthMiddleware,
} from '../middlewares/auth.middleware';
import { requireArtistRole } from '../middlewares/role.middleware';
import { artworkUpload } from '../middlewares/upload.middleware';

const artworkRoutes = Router();
const artworkController = new ArtworkController();

artworkRoutes.get('/', optionalAuthMiddleware, artworkController.list);
artworkRoutes.get('/:id', optionalAuthMiddleware, artworkController.getById);

artworkRoutes.post('/:id/view', optionalAuthMiddleware, artworkController.registerView);

artworkRoutes.put('/:id/rating', authMiddleware, artworkController.rate);
artworkRoutes.delete('/:id/rating', authMiddleware, artworkController.removeRating);

artworkRoutes.get(
  '/artist/me',
  authMiddleware,
  requireArtistRole,
  artworkController.listMyArtworks
);

artworkRoutes.post(
  '/',
  authMiddleware,
  requireArtistRole,
  artworkUpload,
  artworkController.create
);

artworkRoutes.patch(
  '/:id',
  authMiddleware,
  requireArtistRole,
  artworkUpload,
  artworkController.update
);

artworkRoutes.post(
  '/:id/steps',
  authMiddleware,
  requireArtistRole,
  artworkUpload,
  artworkController.addProcessStep
);

artworkRoutes.delete(
  '/:id',
  authMiddleware,
  requireArtistRole,
  artworkController.delete
);

export { artworkRoutes };