const { validateEmail, validateListInput } = require('../domain/validation');
const {
  getUserRoleOnList,
  canViewList,
  canEditList,
  canDeleteList,
  canShareList,
} = require('../domain/permissions');
const { createHttpError } = require('./authService');

class ListService {
  constructor(db, notifier) {
    this.db = db;
    this.notifier = notifier;
  }

  _getSharedUsers(listId) {
    return this.db.all(
      `SELECT u.id, u.name, u.email, ls.shared_at AS sharedAt
       FROM list_shares ls
       JOIN users u ON u.id = ls.user_id
       WHERE ls.list_id = ?
       ORDER BY ls.shared_at ASC`,
      [listId]
    );
  }

  _getObserverIds(list) {
    const shared = this.db.all('SELECT user_id FROM list_shares WHERE list_id = ?', [list.id]);
    const ids = new Set([Number(list.owner_id)]);
    for (const row of shared) {
      ids.add(Number(row.user_id));
    }
    return Array.from(ids);
  }

  _formatListSummary(row, role) {
    const stats = this.db.get(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN purchased = 1 THEN 1 ELSE 0 END), 0) AS purchased
       FROM list_items
       WHERE list_id = ?`,
      [row.id]
    );
    const sharedCountRow = this.db.get(
      'SELECT COUNT(*) AS cnt FROM list_shares WHERE list_id = ?',
      [row.id]
    );
    return {
      id: row.id,
      ownerId: row.owner_id,
      ownerName: row.owner_name,
      ownerEmail: row.owner_email,
      title: row.title,
      plannedDate: row.planned_date,
      description: row.description || '',
      role,
      totalItems: Number(stats ? stats.total : 0),
      purchasedItems: Number(stats ? stats.purchased : 0),
      sharedCount: Number(sharedCountRow ? sharedCountRow.cnt : 0),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  getListsForUser(userId) {
    const ownedRows = this.db.all(
      `SELECT sl.*, u.name AS owner_name, u.email AS owner_email
       FROM shopping_lists sl
       JOIN users u ON u.id = sl.owner_id
       WHERE sl.owner_id = ?
       ORDER BY sl.planned_date ASC, sl.id DESC`,
      [userId]
    );

    const sharedRows = this.db.all(
      `SELECT sl.*, u.name AS owner_name, u.email AS owner_email
       FROM shopping_lists sl
       JOIN list_shares ls ON ls.list_id = sl.id
       JOIN users u ON u.id = sl.owner_id
       WHERE ls.user_id = ?
       ORDER BY sl.planned_date ASC, sl.id DESC`,
      [userId]
    );

    return {
      owned: ownedRows.map((row) => this._formatListSummary(row, 'owner')),
      shared: sharedRows.map((row) => this._formatListSummary(row, 'shared')),
    };
  }

  _requireListWithAccess(listId, userId) {
    const list = this.db.get(
      `SELECT sl.*, u.name AS owner_name, u.email AS owner_email
       FROM shopping_lists sl
       JOIN users u ON u.id = sl.owner_id
       WHERE sl.id = ?`,
      [Number(listId)]
    );
    if (!list) {
      throw createHttpError(404, 'Nie znaleziono listy zakupów.');
    }
    const sharedUsers = this._getSharedUsers(list.id);
    const role = getUserRoleOnList(
      list,
      userId,
      sharedUsers.map((u) => u.id)
    );
    return { list, sharedUsers, role };
  }

  getListDetails(listId, userId) {
    const { list, sharedUsers, role } = this._requireListWithAccess(listId, userId);
    if (!canViewList(role)) {
      throw createHttpError(403, 'Brak dostępu do tej listy zakupów.');
    }

    const items = this.db
      .all(
        `SELECT id, list_id, name, quantity, unit, image_url, purchased, created_at, updated_at
         FROM list_items
         WHERE list_id = ?
         ORDER BY purchased ASC, id DESC`,
        [list.id]
      )
      .map((item) => ({
        id: item.id,
        listId: item.list_id,
        name: item.name,
        quantity: Number(item.quantity),
        unit: item.unit,
        imageUrl: item.image_url || null,
        purchased: Boolean(item.purchased),
        createdAt: item.created_at,
        updatedAt: item.updated_at,
      }));

    return {
      ...this._formatListSummary(list, role),
      items,
      sharedWith: sharedUsers,
    };
  }

  createList(actorUser, payload) {
    const check = validateListInput(payload);
    if (!check.valid) {
      const firstError = Object.values(check.errors)[0];
      throw createHttpError(400, firstError, check.errors);
    }

    const now = new Date().toISOString();
    const res = this.db.run(
      `INSERT INTO shopping_lists (owner_id, title, planned_date, description, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [actorUser.id, check.data.title, check.data.plannedDate, check.data.description, now, now]
    );

