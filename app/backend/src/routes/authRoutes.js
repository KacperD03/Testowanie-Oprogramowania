const express = require('express');
const { requireAuth } = require('../middleware/auth');

function createAuthRoutes(authService) {
  const router = express.Router();

  router.post('/register', (req, res, next) => {
    try {
      const result = authService.register(req.body || {});
      return res.status(201).json(result);
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', (req, res, next) => {
    try {
      const result = authService.login(req.body || {});
      return res.status(200).json(result);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/me', requireAuth, (req, res, next) => {
    try {
      const user = authService.getById(req.user.id);
      return res.json({ user });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = {
  createAuthRoutes,
};
