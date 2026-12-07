import type { Model } from 'mongoose';
import {
  Capability, Enquiry, Job, Partner, Person, Programme, Project, Publication, Subscriber, Testimonial, Tool,
} from '../Models';

const CONTENT: Record<string, Model<any>> = {
  projects: Project,
  publications: Publication,
  people: Person,
  capabilities: Capability,
  partners: Partner,
  testimonials: Testimonial,
  programmes: Programme,
  tools: Tool,
  jobs: Job,
};

interface Counts {
  total: number;
  published: number;
  draft: number;
  placeholder: number;
}

/** One aggregation per collection (instead of four count queries each) keeps the dashboard fast on a remote database. */
async function countsFor(model: Model<any>): Promise<Counts> {
  const [row] = await model.aggregate<Counts>([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        published: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } },
        draft: { $sum: { $cond: [{ $in: ['$status', ['draft', 'review']] }, 1, 0] } },
        placeholder: { $sum: { $cond: [{ $eq: ['$isPlaceholder', true] }, 1, 0] } },
      },
    },
    { $project: { _id: 0 } },
  ]);
  return row ?? { total: 0, published: 0, draft: 0, placeholder: 0 };
}

export async function getDashboard() {
  const entries = await Promise.all(Object.entries(CONTENT).map(async ([key, model]) => [key, await countsFor(model)] as const));
  const [newEnquiries, totalEnquiries, subscribers, recentEnquiries] = await Promise.all([
    Enquiry.countDocuments({ status: 'new' }),
    Enquiry.countDocuments(),
    Subscriber.countDocuments({ status: 'subscribed' }),
    Enquiry.find().sort('-createdAt').limit(5).lean(),
  ]);
  return {
    counts: Object.fromEntries(entries),
    enquiries: { new: newEnquiries, total: totalEnquiries },
    subscribers,
    recentEnquiries,
  };
}
