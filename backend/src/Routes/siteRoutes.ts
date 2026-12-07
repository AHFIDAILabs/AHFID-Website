import { Router } from 'express';
import * as media from '../Controllers/mediaController';
import * as site from '../Controllers/siteController';
import { optionalAuth, requireAuth, requireRole } from '../Middlewares/auth';
import { uploadSingle } from '../Middlewares/upload';

const staff = [requireAuth, requireRole('admin', 'editor')];

export const settingsRoutes = Router();
settingsRoutes.get('/', optionalAuth, site.readSettings);
settingsRoutes.put('/', ...staff, site.saveSettings);

export const searchRoutes = Router();
searchRoutes.get('/', site.search);

export const dashboardRoutes = Router();
dashboardRoutes.get('/', requireAuth, site.dashboard);

export const mediaRoutes = Router();
mediaRoutes.use(requireAuth);
mediaRoutes.get('/', media.list);
mediaRoutes.post('/', requireRole('admin', 'editor'), uploadSingle, media.upload);
mediaRoutes.put('/:id', requireRole('admin', 'editor'), media.updateAlt);
mediaRoutes.delete('/:id', requireRole('admin'), media.remove);
