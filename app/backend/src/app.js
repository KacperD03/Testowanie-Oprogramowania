const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { POPULAR_PRODUCTS, ALLOWED_UNITS, UPLOADS_DIR } = require('./config');
const { requireAuth } = require('./middleware/auth');
const { createUploadMiddleware } = require('./middleware/upload');
const { AuthService } = require('./services/authService');
const { ListService } = require('./services/listService');
const { ItemService } = require('./services/itemService');
const { createAuthRoutes } = require('./routes/authRoutes');
const { createListRoutes } = require('./routes/listRoutes');
const { createItemRoutes } = require('./routes/itemRoutes');

function createApp({ db, notifier, uploadsDir = UPLOADS_DIR, frontendDistDir = null }) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  const upload = createUploadMiddleware(uploadsDir);
  const authService = new AuthService(db);
  const listService = new ListService(db, notifier);
  const itemService = new ItemService(db, notifier);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'lista-zakupow-api' });
  });

  app.get('/api/meta/products', (_req, res) => {
    res.json({
      popularProducts: POPULAR_PRODUCTS,
      units: ALLOWED_UNITS,
    });
  });

  app.use('/api/auth', createAuthRoutes(authService));
  app.use('/api/lists', createListRoutes(listService));
  app.use('/api/lists/:id/items', createItemRoutes(itemService, upload));

  app.get('/api/notifications', requireAuth, (req, res) => {
    const rows = db.all(
      `SELECT id, user_id AS userId, list_id AS listId, message, created_at AS createdAt, read
       FROM notifications
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 30`,
      [req.user.id]
    );
    const unreadRow = db.get(
      'SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND read = 0',
      [req.user.id]
    );
    res.json({
      notifications: rows.map((row) => ({ ...row, read: Boolean(row.read) })),
      unreadCount: Number(unreadRow ? unreadRow.cnt : 0),
    });
  });

  app.patch('/api/notifications/read-all', requireAuth, (req, res) => {
    db.run('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0', [req.user.id]);
    res.json({ ok: true });
  });

  fs.mkdirSync(uploadsDir, { recursive: true });
  app.use('/uploads', express.static(uploadsDir));

  if (frontendDistDir && fs.existsSync(frontendDistDir)) {
    app.use(express.static(frontendDistDir));
    app.get(/^(?!\/api(?:\/|$)|\/uploads(?:\/|$)|\/socket\.io(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(frontendDistDir, 'index.html'));
    });
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Rozmiar zdjęcia nie może przekraczać 2 MB.' });
      }
      return res.status(400).json({ error: `Błąd przesyłania pliku: ${err.message}` });
    }
    const status = err.status || 500;
    const payload = { error: err.message || 'Wystąpił błąd serwera.' };
    if (err.details) payload.details = err.details;
    return res.status(status).json(payload);
  });

  return app;
}

module.exports = {
  createApp,
};
