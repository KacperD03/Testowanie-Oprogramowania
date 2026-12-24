const { Server } = require('socket.io');
const { verifyToken } = require('../middleware/auth');

function createNotifier(db, io = null) {
  let socketServer = io;

  return {
    setIo(nextIo) {
      socketServer = nextIo;
    },

    notifyListObservers(listId, observerUserIds, actorUser, eventType, message) {
      const createdAt = new Date().toISOString();
      const uniqueIds = Array.from(new Set(observerUserIds.map(Number)));

      for (const userId of uniqueIds) {
        const res = db.run(
          'INSERT INTO notifications (user_id, list_id, message, created_at, read) VALUES (?, ?, ?, ?, 0)',
          [userId, listId, message, createdAt]
        );

        if (socketServer) {
          socketServer.to(`user:${userId}`).emit('list:changed', {
            listId,
            eventType,
            actorId: actorUser ? actorUser.id : null,
            actorName: actorUser ? actorUser.name : null,
            message,
            createdAt,
          });

          if (!actorUser || Number(actorUser.id) !== userId) {
            socketServer.to(`user:${userId}`).emit('notification:new', {
              id: res.lastID,
              userId,
              listId,
              eventType,
              message,
              read: false,
              createdAt,
            });
          }
        }
      }
    },
  };
}

function attachSocketServer(httpServer, notifier) {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth && socket.handshake.auth.token) ||
      (socket.handshake.query && socket.handshake.query.token);
    if (!token) {
      return next(new Error('Wymagany token uwierzytelniający.'));
    }
    try {
      const payload = verifyToken(token);
      socket.user = {
        id: Number(payload.sub),
        email: payload.email,
        name: payload.name,
      };
      return next();
    } catch (_err) {
      return next(new Error('Nieprawidłowy token.'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);
  });

  if (notifier && typeof notifier.setIo === 'function') {
    notifier.setIo(io);
  }
  return io;
}

module.exports = {
  createNotifier,
  attachSocketServer,
};
