const { validateItemInput, validateImageFile } = require('../domain/validation');
const {
  getUserRoleOnList,
  canManageItems,
  canToggleItemStatus,
} = require('../domain/permissions');
const { createHttpError } = require('./authService');

class ItemService {
  constructor(db, notifier) {
    this.db = db;
    this.notifier = notifier;
  }

  _getListContext(listId, userId) {
    const list = this.db.get('SELECT * FROM shopping_lists WHERE id = ?', [Number(listId)]);
    if (!list) {
      throw createHttpError(404, 'Nie znaleziono listy zakupów.');
    }
    const sharedRows = this.db.all('SELECT user_id FROM list_shares WHERE list_id = ?', [list.id]);
    const sharedIds = sharedRows.map((row) => Number(row.user_id));
    const role = getUserRoleOnList(list, userId, sharedIds);
    const observerIds = Array.from(new Set([Number(list.owner_id), ...sharedIds]));
    return { list, role, observerIds };
  }

  _formatItem(row) {
    return {
      id: row.id,
      listId: row.list_id,
      name: row.name,
      quantity: Number(row.quantity),
      unit: row.unit,
      imageUrl: row.image_url || null,
      purchased: Boolean(row.purchased),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  addItem(listId, actorUser, payload, file = null) {
    const { list, role, observerIds } = this._getListContext(listId, actorUser.id);
    if (!canManageItems(role)) {
      throw createHttpError(403, 'Tylko właściciel listy może dodawać produkty.');
    }

    const check = validateItemInput(payload);
    if (!check.valid) {
      const firstError = Object.values(check.errors)[0];
      throw createHttpError(400, firstError, check.errors);
    }

    const fileCheck = validateImageFile(file);
    if (!fileCheck.valid) {
      throw createHttpError(400, fileCheck.error);
    }

    const imageUrl = file ? `/uploads/${file.filename}` : payload.imageUrl || null;
    const now = new Date().toISOString();

    const res = this.db.run(
      `INSERT INTO list_items (list_id, name, quantity, unit, image_url, purchased, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [list.id, check.data.name, check.data.quantity, check.data.unit, imageUrl, now, now]
    );
    this.db.run('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [now, list.id]);

    const item = this.db.get('SELECT * FROM list_items WHERE id = ?', [res.lastID]);
    this.notifier.notifyListObservers(
      list.id,
      observerIds,
      actorUser,
      'item_added',
      `${actorUser.name} dodał(a) „${check.data.name}” (${check.data.quantity} ${check.data.unit}) do listy „${list.title}”.`
    );

    return this._formatItem(item);
  }

  updateItem(listId, itemId, actorUser, payload, file = null) {
    const { list, role, observerIds } = this._getListContext(listId, actorUser.id);
    if (!canManageItems(role)) {
      throw createHttpError(403, 'Tylko właściciel listy może edytować produkty.');
    }

    const existing = this.db.get('SELECT * FROM list_items WHERE id = ? AND list_id = ?', [
      Number(itemId),
      list.id,
    ]);
    if (!existing) {
      throw createHttpError(404, 'Nie znaleziono produktu na tej liście.');
    }

    const check = validateItemInput({
      name: payload.name !== undefined ? payload.name : existing.name,
      quantity: payload.quantity !== undefined ? payload.quantity : existing.quantity,
      unit: payload.unit !== undefined ? payload.unit : existing.unit,
    });
    if (!check.valid) {
      const firstError = Object.values(check.errors)[0];
      throw createHttpError(400, firstError, check.errors);
    }

    const fileCheck = validateImageFile(file);
    if (!fileCheck.valid) {
      throw createHttpError(400, fileCheck.error);
    }

    let imageUrl = existing.image_url;
    if (file) {
      imageUrl = `/uploads/${file.filename}`;
    } else if (payload.removeImage === true || payload.removeImage === 'true') {
      imageUrl = null;
    }

    const now = new Date().toISOString();
    this.db.run(
      `UPDATE list_items
       SET name = ?, quantity = ?, unit = ?, image_url = ?, updated_at = ?
       WHERE id = ? AND list_id = ?`,
      [check.data.name, check.data.quantity, check.data.unit, imageUrl, now, existing.id, list.id]
    );
    this.db.run('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [now, list.id]);

    const updated = this.db.get('SELECT * FROM list_items WHERE id = ?', [existing.id]);
    this.notifier.notifyListObservers(
      list.id,
      observerIds,
      actorUser,
      'item_updated',
      `${actorUser.name} zaktualizował(a) „${check.data.name}” na liście „${list.title}”.`
    );

    return this._formatItem(updated);
  }

  deleteItem(listId, itemId, actorUser) {
    const { list, role, observerIds } = this._getListContext(listId, actorUser.id);
    if (!canManageItems(role)) {
      throw createHttpError(403, 'Tylko właściciel listy może usuwać produkty.');
    }

    const existing = this.db.get('SELECT * FROM list_items WHERE id = ? AND list_id = ?', [
      Number(itemId),
      list.id,
    ]);
    if (!existing) {
      throw createHttpError(404, 'Nie znaleziono produktu na tej liście.');
    }

    const now = new Date().toISOString();
    this.db.run('DELETE FROM list_items WHERE id = ? AND list_id = ?', [existing.id, list.id]);
    this.db.run('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [now, list.id]);

    this.notifier.notifyListObservers(
      list.id,
      observerIds,
      actorUser,
      'item_deleted',
      `${actorUser.name} usunął/ęła „${existing.name}” z listy „${list.title}”.`
    );

    return { deleted: true, id: existing.id };
  }

  toggleItem(listId, itemId, actorUser, explicitPurchased) {
    const { list, role, observerIds } = this._getListContext(listId, actorUser.id);
    if (!canToggleItemStatus(role)) {
      throw createHttpError(403, 'Brak uprawnień do zmiany statusu produktu.');
    }

    const existing = this.db.get('SELECT * FROM list_items WHERE id = ? AND list_id = ?', [
      Number(itemId),
      list.id,
    ]);
    if (!existing) {
      throw createHttpError(404, 'Nie znaleziono produktu na tej liście.');
    }

    const nextPurchased =
      typeof explicitPurchased === 'boolean' ? explicitPurchased : !Boolean(existing.purchased);
    const now = new Date().toISOString();

    this.db.run('UPDATE list_items SET purchased = ?, updated_at = ? WHERE id = ? AND list_id = ?', [
      nextPurchased ? 1 : 0,
      now,
      existing.id,
      list.id,
    ]);
    this.db.run('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [now, list.id]);

    const statusLabel = nextPurchased ? 'kupione' : 'do kupienia';
    this.notifier.notifyListObservers(
      list.id,
      observerIds,
      actorUser,
      'item_toggled',
      `${actorUser.name} oznaczył(a) „${existing.name}” jako ${statusLabel} na liście „${list.title}”.`
    );

    const updated = this.db.get('SELECT * FROM list_items WHERE id = ?', [existing.id]);
    return this._formatItem(updated);
  }
}

module.exports = {
  ItemService,
};
