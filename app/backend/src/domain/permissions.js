function getUserRoleOnList(list, userId, sharedUserIds = []) {
  if (!list || userId === null || userId === undefined) {
    return 'none';
  }
  if (Number(list.owner_id) === Number(userId)) {
    return 'owner';
  }
  const isShared = sharedUserIds.some((id) => Number(id) === Number(userId));
  return isShared ? 'shared' : 'none';
}

function canViewList(role) {
  return role === 'owner' || role === 'shared';
}

function canEditList(role) {
  return role === 'owner';
}

function canDeleteList(role) {
  return role === 'owner';
}

function canManageItems(role) {
  return role === 'owner';
}

function canToggleItemStatus(role) {
  return role === 'owner' || role === 'shared';
}

function canShareList(role) {
  return role === 'owner';
}

module.exports = {
  getUserRoleOnList,
  canViewList,
  canEditList,
  canDeleteList,
  canManageItems,
  canToggleItemStatus,
  canShareList,
};
