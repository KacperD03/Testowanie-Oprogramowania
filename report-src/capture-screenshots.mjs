import http from 'http';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { chromium } = require('../app/e2e/node_modules/@playwright/test');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT_DIR = path.join(ROOT, 'report-src', 'screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
};

function startStaticServer(baseDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || '/').split('?')[0];
      let filePath = path.join(baseDir, reqUrl === '/' ? 'index.html' : reqUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.statusCode = 404;
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function capturePanel(page, panelSelector, bodySelector, outFile) {
  await page.evaluate((bSel) => {
    if (window.$ && window.$(bSel).length) {
      window.$(bSel).collapse('show');
    }
  }, bodySelector);

  const panel = page.locator(`${panelSelector} .panel`).first();
  await panel.waitFor({ state: 'visible', timeout: 15000 });
  await panel.scrollIntoViewIfNeeded();

  // Wait for Flot canvas inside panel to render with real height
  await page
    .waitForFunction(
      (pSel) => {
        const canvas = document.querySelector(`${pSel} canvas.flot-base`);
        return canvas && canvas.height > 100 && canvas.width > 200;
      },
      panelSelector,
      { timeout: 15000 }
    )
    .catch(() => {});

  await page.waitForTimeout(1000);
  await panel.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await panel.screenshot({ path: outFile });
  const size = fs.statSync(outFile).size;
  console.log(`Saved ${path.basename(outFile)} (${(size / 1024).toFixed(1)} KB)`);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 1000 },
      deviceScaleFactor: 2,
    });

    // 1. Coverage summary banner (clean, without help text or filter input)
    const coveragePath = path.join(ROOT, 'Raport_z_Testowania', 'coverage', 'index.html');
    await page.goto(`file://${coveragePath}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      document.querySelectorAll('p.quiet').forEach((el) => {
        el.style.display = 'none';
      });
      const input = document.getElementById('fileSearch');
      if (input && input.parentElement && !input.parentElement.classList.contains('pad1')) {
        input.parentElement.style.display = 'none';
      }
      const h1 = document.querySelector('.pad1 h1');
      if (h1) h1.style.marginTop = '0';
    });
    const covBox = page.locator('.pad1').first();
    await covBox.screenshot({ path: path.join(OUT_DIR, 'coverage.png') });
    console.log('Saved coverage.png');

    // 2. JMeter HTML charts served over local HTTP
    const jmeterDir = path.join(ROOT, 'Raport_z_Testowania', 'performance-tests', 'html');
    const { server, baseUrl } = await startStaticServer(jmeterDir);
    try {
      await page.goto(`${baseUrl}/content/pages/OverTime.html`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      await capturePanel(
        page,
        '#responseTimesOverTime',
        '#bodyResponseTimesOverTime',
        path.join(OUT_DIR, 'perf-response-times.png')
      );
      await capturePanel(
        page,
        '#bytesThroughputOverTime',
        '#bodyBytesThroughputOverTime',
        path.join(OUT_DIR, 'perf-bytes-throughput.png')
      );
      await capturePanel(
        page,
        '#latenciesOverTime',
        '#bodyLatenciesOverTime',
        path.join(OUT_DIR, 'perf-latencies.png')
      );

      await page.goto(`${baseUrl}/content/pages/Throughput.html`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      await capturePanel(
        page,
        '#codesPerSecond',
        '#bodyCodesPerSecond',
        path.join(OUT_DIR, 'perf-codes-per-sec.png')
      );
      await capturePanel(
        page,
        '#transactionsPerSecond',
        '#bodyTransactionsPerSecond',
        path.join(OUT_DIR, 'perf-transactions-per-sec.png')
      );

      await page.goto(`${baseUrl}/content/pages/ResponseTimes.html`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1200);
      await capturePanel(
        page,
        '#responseTimeDistribution',
        '#bodyResponseTimeDistribution',
        path.join(OUT_DIR, 'perf-response-dist.png')
      );
    } finally {
      server.close();
    }

    // 3. ZAP report summary
    const zapFile = path.join(
      ROOT,
      'Raport_z_Testowania',
      'security-tests',
      'ZAP-FULL-SCAN.html'
    );
    await page.setViewportSize({ width: 1100, height: 1200 });
    await page.goto(`file://${zapFile}`, { waitUntil: 'networkidle' });
    const clip = await page.evaluate(() => {
      const tables = Array.from(document.querySelectorAll('table'));
      const summaryTable = tables.find(
        (t) => t.innerText.includes('Risk Level') && t.innerText.includes('Number of Instances')
      );
      const target = summaryTable || tables[1] || tables[0];
      const rect = target.getBoundingClientRect();
      return {
        x: 0,
        y: 0,
        width: 1100,
        height: Math.min(Math.ceil(rect.bottom + 24), 1200),
      };
    });
    await page.screenshot({ path: path.join(OUT_DIR, 'zap-summary.png'), clip });
    console.log('Saved zap-summary.png', clip);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
