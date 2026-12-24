const fs = require('fs');
const bcrypt = require('bcryptjs');
const { DB_PATH } = require('./src/config');
const { createDatabase } = require('./src/db/database');

async function seed() {
  const force = process.argv.includes('--force');
  if (force && fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
  }

  const db = await createDatabase(DB_PATH);
  const existingUsers = db.get('SELECT COUNT(*) AS cnt FROM users');
  if (Number(existingUsers.cnt) > 0 && !force) {
    console.log('Baza danych zawiera już użytkowników. Użyj --force, aby utworzyć ją od nowa.');
    db.close();
    return;
  }

  const now = new Date().toISOString();
  const kacperHash = bcrypt.hashSync('Haslo123!', 10);
  const annaHash = bcrypt.hashSync('Haslo123!', 10);

  const kacper = db.run(
    'INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
    ['Kacper Drożdż', 'kacper@example.com', kacperHash, now]
  );
  const anna = db.run(
    'INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
    ['Anna Nowak', 'anna@example.com', annaHash, now]
  );

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

  const weekendList = db.run(
    `INSERT INTO shopping_lists (owner_id, title, planned_date, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      kacper.lastID,
      'Zakupy na weekend',
      tomorrow,
      'Wspólna lista produktów spożywczych do kupienia w sobotę.',
      now,
      now,
    ]
  );

  db.run('INSERT INTO list_shares (list_id, user_id, shared_at) VALUES (?, ?, ?)', [
    weekendList.lastID,
    anna.lastID,
    now,
  ]);

  const items = [
    ['Chleb', 1, 'szt.', 0],
    ['Mleko', 2, 'l', 0],
    ['Ser', 250, 'g', 1],
    ['Woda', 6, 'but.', 0],
    ['Jabłka', 1.5, 'kg', 0],
  ];
  for (const [name, quantity, unit, purchased] of items) {
    db.run(
      `INSERT INTO list_items (list_id, name, quantity, unit, image_url, purchased, created_at, updated_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?, ?)`,
      [weekendList.lastID, name, quantity, unit, purchased, now, now]
    );
  }

  db.run(
    `INSERT INTO shopping_lists (owner_id, title, planned_date, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      kacper.lastID,
      'Zakupy biurowe',
      nextWeek,
      'Kawa i przekąski na przyszły tydzień.',
      now,
      now,
    ]
  );

  db.run(
    'INSERT INTO notifications (user_id, list_id, message, created_at, read) VALUES (?, ?, ?, ?, 0)',
    [
      anna.lastID,
      weekendList.lastID,
      'Kacper Drożdż udostępnił(a) listę „Zakupy na weekend”.',
      now,
    ]
  );

  db._dirty = true;
  db.flush();
  db.close();
  console.log('Utworzono dane demonstracyjne:');
  console.log('  - kacper@example.com / Haslo123! (właściciel)');
  console.log('  - anna@example.com / Haslo123! (współdzieląca)');
}

seed().catch((err) => {
  console.error('Błąd podczas inicjalizacji danych:', err);
  process.exit(1);
});
