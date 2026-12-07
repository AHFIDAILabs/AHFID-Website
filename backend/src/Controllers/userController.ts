import { audit } from '../Services/audit';
import * as authService from '../Services/authService';
import { asyncHandler } from '../Utils/helpers';
import { createUserSchema, updateUserSchema } from '../Validators/authValidators';

export const list = asyncHandler(async (_req, res) => {
  res.json({ data: await authService.listUsers() });
});

export const create = asyncHandler(async (req, res) => {
  const user = await authService.createUser(createUserSchema.parse(req.body));
  audit('user.create', req, { resource: 'User', id: user.id, note: user.role });
  res.status(201).json({ data: user });
});

export const update = asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const { user, changed } = await authService.updateUser(req.user!.id, id, updateUserSchema.parse(req.body));
  audit('user.update', req, { resource: 'User', id, note: changed.join(',') });
  res.json({ data: user });
});

export const remove = asyncHandler(async (req, res) => {
  const id = String(req.params.id);
  const result = await authService.deleteUser(req.user!.id, id);
  audit('user.delete', req, { resource: 'User', id });
  res.json({ data: result });
});
