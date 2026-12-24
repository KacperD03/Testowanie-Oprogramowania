const { createDatabase } = require('../../src/db/database');
const { AuthService } = require('../../src/services/authService');
const { ListService } = require('../../src/services/listService');
const { ItemService } = require('../../src/services/itemService');
const { createNotifier } = require('../../src/realtime/socketManager');

describe('integration - database and services', () => {
  let db;
  let authService;
  let listService;
  let itemService;
  let owner;
  let sharedUser;

  beforeEach(async () => {
    db = await createDatabase(':memory:');
    const notifier = createNotifier(db);
    authService = new AuthService(db);
    listService = new ListService(db, notifier);
    itemService = new ItemService(db, notifier);

    owner = authService.register({
      name: 'Kacper Drożdż',
      email: 'kacper@test.pl',
      password: 'Password123',
      confirmPassword: 'Password123',
    }).user;

    sharedUser = authService.register({
      name: 'Anna Nowak',
      email: 'anna@test.pl',
      password: 'Password123',
      confirmPassword: 'Password123',
    }).user;
  });

  afterEach(() => {
    db.close();
  });

  test('enforces unique email addresses', () => {
    expect(() =>
      authService.register({
        name: 'Kacper 2',
        email: 'kacper@test.pl',
        password: 'Password123',
        confirmPassword: 'Password123',
      })
    ).toThrow(/już istnieje/);
  });

  test('performs full list CRUD and cascades deletion to items and shares', () => {
    const created = listService.createList(owner, {
      title: 'Lista domowa',
      plannedDate: '2026-12-30',
      description: 'Zakupy na koniec roku',
    });
    expect(created.title).toBe('Lista domowa');

    const shared = listService.shareList(created.id, owner, sharedUser.email);
    expect(shared.sharedWith).toHaveLength(1);

    const item = itemService.addItem(created.id, owner, {
      name: 'Chleb',
      quantity: 2,
      unit: 'szt.',
    });
    expect(item.name).toBe('Chleb');

    const updated = listService.updateList(created.id, owner, {
      title: 'Lista sylwestrowa',
    });
    expect(updated.title).toBe('Lista sylwestrowa');

    listService.deleteList(created.id, owner);

    const leftoverItems = db.all('SELECT * FROM list_items WHERE list_id = ?', [created.id]);
    const leftoverShares = db.all('SELECT * FROM list_shares WHERE list_id = ?', [created.id]);
    expect(leftoverItems).toHaveLength(0);
    expect(leftoverShares).toHaveLength(0);
  });

  test('shared user can toggle item status and creates notification for owner', () => {
    const list = listService.createList(owner, {
      title: 'Wspólna lista',
      plannedDate: '2026-12-28',
    });
    listService.shareList(list.id, owner, sharedUser.email);
    const item = itemService.addItem(list.id, owner, {
      name: 'Mleko',
      quantity: 1,
      unit: 'l',
    });

    const toggled = itemService.toggleItem(list.id, item.id, sharedUser, true);
    expect(toggled.purchased).toBe(true);

    const ownerNotifs = db.all('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC', [
      owner.id,
    ]);
    expect(ownerNotifs.length).toBeGreaterThan(0);
    expect(ownerNotifs[0].message).toContain('Mleko');
    expect(ownerNotifs[0].message).toContain('Anna Nowak');
  });

  test('shared user cannot add, edit, or delete items', () => {
    const list = listService.createList(owner, {
      title: 'Chroniona lista',
      plannedDate: '2026-12-28',
    });
    listService.shareList(list.id, owner, sharedUser.email);
    const item = itemService.addItem(list.id, owner, {
      name: 'Woda',
      quantity: 6,
      unit: 'but.',
    });

    expect(() =>
      itemService.addItem(list.id, sharedUser, { name: 'Chipsy', quantity: 1, unit: 'opak.' })
    ).toThrow(/właściciel/);
    expect(() =>
      itemService.updateItem(list.id, item.id, sharedUser, { quantity: 10 })
    ).toThrow(/właściciel/);
    expect(() => itemService.deleteItem(list.id, item.id, sharedUser)).toThrow(/właściciel/);
  });

  test('can unshare a list and removes access for that user', () => {
    const list = listService.createList(owner, {
      title: 'Tymczasowo wspólna',
      plannedDate: '2026-12-28',
    });
    listService.shareList(list.id, owner, sharedUser.email);
    listService.unshareList(list.id, owner, sharedUser.id);

    expect(() => listService.getListDetails(list.id, sharedUser.id)).toThrow(/Brak dostępu/);
  });
});
