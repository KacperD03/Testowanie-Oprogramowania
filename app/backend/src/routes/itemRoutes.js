const express = require('express');
const { requireAuth } = require('../middleware/auth');

function createItemRoutes(itemService, upload) {
  const router = express.Router({ mergeParams: true });
  router.use(requireAuth);

  router.post('/', upload.single('image'), (req, res, next) => {
    try {
      const item = itemService.addItem(req.params.id, req.user, req.body || {}, req.file || null);
      return res.status(201).json(item);
    } catch (err) {
      return next(err);
    }
  });

  router.put('/:itemId', upload.single('image'), (req, res, next) => {
    try {
      const item = itemService.updateItem(
        req.params.id,
        req.params.itemId,
        req.user,
        req.body || {},
        req.file || null
      );
      return res.json(item);
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:itemId', (req, res, next) => {
    try {
      const result = itemService.deleteItem(req.params.id, req.params.itemId, req.user);
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:itemId/toggle', (req, res, next) => {
    try {
      const explicit =
        req.body && typeof req.body.purchased === 'boolean' ? req.body.purchased : undefined;
      const item = itemService.toggleItem(req.params.id, req.params.itemId, req.user, explicit);
      return res.json(item);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = {
  createItemRoutes,
};
