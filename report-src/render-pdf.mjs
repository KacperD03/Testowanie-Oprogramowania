import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { chromium } = require('../app/e2e/node_modules/@playwright/test');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HTML_PATH = path.join(ROOT, 'report-src', 'report.html');
const PDF_PATH = path.join(ROOT, 'Raport_z_Testowania', 'RaportKońcowy.pdf');

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage();
    await page.goto(`file://${HTML_PATH}`, { waitUntil: 'networkidle' });
    await page.pdf({
      path: PDF_PATH,
      format: 'A4',
      printBackground: true,
      margin: {
        top: '18mm',
        right: '16mm',
        bottom: '18mm',
        left: '16mm',
      },
      displayHeaderFooter: true,
      headerTemplate: '<div></div>',
      footerTemplate:
        '<div style="width:100%; font-family: Liberation Sans, Arial, sans-serif; font-size: 9px; color: #666; padding: 0 16mm; display: flex; justify-content: space-between;"><span>Testowanie Oprogramowania – Raport z testów (Kacper Drożdż)</span><span>Strona <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    });
    const size = fs.statSync(PDF_PATH).size;
    console.log(`Generated ${PDF_PATH} (${(size / 1024).toFixed(1)} KB)`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
