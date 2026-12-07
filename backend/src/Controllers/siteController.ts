import { audit } from '../Services/audit';
import { getDashboard } from '../Services/dashboardService';
import { searchSite } from '../Services/searchService';
import { getSettings, updateSettings } from '../Services/settingsService';
import { asyncHandler, queryString } from '../Utils/helpers';
import { settingsSchema } from '../Validators/settingsValidators';

export const readSettings = asyncHandler(async (req, res) => {
  res.json({ data: await getSettings(Boolean(req.user)) });
});

export const saveSettings = asyncHandler(async (req, res) => {
  const doc = await updateSettings(settingsSchema.partial().parse(req.body));
  audit('settings.update', req, { resource: 'Settings' });
  res.json({ data: doc });
});

export const search = asyncHandler(async (req, res) => {
  const q = queryString(req.query.q) ?? '';
  res.json({ data: await searchSite(q), meta: { q } });
});

export const dashboard = asyncHandler(async (_req, res) => {
  res.json({ data: await getDashboard() });
});
