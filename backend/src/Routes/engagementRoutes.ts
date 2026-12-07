import { Router } from 'express';
import * as engagement from '../Controllers/engagementController';
import { requireAuth, requireRole } from '../Middlewares/auth';
import { enquiryLimiter, newsletterLimiter } from '../Middlewares/rateLimiters';

const staff = [requireAuth, requireRole('admin', 'editor')];
const adminOnly = [requireAuth, requireRole('admin')];

export const enquiryRoutes = Router();
enquiryRoutes.post('/', enquiryLimiter, engagement.submitEnquiry); // public form
enquiryRoutes.get('/', requireAuth, engagement.listEnquiries);
enquiryRoutes.get('/:id', requireAuth, engagement.getEnquiry);
enquiryRoutes.put('/:id', ...staff, engagement.updateEnquiry);
enquiryRoutes.delete('/:id', ...adminOnly, engagement.deleteEnquiry);

export const newsletterRoutes = Router();
newsletterRoutes.post('/subscribe', newsletterLimiter, engagement.subscribe); // public form
newsletterRoutes.get('/', requireAuth, engagement.listSubscribers);
newsletterRoutes.put('/:id', ...staff, engagement.updateSubscriber);
newsletterRoutes.delete('/:id', ...adminOnly, engagement.deleteSubscriber);
