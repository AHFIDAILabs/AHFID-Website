import type { z } from 'zod';
import { env } from '../Configs/env';
import { HttpError } from '../Configs/error';
import { Enquiry, Subscriber } from '../Models';
import { buildMeta, escapeRegex, parsePaging, queryString } from '../Utils/helpers';
import type { submitEnquirySchema, subscribeSchema, updateEnquirySchema } from '../Validators/engagementValidators';
import { sendMail } from './mailer';

// ---- Enquiries ----
export async function submitEnquiry(input: z.infer<typeof submitEnquirySchema>) {
  const { website, ...data } = input;
  if (website) return { received: true }; // bot filled the honeypot: pretend success, store nothing
  const doc = await Enquiry.create(data);
  void sendMail({
    to: env.smtp.notifyTo,
    replyTo: data.email,
    subject: `[AHFID website] ${data.type} enquiry from ${data.name}`,
    text: `${data.message}\n\n— ${data.name}${data.organisation ? `, ${data.organisation}` : ''}\n${data.email}${data.phone ? `\n${data.phone}` : ''}`,
  });
  return { received: true, id: doc.id as string };
}

export async function listEnquiries(query: Record<string, unknown>) {
  const { page, limit, skip } = parsePaging(query);
  const filter: Record<string, unknown> = {};
  const status = queryString(query.status);
  const type = queryString(query.type);
  const q = queryString(query.q)?.trim();
  if (status) filter.status = status;
  if (type) filter.type = type;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { organisation: rx }, { message: rx }];
  }
  const [data, total] = await Promise.all([
    Enquiry.find(filter).sort('-createdAt').skip(skip).limit(limit).lean(),
    Enquiry.countDocuments(filter),
  ]);
  return { data, meta: buildMeta(page, limit, total) };
}

export async function getEnquiry(id: string) {
  const doc = await Enquiry.findById(id).lean();
  if (!doc) throw new HttpError(404, 'Not found');
  return doc;
}

export async function updateEnquiry(id: string, input: z.infer<typeof updateEnquirySchema>) {
  const doc = await Enquiry.findByIdAndUpdate(id, input, { new: true });
  if (!doc) throw new HttpError(404, 'Not found');
  return doc;
}

export async function deleteEnquiry(id: string) {
  const doc = await Enquiry.findByIdAndDelete(id);
  if (!doc) throw new HttpError(404, 'Not found');
  return { id, deleted: true };
}

// ---- Newsletter ----
export async function subscribe(input: z.infer<typeof subscribeSchema>) {
  if (input.website) return { subscribed: true }; // honeypot
  await Subscriber.findOneAndUpdate(
    { email: input.email },
    { email: input.email, name: input.name, status: 'subscribed' },
    { upsert: true },
  );
  return { subscribed: true };
}

export async function listSubscribers(query: Record<string, unknown>) {
  const { page, limit, skip } = parsePaging(query, 50, 200);
  const [data, total] = await Promise.all([
    Subscriber.find().sort('-createdAt').skip(skip).limit(limit).lean(),
    Subscriber.countDocuments(),
  ]);
  return { data, meta: buildMeta(page, limit, total) };
}

export async function updateSubscriber(id: string, status: 'subscribed' | 'unsubscribed') {
  const doc = await Subscriber.findByIdAndUpdate(id, { status }, { new: true });
  if (!doc) throw new HttpError(404, 'Not found');
  return doc;
}

export async function deleteSubscriber(id: string) {
  const doc = await Subscriber.findByIdAndDelete(id);
  if (!doc) throw new HttpError(404, 'Not found');
  return { id, deleted: true };
}
