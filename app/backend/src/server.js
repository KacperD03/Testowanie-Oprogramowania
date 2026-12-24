const http = require('http');
const { PORT, DB_PATH, UPLOADS_DIR, FRONTEND_DIST_DIR } = require('./config');
const { createDatabase } = require('./db/database');
const { createNotifier, attachSocketServer } = require('./realtime/socketManager');
const { createApp } = require('./app');

async function startServer() {
  const db = await createDatabase(DB_PATH);
  const notifier = createNotifier(db);
  const app = createApp({
    db,
    notifier,
    uploadsDir: UPLOADS_DIR,
    frontendDistDir: FRONTEND_DIST_DIR,
  });

  const httpServer = http.createServer(app);
  attachSocketServer(httpServer, notifier);

  const shutdown = () => {
    db.flush();
    httpServer.close(() => {
      db.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Lista Zakupów API działa na http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Nie udało się uruchomić serwera:', err);
  process.exit(1);
});
