import { Router } from 'express';
import { authRoutes, userRoutes } from './accountRoutes';
import {
  capabilityRoutes, jobRoutes, pageRoutes, partnerRoutes, personRoutes, programmeRoutes, projectRoutes,
  publicationRoutes, termRoutes, testimonialRoutes, toolRoutes,
} from './contentRoutes';
import { enquiryRoutes, newsletterRoutes } from './engagementRoutes';
import { dashboardRoutes, mediaRoutes, searchRoutes, settingsRoutes } from './siteRoutes';

/** Mounted at /api/v1. Contract: backend/API.md */
export const apiRoutes = Router();

apiRoutes.use('/auth', authRoutes);
apiRoutes.use('/users', userRoutes);
apiRoutes.use('/settings', settingsRoutes);
apiRoutes.use('/pages', pageRoutes);
apiRoutes.use('/terms', termRoutes);
apiRoutes.use('/capabilities', capabilityRoutes);
apiRoutes.use('/projects', projectRoutes);
apiRoutes.use('/publications', publicationRoutes);
apiRoutes.use('/people', personRoutes);
apiRoutes.use('/partners', partnerRoutes);
apiRoutes.use('/testimonials', testimonialRoutes);
apiRoutes.use('/programmes', programmeRoutes);
apiRoutes.use('/tools', toolRoutes);
apiRoutes.use('/jobs', jobRoutes);
apiRoutes.use('/enquiries', enquiryRoutes);
apiRoutes.use('/newsletter', newsletterRoutes);
apiRoutes.use('/media', mediaRoutes);
apiRoutes.use('/search', searchRoutes);
apiRoutes.use('/dashboard', dashboardRoutes);
