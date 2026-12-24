const { test, expect } = require('@playwright/test');

// Minimal valid 1x1 PNG image buffer
const TINY_PNG = Buffer.from(
  '89504e470d0a1a0a0000000d4948445200000001000000010802000000907753de0000000c4944415408d763f8ffff3f0005fe02fea7d646b90000000049454e44ae426082',
  'hex'
);

async function registerViaUI(page, { name, email, password }) {
  await page.goto('/login');
  await page.getByTestId('tab-register').click();
  await page.getByTestId('register-name').fill(name);
  await page.getByTestId('register-email').fill(email);
  await page.getByTestId('register-password').fill(password);
  await page.getByTestId('register-confirm-password').fill(password);
  await page.getByTestId('register-submit').click();
  await expect(page.getByTestId('header-user-email')).toHaveText(email);
}

async function loginViaUI(page, { email, password }) {
  await page.goto('/login');
  await page.getByTestId('login-email').fill(email);
  await page.getByTestId('login-password').fill(password);
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('header-user-email')).toHaveText(email);
}

test.describe('Testy systemowe aplikacji Lista Zakupów', () => {
  const unique = Date.now();
  const owner = {
    name: 'Kacper Drożdż',
    email: `kacper.e2e.${unique}@example.com`,
    password: 'Password123!',
  };
  const shared = {
    name: 'Anna Nowak',
    email: `anna.e2e.${unique}@example.com`,
    password: 'Password123!',
  };

  test('TC1: Przekierowanie niezalogowanego użytkownika i wyświetlenie strony logowania', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('auth-heading')).toHaveText('Lista Zakupów');
    await expect(page.getByTestId('login-form')).toBeVisible();
  });

  test('TC2: Rejestracja nowego użytkownika w systemie', async ({ page }) => {
    await registerViaUI(page, owner);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId('header-user-email')).toHaveText(owner.email);
  });

  test('TC3: Odrzucenie rejestracji z niepoprawnymi danymi (krótkie hasło i zajęty e-mail)', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByTestId('tab-register').click();

    await page.getByTestId('register-name').fill('Test User');
    await page.getByTestId('register-email').fill('shortpass@example.com');
    await page.getByTestId('register-password').fill('12345');
    await page.getByTestId('register-confirm-password').fill('12345');
    await page.getByTestId('register-submit').click();
    await expect(page.getByTestId('auth-error')).toContainText('6 znaków');

    await page.getByTestId('register-email').fill(owner.email);
    await page.getByTestId('register-password').fill('Password123!');
    await page.getByTestId('register-confirm-password').fill('Password123!');
    await page.getByTestId('register-submit').click();
    await expect(page.getByTestId('auth-error')).toContainText('już istnieje');
  });

  test('TC4: Logowanie i wylogowywanie użytkownika', async ({ page }) => {
    await loginViaUI(page, owner);
    await page.getByTestId('logout-button').click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('login-form')).toBeVisible();
  });

  test('TC5: Odrzucenie logowania nieznanego użytkownika i błędnego hasła', async ({ page }) => {
    await page.goto('/login');
    await page.getByTestId('login-email').fill('nieistnieje@example.com');
    await page.getByTestId('login-password').fill('LosoweHaslo1!');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('auth-error')).toContainText('Nieprawidłowy e-mail lub hasło');

    await page.getByTestId('login-email').fill(owner.email);
    await page.getByTestId('login-password').fill('ZleHaslo123');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('auth-error')).toContainText('Nieprawidłowy e-mail lub hasło');
  });

  test('TC6: Pełny CRUD listy zakupów (utworzenie, edycja nazwy i daty, usunięcie)', async ({
    page,
  }) => {
    await loginViaUI(page, owner);

    await page.getByTestId('list-title-input').fill('Zakupy testowe');
    await page.getByTestId('list-date-input').fill('2026-12-30');
    await page.getByTestId('list-desc-input').fill('Opis testowej listy');
    await page.getByTestId('list-submit').click();

    const createdCard = page.locator('.list-card', { hasText: 'Zakupy testowe' });
    await expect(createdCard).toBeVisible();

    await createdCard.getByRole('button', { name: 'Edytuj' }).click();
    await page.getByTestId('list-title-input').fill('Zakupy zmienione');
    await page.getByTestId('list-date-input').fill('2027-01-05');
    await page.getByTestId('list-submit').click();

    const editedCard = page.locator('.list-card', { hasText: 'Zakupy zmienione' });
    await expect(editedCard).toBeVisible();
    await expect(editedCard).toContainText('5 stycznia 2027');

    page.once('dialog', (dialog) => dialog.accept());
    await editedCard.getByRole('button', { name: 'Usuń' }).click();
    await expect(page.locator('.list-card', { hasText: 'Zakupy zmienione' })).toHaveCount(0);
  });

  test('TC7: Dodawanie produktów – popularna pozycja, własny produkt, gramatura i zdjęcie', async ({
    page,
  }) => {
    await loginViaUI(page, owner);

    await page.getByTestId('list-title-input').fill('Zakupy ze zdjęciem');
    await page.getByTestId('list-date-input').fill('2026-12-29');
    await page.getByTestId('list-submit').click();

    const card = page.locator('.list-card', { hasText: 'Zakupy ze zdjęciem' });
    await card.getByRole('link', { name: 'Otwórz' }).click();
    await expect(page.getByTestId('detail-list-title')).toHaveText('Zakupy ze zdjęciem');

    // Popular product chip
    await page.getByTestId('popular-chip-Chleb').click();
    await page.getByTestId('item-quantity-input').fill('2');
    await page.getByTestId('item-unit-select').selectOption('szt.');
    await page.getByTestId('add-item-submit').click();
    await expect(page.getByTestId('items-list')).toContainText('Chleb');
    await expect(page.getByTestId('items-list')).toContainText('2 szt.');

    // Custom product with image upload
    await page.getByTestId('item-name-input').fill('Oliwa z oliwek');
    await page.getByTestId('item-quantity-input').fill('500');
    await page.getByTestId('item-unit-select').selectOption('ml');
    await page.getByTestId('item-image-input').setInputFiles({
      name: 'oliwa.png',
      mimeType: 'image/png',
      buffer: TINY_PNG,
    });
    await page.getByTestId('add-item-submit').click();

    const oilRow = page.locator('.item-row', { hasText: 'Oliwa z oliwek' });
    await expect(oilRow).toBeVisible();
    await expect(oilRow).toContainText('500 ml');
    await expect(oilRow.locator('img.item-thumb')).toBeVisible();
  });

  test('TC8: Oznaczanie zakupu (przekreślenie), edycja oraz usunięcie produktu przez właściciela', async ({
    page,
  }) => {
    await loginViaUI(page, owner);
    const card = page.locator('.list-card', { hasText: 'Zakupy ze zdjęciem' });
    await card.getByRole('link', { name: 'Otwórz' }).click();

    const chlebRow = page.locator('.item-row', { hasText: 'Chleb' });
    await chlebRow.locator('input[type="checkbox"]').click();
    await expect(chlebRow).toHaveAttribute('data-purchased', 'true');
    await expect(chlebRow.locator('.item-name')).toHaveCSS('text-decoration-line', 'line-through');

    await chlebRow.getByRole('button', { name: 'Edytuj' }).click();
    const editForm = page.locator('li.item-row form');
    await editForm.getByLabel('Ilość').fill('4');
    await editForm.getByRole('button', { name: 'Zapisz' }).click();
    await expect(page.locator('.item-row', { hasText: 'Chleb' })).toContainText('4 szt.');

    await page
      .locator('.item-row', { hasText: 'Oliwa z oliwek' })
      .getByRole('button', { name: 'Usuń' })
      .click();
    await expect(page.locator('.item-row', { hasText: 'Oliwa z oliwek' })).toHaveCount(0);
  });

  test('TC9: Współdzielenie listy i natychmiastowe powiadomienie właściciela w czasie rzeczywistym', async ({
    browser,
  }) => {
    const sharedCtx = await browser.newContext();
    const sharedPage = await sharedCtx.newPage();
    await registerViaUI(sharedPage, shared);

    const ownerCtx = await browser.newContext();
    const ownerPage = await ownerCtx.newPage();
    await loginViaUI(ownerPage, owner);

    const card = ownerPage.locator('.list-card', { hasText: 'Zakupy ze zdjęciem' });
    await card.getByRole('link', { name: 'Otwórz' }).click();

    await ownerPage.getByTestId('open-share-modal').click();
    await ownerPage.getByTestId('share-email-input').fill(shared.email);
    await ownerPage.getByTestId('share-submit').click();
    await expect(ownerPage.getByTestId('share-modal')).toContainText(shared.email);
    await ownerPage.getByTestId('share-modal').getByRole('button', { name: 'Zamknij' }).click();

    // Shared user opens the shared list and toggles item status
    await sharedPage.reload();
    const sharedCard = sharedPage.getByTestId('shared-lists').locator('.list-card', {
      hasText: 'Zakupy ze zdjęciem',
    });
    await expect(sharedCard).toBeVisible();
    await sharedCard.getByRole('link', { name: 'Otwórz' }).click();

    const chlebRow = sharedPage.locator('.item-row', { hasText: 'Chleb' });
    await chlebRow.locator('input[type="checkbox"]').click();
    await expect(chlebRow).toHaveAttribute('data-purchased', 'false');

    // Owner immediately receives real-time toast and live state update without page refresh
    await expect(ownerPage.getByTestId('notification-toast')).toContainText('Anna Nowak', {
      timeout: 5000,
    });
    await expect(ownerPage.locator('.item-row', { hasText: 'Chleb' })).toHaveAttribute(
      'data-purchased',
      'false'
    );

    await ownerCtx.close();
    await sharedCtx.close();
  });

  test('TC10: Blokada dodawania, edycji i usuwania produktów przez użytkownika współdzielącego', async ({
    page,
    request,
  }) => {
    await loginViaUI(page, shared);
    const sharedCard = page.getByTestId('shared-lists').locator('.list-card', {
      hasText: 'Zakupy ze zdjęciem',
    });
    await sharedCard.getByRole('link', { name: 'Otwórz' }).click();

    // UI enforces read-only item structure
    await expect(page.getByTestId('shared-user-notice')).toBeVisible();
    await expect(page.getByTestId('add-item-form')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Edytuj' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Usuń' })).toHaveCount(0);

    // Backend API also enforces 403 Forbidden
    const currentUrl = page.url();
    const listId = currentUrl.split('/').pop();
    const loginRes = await request.post('/api/auth/login', {
      data: { email: shared.email, password: shared.password },
    });
    const { token } = await loginRes.json();

    const addRes = await request.post(`/api/lists/${listId}/items`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { name: 'Zakazany produkt', quantity: 1, unit: 'szt.' },
    });
    expect(addRes.status()).toBe(403);
  });

  test('TC11: Walidacja formularza dodawania produktu – pusta nazwa i niepoprawna ilość', async ({
    page,
  }) => {
    await loginViaUI(page, owner);
    const card = page.locator('.list-card', { hasText: 'Zakupy ze zdjęciem' });
    await card.getByRole('link', { name: 'Otwórz' }).click();

    await page.getByTestId('add-item-submit').click();
    await expect(page.getByTestId('item-form-error')).toContainText('Nazwa produktu jest wymagana');

    await page.getByTestId('item-name-input').fill('Masło');
    await page.getByTestId('item-quantity-input').fill('0');
    await page.getByTestId('add-item-submit').click();
    await expect(page.getByTestId('item-form-error')).toContainText('większa od zera');
  });
});
