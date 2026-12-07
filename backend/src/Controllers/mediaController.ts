import * as media from '../Services/mediaService';
import { audit } from '../Services/audit';
import { asyncHandler } from '../Utils/helpers';

export const list = asyncHandler(async (req, res) => {
  res.json(await media.listMedia(req.query));
});

export const upload = asyncHandler(async (req, res) => {
  const doc = await media.saveUpload(req.file, req.user!.id);
  audit('media.upload', req, { resource: 'Media', id: String(doc.id) });
  res.status(201).json({ data: doc });
});

export const updateAlt = asyncHandler(async (req, res) => {
  res.json({ data: await media.updateAlt(String(req.params.id), req.body?.alt) });
});

export const remove = asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const result = await media.deleteMedia(id);
  audit('media.delete', req, { resource: 'Media', id });
  res.json({ data: result });
});
