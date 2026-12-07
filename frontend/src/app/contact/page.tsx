import { FormPage } from '@/components/FormPage';
import { getPage, getSettings } from '@/lib/api';
import { GET_INVOLVED } from '@/lib/content';
import { pageMeta } from '@/lib/utils';

export const metadata = pageMeta({ title: 'Contact', description: 'Contact AHFID: Abuja head office, offices in Nairobi and Ottawa, email and phone.', path: '/contact/' });

export default async function ContactPage() {
  const [settings, page] = await Promise.all([getSettings(), getPage('general-enquiries')]);
  const def = { ...GET_INVOLVED[3], title: 'Contact us' };
  return <FormPage def={def} settings={settings} page={page} crumbParent={false} />;
}
