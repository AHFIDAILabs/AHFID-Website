import type { z } from 'zod';
import { HttpError } from '../Configs/error';
import { Settings } from '../Models';
import type { settingsSchema } from '../Validators/settingsValidators';
import { scheduleSiteRebuild } from './rebuild';

export async function getSettings(isStaff: boolean) {
  const doc = await Settings.findOne({ key: 'site' }).lean<{ stats?: { verified?: boolean }[] }>();
  if (!doc) throw new HttpError(404, 'Settings not initialised');
  // Public visitors only ever see verified statistics.
  if (!isStaff && doc.stats) doc.stats = doc.stats.filter((s) => s.verified);
  return doc;
}

export async function updateSettings(input: Partial<z.infer<typeof settingsSchema>>) {
  const doc = await Settings.findOneAndUpdate({ key: 'site' }, input, { new: true, upsert: true });
  scheduleSiteRebuild('settings updated');
  return doc;
}
