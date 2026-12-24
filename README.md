# Testowanie Oprogramowania – Lista Zakupów

Projekt zaliczeniowy i raport końcowy z testów dla przedmiotu **Testowanie Oprogramowania** (AGH).  
Autor: **Kacper Drożdż**

## Zawartość repozytorium

- `app/` – aplikacja webowa **Lista Zakupów**:
  - `app/backend/` – REST API (Node.js, Express 4), baza SQLite (`sql.js`), autoryzacja JWT + `bcryptjs`, upload zdjęć (`multer`), powiadomienia w czasie rzeczywistym (`socket.io`).
  - `app/frontend/` – SPA w React 18 + Vite 6 + React Router 6 + `socket.io-client`.
  - `app/e2e/` – testy systemowe (E2E) w Playwright (`TC1`–`TC11`).
- `Raport_z_Testowania/` – kompletny raport i artefakty testów:
  - `RaportKońcowy.pdf` – główny raport końcowy (19 stron).
  - `coverage/` – zbiorczy raport pokrycia kodu testami (HTML).
  - `performance-tests/` – plan JMeter (`shopping-list-load.jmx`), surowe wyniki (`results.jtl`), log (`jmeter.log`) oraz raport HTML (`html/`).
  - `security-tests/` – raporty HTML ze skanów OWASP ZAP (`ZAP-BASELINE-SCAN.html`, `ZAP-FULL-SCAN.html`).
- `Raport_z_Testowania_Kacper_Drozdz.zip` – spakowana paczka `Raport_z_Testowania/` gotowa do oddania na UPEL.
- `report-src/` – źródło HTML oraz skrypty Playwright do generowania zrzutów wykresów i PDF.

## Uruchomienie aplikacji lokalnie

Wymagania: Node.js (>= 18) i `npm`.

```bash
# 1. Instalacja zależności
npm --prefix app/backend install
npm --prefix app/frontend install

# 2. Zbudowanie frontendu
npm --prefix app run build

# 3. Utworzenie danych demonstracyjnych (opcjonalnie)
npm --prefix app run seed

# 4. Uruchomienie serwera (backend + zbudowany frontend na jednym porcie)
npm --prefix app start
```

Aplikacja będzie dostępna pod adresem `http://localhost:3001`.

Konta demonstracyjne (po uruchomieniu `seed`):
- `kacper@example.com` / `Haslo123!` (właściciel list)
- `anna@example.com` / `Haslo123!` (użytkowniczka współdzieląca listę „Zakupy na weekend”)

## Uruchomienie testów

### Testy jednostkowe i integracyjne (Jest, Supertest, React Testing Library)

```bash
npm --prefix app test
npm --prefix app run test:coverage
```

Ostatni wynik: **58/58 testów zaliczonych** (backend 42/42, frontend 16/16), łączne pokrycie: **84,64% Statements, 71,37% Branches, 84,17% Functions, 85,01% Lines**.

### Testy systemowe E2E (Playwright)

```bash
npm --prefix app/e2e install
npm --prefix app/e2e test
```

Ostatni wynik: **11/11 testów zaliczonych (`TC1`–`TC11`)**.

### Testy wydajnościowe (Apache JMeter 5.6.3)

```bash
DB_PATH=/tmp/perf-shopping.db node app/backend/seed.js --force
PORT=3001 DB_PATH=/tmp/perf-shopping.db node app/backend/src/server.js

# w drugim terminalu (po usunięciu istniejącego katalogu html/)
jmeter -n -t Raport_z_Testowania/performance-tests/shopping-list-load.jmx \
  -l Raport_z_Testowania/performance-tests/results.jtl \
  -j Raport_z_Testowania/performance-tests/jmeter.log \
  -e -o Raport_z_Testowania/performance-tests/html \
  -Jjmeter.reportgenerator.overall_granularity=5000
```

Ostatni wynik: **4 809 próbek, 0,00% błędów, średnio 265,6 ms, mediana 221,0 ms, 53,55 żąd./s**.

### Testy bezpieczeństwa (OWASP ZAP)

```bash
docker run --rm --network host -v "$(pwd)/Raport_z_Testowania/security-tests:/zap/wrk:rw" \
  ghcr.io/zaproxy/zaproxy:stable zap-full-scan.py -t http://127.0.0.1:3001 -j -m 2 -r ZAP-FULL-SCAN.html -I
```

Ostatni wynik: **0 błędów High/Critical (109 reguł PASS)**, 3 ostrzeżenia Medium i 2 Low (konfiguracja nagłówków HTTP i CORS).