    return this.getListDetails(res.lastID, actorUser.id);
  }

  updateList(listId, actorUser, payload) {
    const { list, role } = this._requireListWithAccess(listId, actorUser.id);
    if (!canEditList(role)) {
      throw createHttpError(403, 'Tylko właściciel może edytować listę.');
    }

    const check = validateListInput({
      title: payload.title !== undefined ? payload.title : list.title,
      plannedDate: payload.plannedDate !== undefined ? payload.plannedDate : list.planned_date,
      description: payload.description !== undefined ? payload.description : list.description,
    });
    if (!check.valid) {
      const firstError = Object.values(check.errors)[0];
      throw createHttpError(400, firstError, check.errors);
    }

    const now = new Date().toISOString();
    this.db.run(
      `UPDATE shopping_lists
       SET title = ?, planned_date = ?, description = ?, updated_at = ?
       WHERE id = ?`,
      [check.data.title, check.data.plannedDate, check.data.description, now, list.id]
    );

    const observerIds = this._getObserverIds(list);
    this.notifier.notifyListObservers(
      list.id,
      observerIds,
      actorUser,
      'list_updated',
      `${actorUser.name} zaktualizował(a) listę „${check.data.title}”.`
    );

    return this.getListDetails(list.id, actorUser.id);
  }

  deleteList(listId, actorUser) {
    const { list, role } = this._requireListWithAccess(listId, actorUser.id);
    if (!canDeleteList(role)) {
      throw createHttpError(403, 'Tylko właściciel może usunąć listę.');
    }

    const observerIds = this._getObserverIds(list);
    this.db.run('DELETE FROM shopping_lists WHERE id = ?', [list.id]);

    this.notifier.notifyListObservers(
      list.id,
      observerIds,
      actorUser,
      'list_deleted',
      `${actorUser.name} usunął/ęła listę „${list.title}”.`
    );

    return { deleted: true, id: list.id };
  }

  shareList(listId, actorUser, targetEmail) {
    const { list, role } = this._requireListWithAccess(listId, actorUser.id);
    if (!canShareList(role)) {
      throw createHttpError(403, 'Tylko właściciel może współdzielić listę.');
    }

    const emailCheck = validateEmail(targetEmail);
    if (!emailCheck.valid) {
      throw createHttpError(400, emailCheck.error);
    }

    const targetUser = this.db.get('SELECT id, name, email FROM users WHERE email = ?', [
      emailCheck.value,
    ]);
    if (!targetUser) {
      throw createHttpError(404, 'Nie znaleziono użytkownika o podanym adresie e-mail.');
    }
    if (Number(targetUser.id) === Number(list.owner_id)) {
      throw createHttpError(400, 'Jesteś już właścicielem tej listy.');
    }

    const existing = this.db.get(
      'SELECT id FROM list_shares WHERE list_id = ? AND user_id = ?',
      [list.id, targetUser.id]
    );
    if (existing) {
      throw createHttpError(409, 'Ta lista jest już udostępniona temu użytkownikowi.');
    }

    const now = new Date().toISOString();
    this.db.run('INSERT INTO list_shares (list_id, user_id, shared_at) VALUES (?, ?, ?)', [
      list.id,
      targetUser.id,
      now,
    ]);

    const observerIds = this._getObserverIds(list);
    this.notifier.notifyListObservers(
      list.id,
      observerIds,
      actorUser,
      'list_shared',
      `${actorUser.name} udostępnił(a) listę „${list.title}” użytkownikowi ${targetUser.name}.`
    );

    return this.getListDetails(list.id, actorUser.id);
  }

  unshareList(listId, actorUser, targetUserId) {
    const { list, role } = this._requireListWithAccess(listId, actorUser.id);
    if (!canShareList(role)) {
      throw createHttpError(403, 'Tylko właściciel może zarządzać udostępnieniami.');
    }

    const observerIds = this._getObserverIds(list);
    const res = this.db.run('DELETE FROM list_shares WHERE list_id = ? AND user_id = ?', [
      list.id,
      Number(targetUserId),
    ]);
    if (res.changes === 0) {
      throw createHttpError(404, 'Udostępnienie nie istnieje.');
    }

    this.notifier.notifyListObservers(
      list.id,
      observerIds,
      actorUser,
      'list_unshared',
      `${actorUser.name} cofnął/ęła udostępnienie listy „${list.title}”.`
    );

    return this.getListDetails(list.id, actorUser.id);
  }
}

module.exports = {
  ListService,
};
