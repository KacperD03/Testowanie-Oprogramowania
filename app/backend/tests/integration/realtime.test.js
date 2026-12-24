const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createDatabase } = require('../../src/db/database');
const { createNotifier, attachSocketServer } = require('../../src/realtime/socketManager');
const { createApp } = require('../../src/app');

function waitForEvent(socket, eventName, timeoutMs = 3000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for event: ${eventName}`));
    }, timeoutMs);
    socket.once(eventName, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe('integration - Socket.IO real-time notifications', () => {
  let db;
  let httpServer;
  let ioServer;
  let baseUrl;
  let uploadsDir;
  let ownerSocket;
  let sharedSocket;

  beforeAll(async () => {
    db = await createDatabase(':memory:');
    uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lz-rt-'));
    const notifier = createNotifier(db);
    const app = createApp({ db, notifier, uploadsDir });
    httpServer = http.createServer(app);
    ioServer = attachSocketServer(httpServer, notifier);
    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const { port } = httpServer.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    if (ownerSocket) ownerSocket.disconnect();
    if (sharedSocket) sharedSocket.disconnect();
    ioServer.close();
    await new Promise((resolve) => httpServer.close(resolve));
    db.close();
    fs.rmSync(uploadsDir, { recursive: true, force: true });
  });

  test('broadcasts notification:new and list:changed immediately when shared user toggles item', async () => {
    const ownerRes = await request(baseUrl).post('/api/auth/register').send({
      name: 'Kacper',
      email: 'rt-owner@test.pl',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    const sharedRes = await request(baseUrl).post('/api/auth/register').send({
      name: 'Anna',
      email: 'rt-shared@test.pl',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    ownerSocket = ioClient(baseUrl, { auth: { token: ownerRes.body.token } });
    sharedSocket = ioClient(baseUrl, { auth: { token: sharedRes.body.token } });
    await Promise.all([waitForEvent(ownerSocket, 'connect'), waitForEvent(sharedSocket, 'connect')]);

    const listRes = await request(baseUrl)
      .post('/api/lists')
      .set('Authorization', `Bearer ${ownerRes.body.token}`)
      .send({ title: 'Zakupy na żywo', plannedDate: '2026-12-28' });
    const listId = listRes.body.id;

    await request(baseUrl)
      .post(`/api/lists/${listId}/shares`)
      .set('Authorization', `Bearer ${ownerRes.body.token}`)
      .send({ email: 'rt-shared@test.pl' });

    const itemRes = await request(baseUrl)
      .post(`/api/lists/${listId}/items`)
      .set('Authorization', `Bearer ${ownerRes.body.token}`)
      .send({ name: 'Jajka', quantity: 10, unit: 'szt.' });

    const ownerNotifPromise = waitForEvent(ownerSocket, 'notification:new');
    const ownerChangedPromise = waitForEvent(ownerSocket, 'list:changed');

    const toggleRes = await request(baseUrl)
      .patch(`/api/lists/${listId}/items/${itemRes.body.id}/toggle`)
      .set('Authorization', `Bearer ${sharedRes.body.token}`)
      .send({ purchased: true });
    expect(toggleRes.status).toBe(200);

    const [notif, changed] = await Promise.all([ownerNotifPromise, ownerChangedPromise]);
    expect(notif.message).toContain('Jajka');
    expect(notif.message).toContain('Anna');
    expect(changed.eventType).toBe('item_toggled');
    expect(changed.listId).toBe(listId);
  });

  test('rejects unauthenticated socket connection', async () => {
    const badSocket = ioClient(baseUrl, { reconnection: false });
    const err = await waitForEvent(badSocket, 'connect_error');
    expect(err.message).toMatch(/token/i);
    badSocket.disconnect();
  });
});
