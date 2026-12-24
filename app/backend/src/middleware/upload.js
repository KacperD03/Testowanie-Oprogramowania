const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } = require('../config');

const MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function createUploadMiddleware(uploadsDir) {
  fs.mkdirSync(uploadsDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(uploadsDir, { recursive: true });
      cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
      const ext = MIME_EXTENSIONS[file.mimetype] || path.extname(file.originalname).toLowerCase() || '.bin';
      const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
      cb(null, `item-${unique}${ext}`);
    },
  });

  const fileFilter = (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      const err = new Error('Dozwolone są wyłącznie obrazy JPEG, PNG, WEBP lub GIF.');
      err.status = 400;
      return cb(err, false);
    }
    return cb(null, true);
  };

  return multer({
    storage,
    limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
    fileFilter,
  });
}

module.exports = {
  createUploadMiddleware,
};
