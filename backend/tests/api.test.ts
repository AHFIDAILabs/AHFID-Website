import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { after as afterAll, before as beforeAll, describe, it } from 'node:test';
import { expect } from './expect';
import { createApp } from '../src/app';
import { Enquiry, Project, Settings, User } from '../src/Models';

const PASSWORD = 'correct-horse-battery';
let mongod: MongoMemoryServer;
const app = createApp();
const api = () => request(app);

async function makeUser(email: string, role: 'admin' | 'editor') {
  return User.create({ name: email, email, role, passwordHash: await bcrypt.hash(PASSWORD, 4) });
}
async function login(email: string): Promise<string> {
  const res = await api().post('/api/v1/auth/login').send({ email, password: PASSWORD });
  expect(res.status).toBe(200);
  return res.body.data.token as string;
}
const bearer = (t: string) => ({ Authorization: `Bearer ${t}` });

describe('AHFID API', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri('ahfid-test'));
    await Promise.all([Project.init(), User.init(), Enquiry.init()]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  describe('authentication', () => {
    it('rejects a wrong password and an unknown email with the same response', async () => {
      await makeUser('known@test.dev', 'admin');
      const wrong = await api().post('/api/v1/auth/login').send({ email: 'known@test.dev', password: 'nope-nope-nope' });
      const unknown = await api().post('/api/v1/auth/login').send({ email: 'ghost@test.dev', password: 'nope-nope-nope' });
      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect(wrong.body.error.message).toBe(unknown.body.error.message);
    });

    it('requires a session for admin-only reads', async () => {
      expect((await api().get('/api/v1/enquiries')).status).toBe(401);
      expect((await api().get('/api/v1/users')).status).toBe(401);
      expect((await api().get('/api/v1/dashboard')).status).toBe(401);
      expect((await api().get('/api/v1/media')).status).toBe(401);
    });

    it('stops honouring a token as soon as the account is deactivated', async () => {
      const u = await makeUser('soon-gone@test.dev', 'editor');
      const token = await login('soon-gone@test.dev');
      expect((await api().get('/api/v1/auth/me').set(bearer(token))).status).toBe(200);
      await User.findByIdAndUpdate(u.id, { active: false });
      expect((await api().get('/api/v1/auth/me').set(bearer(token))).status).toBe(401);
    });

    it('applies a role change immediately, not at token expiry', async () => {
      const u = await makeUser('demoted@test.dev', 'admin');
      const token = await login('demoted@test.dev');
      expect((await api().get('/api/v1/users').set(bearer(token))).status).toBe(200);
      await User.findByIdAndUpdate(u.id, { role: 'editor' });
      expect((await api().get('/api/v1/users').set(bearer(token))).status).toBe(403);
    });

    it('refuses a forged or malformed token', async () => {
      expect((await api().get('/api/v1/auth/me').set(bearer('not.a.jwt'))).status).toBe(401);
    });
  });

  describe('content workflow and authorisation', () => {
    let admin: string;
    let editor: string;
    beforeAll(async () => {
      await makeUser('admin@test.dev', 'admin');
      await makeUser('editor@test.dev', 'editor');
      admin = await login('admin@test.dev');
      editor = await login('editor@test.dev');
    });

    it('rejects unauthenticated writes', async () => {
      expect((await api().post('/api/v1/projects').send({ title: 'x' })).status).toBe(401);
    });

    it('lets an editor draft but never publish by any route', async () => {
      const created = await api().post('/api/v1/projects').set(bearer(editor)).send({ title: 'Editor draft' });
      expect(created.status).toBe(201);
      const id = created.body.data._id;

      // create with status published
      expect((await api().post('/api/v1/projects').set(bearer(editor)).send({ title: 'Sneaky', status: 'published' })).status).toBe(403);
      // update with status published
      expect((await api().put(`/api/v1/projects/${id}`).set(bearer(editor)).send({ status: 'published' })).status).toBe(403);
      // dedicated status route
      expect((await api().patch(`/api/v1/projects/${id}/status`).set(bearer(editor)).send({ status: 'published' })).status).toBe(403);
      // review is allowed
      const review = await api().patch(`/api/v1/projects/${id}/status`).set(bearer(editor)).send({ status: 'review' });
      expect(review.status).toBe(200);
      // and nothing was published
      expect(await Project.countDocuments({ title: 'Sneaky' })).toBe(0);
      expect((await Project.findById(id))?.status).toBe('review');
    });

    it('keeps drafts invisible to the public until an admin publishes', async () => {
      const created = await api().post('/api/v1/projects').set(bearer(admin)).send({ title: 'Visibility check', summary: 's' });
      const { _id, slug } = created.body.data;
      expect((await api().get(`/api/v1/projects/${slug}`)).status).toBe(404);
      const listed = await api().get('/api/v1/projects').query({ limit: 100 });
      expect(listed.body.data.some((p: { slug: string }) => p.slug === slug)).toBe(false);

      const published = await api().patch(`/api/v1/projects/${_id}/status`).set(bearer(admin)).send({ status: 'published' });
      expect(published.status).toBe(200);
      expect(published.body.data.publishedAt).toBeTruthy();
      expect((await api().get(`/api/v1/projects/${slug}`)).status).toBe(200);
    });

    it('lets an admin add photographs to an already published project, and the public sees them', async () => {
      const created = await api().post('/api/v1/projects').set(bearer(admin)).send({ title: 'Photo update check', status: 'published' });
      const { _id, slug, publishedAt } = created.body.data;
      const photo = (n: number) => ({ url: `https://res.cloudinary.com/demo/image/upload/p${n}.jpg`, publicId: `p${n}`, alt: `Photo ${n}`, width: 1600, height: 1067 });

      const updated = await api().put(`/api/v1/projects/${_id}`).set(bearer(admin)).send({ heroImage: photo(0), gallery: [photo(1), photo(2)] });
      expect(updated.status).toBe(200);
      const seen = (await api().get(`/api/v1/projects/${slug}`)).body.data;
      expect(seen.heroImage.url).toBe(photo(0).url);
      expect(seen.gallery.length).toBe(2);
      expect(seen.gallery[1].alt).toBe('Photo 2');
      // editing a published project does not unpublish it or move its publish date
      expect(seen.status).toBe('published');
      expect(new Date(seen.publishedAt).getTime()).toBe(new Date(publishedAt).getTime());

      // an editor may also update photographs, but still cannot change the status
      const viaEditor = await api().put(`/api/v1/projects/${_id}`).set(bearer(editor)).send({ gallery: [photo(3)] });
      expect(viaEditor.status).toBe(200);
      expect((await api().get(`/api/v1/projects/${slug}`)).body.data.gallery.length).toBe(1);

      // removing every photograph works, and bad input is refused
      expect((await api().put(`/api/v1/projects/${_id}`).set(bearer(admin)).send({ heroImage: null, gallery: [] })).status).toBe(200);
      expect((await api().get(`/api/v1/projects/${slug}`)).body.data.heroImage ?? null).toBe(null);
      expect((await api().put(`/api/v1/projects/${_id}`).set(bearer(admin)).send({ gallery: Array.from({ length: 13 }, (_, i) => photo(i)) })).status).toBe(400);
      expect((await api().put(`/api/v1/projects/${_id}`).set(bearer(admin)).send({ gallery: [{ alt: 'no url' }] })).status).toBe(400);
    });

    it('only lets admins delete', async () => {
      const created = await api().post('/api/v1/projects').set(bearer(editor)).send({ title: 'To delete' });
      const id = created.body.data._id;
      expect((await api().delete(`/api/v1/projects/${id}`).set(bearer(editor))).status).toBe(403);
      expect((await api().delete(`/api/v1/projects/${id}`).set(bearer(admin))).status).toBe(200);
      expect(await Project.findById(id)).toBeNull();
    });

    it('returns a structured 400 for invalid input', async () => {
      const res = await api().post('/api/v1/projects').set(bearer(admin)).send({ summary: 'no title' });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('Validation failed');
      expect(res.body.error.details[0].path).toBe('title');
    });

    it('generates unique slugs for identical titles', async () => {
      const a = await api().post('/api/v1/projects').set(bearer(admin)).send({ title: 'Same title' });
      const b = await api().post('/api/v1/projects').set(bearer(admin)).send({ title: 'Same title' });
      expect(a.body.data.slug).toBe('same-title');
      expect(b.body.data.slug).toBe('same-title-2');
    });

    it('ignores query-operator injection in filters', async () => {
      const res = await api().get('/api/v1/projects').query('featured[$ne]=zzz&status[$ne]=published&all=1');
      expect(res.status).toBe(200);
      expect(res.body.data.every((p: { status: string }) => p.status === 'published')).toBe(true);
    });

    it('keeps apostrophes out of slugs', async () => {
      const res = await api().post('/api/v1/projects').set(bearer(admin)).send({ title: "Tiko's SRH programme" });
      expect(res.body.data.slug).toBe('tikos-srh-programme');
    });

    it('clears an optional field when null is sent, and protects required ones', async () => {
      const created = await api().post('/api/v1/projects').set(bearer(admin)).send({ title: 'Clear me', startYear: 2020, summary: 'keep' });
      const id = created.body.data._id;
      expect(created.body.data.startYear).toBe(2020);

      const cleared = await api().put(`/api/v1/projects/${id}`).set(bearer(admin)).send({ startYear: null });
      expect(cleared.status).toBe(200);
      expect(cleared.body.data.startYear).toBeUndefined();
      expect(cleared.body.data.summary).toBe('keep'); // untouched fields survive

      // Required or protected fields cannot be cleared.
      expect((await api().put(`/api/v1/projects/${id}`).set(bearer(admin)).send({ title: null })).status).toBe(400);
      expect((await api().put(`/api/v1/projects/${id}`).set(bearer(admin)).send({ status: null })).status).toBe(400);
      expect((await api().put(`/api/v1/projects/${id}`).set(bearer(admin)).send({ slug: null })).status).toBe(400);
    });

    it('does not let a client set fields outside the schema', async () => {
      const res = await api().post('/api/v1/projects').set(bearer(admin)).send({ title: 'Mass assign', createdAt: '2000-01-01', __v: 99, evil: true });
      expect(res.status).toBe(201);
      expect(res.body.data.evil).toBeUndefined();
      expect(new Date(res.body.data.createdAt).getFullYear()).toBeGreaterThan(2000);
    });
  });

  describe('public forms', () => {
    it('stores a valid enquiry', async () => {
      const res = await api().post('/api/v1/enquiries').send({
        type: 'general', name: 'Ada', email: 'ada@example.org', message: 'We would like to talk about an evaluation.',
      });
      expect(res.status).toBe(201);
      expect(await Enquiry.countDocuments({ email: 'ada@example.org' })).toBe(1);
    });

    it('accepts but silently drops honeypot submissions', async () => {
      const res = await api().post('/api/v1/enquiries').send({
        name: 'Bot', email: 'bot@example.org', message: 'Buy cheap things now please.', website: 'http://spam.example',
      });
      expect(res.status).toBe(201);
      expect(await Enquiry.countDocuments({ email: 'bot@example.org' })).toBe(0);
    });

    it('rejects an invalid email with a field-level message', async () => {
      const res = await api().post('/api/v1/enquiries').send({ name: 'X', email: 'bad', message: 'Long enough message here.' });
      expect(res.status).toBe(400);
      expect(res.body.error.details.some((d: { path: string }) => d.path === 'email')).toBe(true);
    });
  });

  describe('site settings', () => {
    it('hides unverified statistics from the public but not from staff', async () => {
      await Settings.create({
        key: 'site',
        stats: [
          { value: '1,500+', label: 'Network members', verified: true },
          { value: '100+', label: 'Projects', verified: false },
        ],
      });
      const pub = await api().get('/api/v1/settings');
      expect(pub.body.data.stats).toHaveLength(1);
      const token = await login('admin@test.dev');
      const staff = await api().get('/api/v1/settings').set(bearer(token));
      expect(staff.body.data.stats).toHaveLength(2);
    });
  });

  describe('transport rules', () => {
    it('rejects a browser origin that is not allow-listed', async () => {
      const res = await api().get('/health').set('Origin', 'https://evil.example');
      expect(res.status).toBe(403);
    });

    it('returns JSON 404 for unknown routes without leaking internals', async () => {
      const res = await api().get('/api/v1/nope');
      expect(res.status).toBe(404);
      expect(JSON.stringify(res.body)).not.toMatch(/stack|node_modules/i);
    });
  });
});
