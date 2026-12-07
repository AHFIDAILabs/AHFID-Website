import * as engagement from '../Services/engagementService';
import { audit } from '../Services/audit';
import { asyncHandler } from '../Utils/helpers';
import {
  submitEnquirySchema, subscribeSchema, updateEnquirySchema, updateSubscriberSchema,
} from '../Validators/engagementValidators';

// ---- Enquiries ----
export const submitEnquiry = asyncHandler(async (req, res) => {
  const result = await engagement.submitEnquiry(submitEnquirySchema.parse(req.body));
  res.status(201).json({ data: result });
});

export const listEnquiries = asyncHandler(async (req, res) => {
  res.json(await engagement.listEnquiries(req.query));
});

export const getEnquiry = asyncHandler(async (req, res) => {
  res.json({ data: await engagement.getEnquiry(String(req.params.id)) });
});

export const updateEnquiry = asyncHandler(async (req, res) => {
  res.json({ data: await engagement.updateEnquiry(String(req.params.id), updateEnquirySchema.parse(req.body)) });
});

export const deleteEnquiry = asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const result = await engagement.deleteEnquiry(id);
  audit('enquiry.delete', req, { resource: 'Enquiry', id });
  res.json({ data: result });
});

// ---- Newsletter ----
export const subscribe = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await engagement.subscribe(subscribeSchema.parse(req.body)) });
});

export const listSubscribers = asyncHandler(async (req, res) => {
  res.json(await engagement.listSubscribers(req.query));
});

export const updateSubscriber = asyncHandler(async (req, res) => {
  const { status } = updateSubscriberSchema.parse(req.body);
  res.json({ data: await engagement.updateSubscriber(String(req.params.id), status) });
});

export const deleteSubscriber = asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const result = await engagement.deleteSubscriber(id);
  audit('subscriber.delete', req, { resource: 'Subscriber', id });
  res.json({ data: result });
});
