const path = require('path');

const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || 'lista-zakupow-dev-secret-2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'shopping-list.db');
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '..', 'uploads');
const FRONTEND_DIST_DIR =
  process.env.FRONTEND_DIST_DIR || path.join(__dirname, '..', '..', 'frontend', 'dist');

const POPULAR_PRODUCTS = [
  'Chleb',
  'Mleko',
  'Woda',
  'Ser',
  'Masło',
  'Jajka',
  'Jabłka',
  'Pomidory',
  'Kurczak',
  'Makaron',
  'Ryż',
  'Kawa',
];

const ALLOWED_UNITS = ['szt.', 'kg', 'g', 'l', 'ml', 'opak.', 'but.', 'pęczek'];

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

module.exports = {
  PORT,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  DB_PATH,
  UPLOADS_DIR,
  FRONTEND_DIST_DIR,
  POPULAR_PRODUCTS,
  ALLOWED_UNITS,
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
};
