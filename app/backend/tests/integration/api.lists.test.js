const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { createDatabase } = require('../../src/db/database');
const { createNotifier } = require('../../src/realtime/socketManager');
const { createApp } = require('../../src/app');

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea7d646b90000000049454e44ae426082',
  'hex'
);

async function registerUser(app, name, email) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  return { token: res.body.token, user: res.body.user };
}

describe('integration - REST API /api/lists and /items', () => {
  let db;
  let app;
  let uploadsDir;
  let owner;
  let sharedUser;
  let stranger;

  beforeEach(async () => {
    db = await createDatabase(':memory:');
    uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lz-lists-'));
    app = createApp({ db, notifier: createNotifier(db), uploadsDir });
    owner = await registerUser(app, 'Kacper Drożdż', 'owner@test.pl');
    sharedUser = await registerUser(app, 'Anna Nowak', 'shared@test.pl');
    stranger = await registerUser(app, 'Obcy Użytkownik', 'stranger@test.pl');
  });

  afterEach(() => {
    db.close();
    fs.rmSync(uploadsDir, { recursive: true, force: true });
  });

  test('full CRUD on shopping lists and items with PNG image upload', async () => {
    const createList = await request(app)
      .post('/api/lists')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Zakupy tygodniowe', plannedDate: '2026-12-29', description: 'Dla domu' });
    expect(createList.status).toBe(201);
    const listId = createList.body.id;

    const addItem = await request(app)
      .post(`/api/lists/${listId}/items`)
      .set('Authorization', `Bearer ${owner.token}`)
      .field('name', 'Ser')
      .field('quantity', '250')
      .field('unit', 'g')
      .attach('image', TINY_PNG, { filename: 'ser.png', contentType: 'image/png' });
    expect(addItem.status).toBe(201);
    expect(addItem.body.imageUrl).toMatch(/^\/uploads\/item-.*\.png$/);

    const imgRes = await request(app).get(addItem.body.imageUrl);
    expect(imgRes.status).toBe(200);

    const updateItem = await request(app)
      .put(`/api/lists/${listId}/items/${addItem.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Ser żółty', quantity: 300, unit: 'g' });
    expect(updateItem.status).toBe(200);
    expect(updateItem.body.name).toBe('Ser żółty');
    expect(updateItem.body.quantity).toBe(300);

    const updateList = await request(app)
      .put(`/api/lists/${listId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Zakupy świąteczne' });
    expect(updateList.status).toBe(200);
    expect(updateList.body.title).toBe('Zakupy świąteczne');

    const delItem = await request(app)
      .delete(`/api/lists/${listId}/items/${addItem.body.id}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(delItem.status).toBe(200);

    const delList = await request(app)
      .delete(`/api/lists/${listId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(delList.status).toBe(200);

    const afterDel = await request(app)
      .get(`/api/lists/${listId}`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(afterDel.status).toBe(404);
  });

  test('rejects invalid non-image file upload', async () => {
    const listRes = await request(app)
      .post('/api/lists')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Test upload', plannedDate: '2026-12-29' });

    const res = await request(app)
      .post(`/api/lists/${listRes.body.id}/items`)
      .set('Authorization', `Bearer ${owner.token}`)
      .field('name', 'Chleb')
      .field('quantity', '1')
      .field('unit', 'szt.')
      .attach('image', Buffer.from('not an image'), {
        filename: 'note.txt',
        contentType: 'text/plain',
      });
    expect(res.status).toBe(400);
  });

  test('enforces strict role permissions for owner, shared user, and stranger', async () => {
    const listRes = await request(app)
      .post('/api/lists')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ title: 'Wspólna lista', plannedDate: '2026-12-30' });
    const listId = listRes.body.id;

    const itemRes = await request(app)
      .post(`/api/lists/${listId}/items`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Masło', quantity: 1, unit: 'opak.' });
    const itemId = itemRes.body.id;

    const shareRes = await request(app)
      .post(`/api/lists/${listId}/shares`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'shared@test.pl' });
    expect(shareRes.status).toBe(201);

    // Shared user can read list and toggle item status
    const sharedGet = await request(app)
      .get(`/api/lists/${listId}`)
      .set('Authorization', `Bearer ${sharedUser.token}`);
    expect(sharedGet.status).toBe(200);
    expect(sharedGet.body.role).toBe('shared');

    const sharedToggle = await request(app)
      .patch(`/api/lists/${listId}/items/${itemId}/toggle`)
      .set('Authorization', `Bearer ${sharedUser.token}`)
      .send({ purchased: true });
    expect(sharedToggle.status).toBe(200);
    expect(sharedToggle.body.purchased).toBe(true);

    // Shared user CANNOT add/edit/delete items or edit/delete/share list
    expect(
      (
        await request(app)
          .post(`/api/lists/${listId}/items`)
          .set('Authorization', `Bearer ${sharedUser.token}`)
          .send({ name: 'Cukier', quantity: 1, unit: 'kg' })
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .put(`/api/lists/${listId}/items/${itemId}`)
          .set('Authorization', `Bearer ${sharedUser.token}`)
          .send({ quantity: 5 })
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .delete(`/api/lists/${listId}/items/${itemId}`)
          .set('Authorization', `Bearer ${sharedUser.token}`)
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .put(`/api/lists/${listId}`)
          .set('Authorization', `Bearer ${sharedUser.token}`)
          .send({ title: 'Zmieniona' })
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .delete(`/api/lists/${listId}`)
          .set('Authorization', `Bearer ${sharedUser.token}`)
      ).status
    ).toBe(403);

    // Stranger cannot read or toggle
    expect(
      (
        await request(app)
          .get(`/api/lists/${listId}`)
          .set('Authorization', `Bearer ${stranger.token}`)
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/lists/${listId}/items/${itemId}/toggle`)
          .set('Authorization', `Bearer ${stranger.token}`)
          .send({ purchased: false })
      ).status
    ).toBe(403);

    // Owner gets notification persisted in DB and can mark all read
    const notifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(notifs.status).toBe(200);
    expect(notifs.body.unreadCount).toBeGreaterThan(0);

    const readAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(readAll.status).toBe(200);
  });
});
