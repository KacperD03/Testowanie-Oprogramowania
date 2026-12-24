const { ALLOWED_UNITS, ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } = require('../config');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function validateEmail(email) {
  if (typeof email !== 'string') {
    return { valid: false, error: 'Adres e-mail jest wymagany.' };
  }
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return { valid: false, error: 'Adres e-mail jest wymagany.' };
  }
  if (!EMAIL_REGEX.test(normalized)) {
    return { valid: false, error: 'Podaj poprawny adres e-mail.' };
  }
  return { valid: true, value: normalized };
}

function validatePassword(password) {
  if (typeof password !== 'string' || password.length === 0) {
    return { valid: false, error: 'Hasło jest wymagane.' };
  }
  if (password.length < 6) {
    return { valid: false, error: 'Hasło musi mieć co najmniej 6 znaków.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Hasło nie może być dłuższe niż 128 znaków.' };
  }
  return { valid: true, value: password };
}

function validateRegistration({ name, email, password, confirmPassword } = {}) {
  const errors = {};

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (trimmedName.length < 2) {
    errors.name = 'Imię lub nazwa użytkownika musi mieć co najmniej 2 znaki.';
  } else if (trimmedName.length > 80) {
    errors.name = 'Imię lub nazwa użytkownika może mieć maksymalnie 80 znaków.';
  }

  const emailCheck = validateEmail(email);
  if (!emailCheck.valid) {
    errors.email = emailCheck.error;
  }

  const passwordCheck = validatePassword(password);
  if (!passwordCheck.valid) {
    errors.password = passwordCheck.error;
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Hasła nie są identyczne.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      name: trimmedName,
      email: emailCheck.value || '',
      password: passwordCheck.value || '',
    },
  };
}

function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function validateListInput({ title, plannedDate, description } = {}) {
  const errors = {};

  const trimmedTitle = typeof title === 'string' ? title.trim() : '';
  if (!trimmedTitle) {
    errors.title = 'Nazwa listy jest wymagana.';
  } else if (trimmedTitle.length > 120) {
    errors.title = 'Nazwa listy może mieć maksymalnie 120 znaków.';
  }

  const dateValue = typeof plannedDate === 'string' ? plannedDate.trim() : '';
  if (!dateValue || !isValidIsoDate(dateValue)) {
    errors.plannedDate = 'Podaj poprawną sugerowaną datę zakupu (RRRR-MM-DD).';
  }

  const trimmedDesc = typeof description === 'string' ? description.trim() : '';
  if (trimmedDesc.length > 500) {
    errors.description = 'Opis może mieć maksymalnie 500 znaków.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      title: trimmedTitle,
      plannedDate: dateValue,
      description: trimmedDesc,
    },
  };
}

function validateItemInput({ name, quantity, unit } = {}) {
  const errors = {};

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName) {
    errors.name = 'Nazwa produktu jest wymagana.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Nazwa produktu może mieć maksymalnie 100 znaków.';
  }

  const numericQty = Number(quantity);
  if (
    quantity === '' ||
    quantity === null ||
    quantity === undefined ||
    Number.isNaN(numericQty) ||
    !Number.isFinite(numericQty)
  ) {
    errors.quantity = 'Ilość musi być poprawną liczbą.';
  } else if (numericQty <= 0) {
    errors.quantity = 'Ilość musi być większa od zera.';
  } else if (numericQty > 10000) {
    errors.quantity = 'Ilość nie może przekraczać 10000.';
  }

  const trimmedUnit = typeof unit === 'string' ? unit.trim() : '';
  if (!ALLOWED_UNITS.includes(trimmedUnit)) {
    errors.unit = `Wybierz poprawną jednostkę (${ALLOWED_UNITS.join(', ')}).`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      name: trimmedName,
      quantity: numericQty,
      unit: trimmedUnit,
    },
  };
}

function validateImageFile(file) {
  if (!file) {
    return { valid: true };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    return {
      valid: false,
      error: 'Dozwolone są wyłącznie obrazy JPEG, PNG, WEBP lub GIF.',
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Rozmiar zdjęcia nie może przekraczać 2 MB.',
    };
  }
  return { valid: true };
}

module.exports = {
  validateEmail,
  validatePassword,
  validateRegistration,
  isValidIsoDate,
  validateListInput,
  validateItemInput,
  validateImageFile,
};
