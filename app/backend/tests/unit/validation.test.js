const {
  validateEmail,
  validatePassword,
  validateRegistration,
  isValidIsoDate,
  validateListInput,
  validateItemInput,
  validateImageFile,
} = require('../../src/domain/validation');
const { MAX_IMAGE_SIZE_BYTES } = require('../../src/config');

describe('validation - email', () => {
  test('accepts and normalizes valid email', () => {
    expect(validateEmail('  Kacper.Drozdz@Example.COM ')).toEqual({
      valid: true,
      value: 'kacper.drozdz@example.com',
    });
  });

  test.each(['', '   ', 'bezmalpy.pl', 'a@b', 'a@b.c', 'jan kowalski@test.pl', null, 123])(
    'rejects invalid email: %p',
    (email) => {
      expect(validateEmail(email).valid).toBe(false);
    }
  );
});

describe('validation - password', () => {
  test('accepts password with exact boundary length 6', () => {
    expect(validatePassword('123456').valid).toBe(true);
  });

  test('rejects password with length 5 (boundary - 1)', () => {
    const res = validatePassword('12345');
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/6 znaków/);
  });

  test('rejects empty and overly long passwords', () => {
    expect(validatePassword('').valid).toBe(false);
    expect(validatePassword(null).valid).toBe(false);
    expect(validatePassword('a'.repeat(129)).valid).toBe(false);
  });
});

describe('validation - registration', () => {
  test('accepts complete valid registration payload', () => {
    const res = validateRegistration({
      name: 'Kacper Drożdż',
      email: 'kacper@example.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual({});
  });

  test('rejects short name, invalid email, short password, and mismatched confirmPassword', () => {
    const res = validateRegistration({
      name: 'A',
      email: 'bad-email',
      password: '123',
      confirmPassword: '456',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.name).toBeDefined();
    expect(res.errors.email).toBeDefined();
    expect(res.errors.password).toBeDefined();
    expect(res.errors.confirmPassword).toBeDefined();
  });

  test('rejects overly long name', () => {
    const res = validateRegistration({
      name: 'A'.repeat(81),
      email: 'ok@example.com',
      password: 'Password1!',
      confirmPassword: 'Password1!',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.name).toBeDefined();
  });
});

describe('validation - dates and lists', () => {
  test('validates ISO dates accurately including calendar boundaries', () => {
    expect(isValidIsoDate('2026-12-24')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('24-12-2026')).toBe(false);
    expect(isValidIsoDate(null)).toBe(false);
  });

  test('accepts valid shopping list input', () => {
    const res = validateListInput({
      title: 'Zakupy na sobotę',
      plannedDate: '2026-12-28',
      description: 'Lista spożywcza',
    });
    expect(res.valid).toBe(true);
    expect(res.data.title).toBe('Zakupy na sobotę');
  });

  test('rejects empty title, too long title, invalid date, too long description', () => {
    const res = validateListInput({
      title: '   ',
      plannedDate: '2026-02-30',
      description: 'x'.repeat(501),
    });
    expect(res.valid).toBe(false);
    expect(res.errors.title).toBeDefined();
    expect(res.errors.plannedDate).toBeDefined();
    expect(res.errors.description).toBeDefined();

    const longTitle = validateListInput({
      title: 'T'.repeat(121),
      plannedDate: '2026-12-28',
    });
    expect(longTitle.valid).toBe(false);
    expect(longTitle.errors.title).toBeDefined();
  });
});

describe('validation - items', () => {
  test('accepts valid integer and decimal quantities with allowed units', () => {
    expect(validateItemInput({ name: 'Mleko', quantity: 2, unit: 'l' }).valid).toBe(true);
    expect(validateItemInput({ name: 'Jabłka', quantity: '1.5', unit: 'kg' }).valid).toBe(true);
    expect(validateItemInput({ name: 'Chleb', quantity: 10000, unit: 'g' }).valid).toBe(true);
  });

  test('rejects empty name, too long name, zero/negative/NaN/too large quantity, invalid unit', () => {
    expect(validateItemInput({ name: '', quantity: 1, unit: 'szt.' }).valid).toBe(false);
    expect(validateItemInput({ name: 'x'.repeat(101), quantity: 1, unit: 'szt.' }).valid).toBe(false);
    expect(validateItemInput({ name: 'Chleb', quantity: 0, unit: 'szt.' }).valid).toBe(false);
    expect(validateItemInput({ name: 'Chleb', quantity: -2, unit: 'szt.' }).valid).toBe(false);
    expect(validateItemInput({ name: 'Chleb', quantity: '', unit: 'szt.' }).valid).toBe(false);
    expect(validateItemInput({ name: 'Chleb', quantity: 10001, unit: 'szt.' }).valid).toBe(false);
    expect(validateItemInput({ name: 'Chleb', quantity: 1, unit: 'tuzin' }).valid).toBe(false);
  });
});

describe('validation - image files', () => {
  test('allows missing file and valid image within 2 MB', () => {
    expect(validateImageFile(null).valid).toBe(true);
    expect(validateImageFile({ mimetype: 'image/png', size: MAX_IMAGE_SIZE_BYTES }).valid).toBe(true);
    expect(validateImageFile({ mimetype: 'image/jpeg', size: 12000 }).valid).toBe(true);
  });

  test('rejects unsupported MIME types and oversized files', () => {
    expect(validateImageFile({ mimetype: 'text/plain', size: 100 }).valid).toBe(false);
    expect(validateImageFile({ mimetype: 'application/pdf', size: 100 }).valid).toBe(false);
    expect(
      validateImageFile({ mimetype: 'image/png', size: MAX_IMAGE_SIZE_BYTES + 1 }).valid
    ).toBe(false);
  });
});
