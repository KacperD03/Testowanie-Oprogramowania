const {
  getUserRoleOnList,
  canViewList,
  canEditList,
  canDeleteList,
  canManageItems,
  canToggleItemStatus,
  canShareList,
} = require('../../src/domain/permissions');

describe('permissions - role resolution', () => {
  const list = { id: 10, owner_id: 1 };

  test('returns owner for list owner', () => {
    expect(getUserRoleOnList(list, 1, [2, 3])).toBe('owner');
  });

  test('returns shared for user present in shared list', () => {
    expect(getUserRoleOnList(list, 2, [2, 3])).toBe('shared');
  });

  test('returns none for unauthorized user or missing list/user', () => {
    expect(getUserRoleOnList(list, 99, [2, 3])).toBe('none');
    expect(getUserRoleOnList(null, 1, [])).toBe('none');
    expect(getUserRoleOnList(list, null, [2])).toBe('none');
  });
});

describe('permissions - capability matrix', () => {
  test('owner has full access', () => {
    expect(canViewList('owner')).toBe(true);
    expect(canEditList('owner')).toBe(true);
    expect(canDeleteList('owner')).toBe(true);
    expect(canManageItems('owner')).toBe(true);
    expect(canToggleItemStatus('owner')).toBe(true);
    expect(canShareList('owner')).toBe(true);
  });

  test('shared user can only view and toggle purchase status', () => {
    expect(canViewList('shared')).toBe(true);
    expect(canToggleItemStatus('shared')).toBe(true);
    expect(canEditList('shared')).toBe(false);
    expect(canDeleteList('shared')).toBe(false);
    expect(canManageItems('shared')).toBe(false);
    expect(canShareList('shared')).toBe(false);
  });

  test('unrelated user has no access', () => {
    expect(canViewList('none')).toBe(false);
    expect(canEditList('none')).toBe(false);
    expect(canDeleteList('none')).toBe(false);
    expect(canManageItems('none')).toBe(false);
    expect(canToggleItemStatus('none')).toBe(false);
    expect(canShareList('none')).toBe(false);
  });
});
