const bcrypt = require('bcryptjs');
const { validateEmail, validateRegistration } = require('../domain/validation');
const { signToken } = require('../middleware/auth');

function createHttpError(status, message, details = null) {
  const err = new Error(message);
  err.status = status;
  if (details) err.details = details;
  return err;
}

class AuthService {
  constructor(db) {
    this.db = db;
  }

  register({ name, email, password, confirmPassword }) {
    const check = validateRegistration({ name, email, password, confirmPassword });
    if (!check.valid) {
      const firstError = Object.values(check.errors)[0];
      throw createHttpError(400, firstError, check.errors);
    }

    const existing = this.db.get('SELECT id FROM users WHERE email = ?', [check.data.email]);
    if (existing) {
      throw createHttpError(409, 'Konto o tym adresie e-mail już istnieje.');
    }

    const passwordHash = bcrypt.hashSync(check.data.password, 10);
    const createdAt = new Date().toISOString();

    const result = this.db.run(
      'INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
      [check.data.name, check.data.email, passwordHash, createdAt]
    );

    const user = {
      id: result.lastID,
      name: check.data.name,
      email: check.data.email,
      createdAt,
    };
    const token = signToken(user);
    return { user, token };
  }

  login({ email, password }) {
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      throw createHttpError(400, emailCheck.error);
    }
    if (typeof password !== 'string' || password.length === 0) {
      throw createHttpError(400, 'Hasło jest wymagane.');
    }

    const row = this.db.get(
      'SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?',
      [emailCheck.value]
    );
    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      throw createHttpError(401, 'Nieprawidłowy e-mail lub hasło.');
    }

    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
    };
    const token = signToken(user);
    return { user, token };
  }

  getById(userId) {
    const row = this.db.get('SELECT id, name, email, created_at FROM users WHERE id = ?', [userId]);
    if (!row) {
      throw createHttpError(404, 'Nie znaleziono użytkownika.');
    }
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
    };
  }
}

module.exports = {
  AuthService,
  createHttpError,
};
