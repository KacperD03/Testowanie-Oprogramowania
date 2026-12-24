const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { createDatabase } = require('../../src/db/database');
const { createNotifier } = require('../../src/realtime/socketManager');
const { createApp } = require('../../src/app');

describe('integration - REST API /api/auth', () => {
  let db;
  let app;
  let uploadsDir;

  beforeEach(async () => {
    db = await createDatabase(':memory:');
    uploadsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lz-auth-'));
    app = createApp({ db, notifier: createNotifier(db), uploadsDir });
  });

  afterEach(() => {
    db.close();
    fs.rmSync(uploadsDir, { recursive: true, force: true });
  });

  test('registers user, fetches profile with token, and logs in', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Kacper Drożdż',
      email: 'kacper@agh.edu.pl',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.email).toBe('kacper@agh.edu.pl');
    expect(reg.body.user.password_hash).toBeUndefined();

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.name).toBe('Kacper Drożdż');

    const login = await request(app).post('/api/auth/login').send({
      email: 'kacper@agh.edu.pl',
      password: 'Password123',
    });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();
  });

  test('rejects duplicate email, short password, and wrong credentials', async () => {
    const short = await request(app).post('/api/auth/register').send({
      name: 'Jan',
      email: 'jan@test.pl',
      password: '123',
      confirmPassword: '123',
    });
    expect(short.status).toBe(400);

    await request(app).post('/api/auth/register').send({
      name: 'Jan',
      email: 'jan@test.pl',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Jan 2',
      email: 'jan@test.pl',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    expect(dup.status).toBe(409);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'jan@test.pl',
      password: 'wrong-password',
    });
    expect(badLogin.status).toBe(401);
  });

  test('rejects protected endpoints without or with invalid JWT', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .get('/api/lists')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(badToken.status).toBe(401);
  });

  test('serves health and popular products metadata endpoints', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');

    const meta = await request(app).get('/api/meta/products');
    expect(meta.status).toBe(200);
    expect(meta.body.popularProducts).toContain('Chleb');
    expect(meta.body.units).toContain('kg');
  });
});
