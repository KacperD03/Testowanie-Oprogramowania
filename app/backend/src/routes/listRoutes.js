const express = require('express');
const { requireAuth } = require('../middleware/auth');

function createListRoutes(listService) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', (req, res, next) => {
    try {
      const data = listService.getListsForUser(req.user.id);
      return res.json(data);
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', (req, res, next) => {
    try {
      const list = listService.createList(req.user, req.body || {});
      return res.status(201).json(list);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      const list = listService.getListDetails(req.params.id, req.user.id);
      return res.json(list);
    } catch (err) {
      return next(err);
    }
  });

  router.put('/:id', (req, res, next) => {
    try {
      const list = listService.updateList(req.params.id, req.user, req.body || {});
      return res.json(list);
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id', (req, res, next) => {
    try {
      const result = listService.deleteList(req.params.id, req.user);
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/shares', (req, res, next) => {
    try {
      const { email } = req.body || {};
      const list = listService.shareList(req.params.id, req.user, email);
      return res.status(201).json(list);
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:id/shares/:userId', (req, res, next) => {
    try {
      const list = listService.unshareList(req.params.id, req.user, req.params.userId);
      return res.json(list);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = {
  createListRoutes,
};
