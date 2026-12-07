const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

async function main() {
  const contentTypes = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
  const root = path.resolve(__dirname, '..');
  const allowed = new Set(['/index.html', '/app.js', '/configuration.mjs', '/quote.js', '/quote-pdf.mjs', '/quote.css', '/theme.css', '/favicon.svg']);
  const server = http.createServer(async (req, res) => {
    const target = new URL(req.url, 'http://localhost').pathname;
    if (!allowed.has(target)) { res.writeHead(404).end(); return; }
    try {
      const file = await fs.readFile(path.join(root, target.slice(1)));
      res.writeHead(200, { 'Content-Type': contentTypes[path.extname(target)] }).end(file);
    } catch { res.writeHead(500).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {});
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
    await page.goto(origin + '/index.html');
    await page.getByRole('status').filter({hasText:'3D preview unavailable'}).waitFor();
    await page.locator('[data-color=sage]').click();
    await page.locator('[data-finish=gloss]').click();
    await page.locator('[data-size=medium]').click();
    await page.locator('#tagToggle').check();
    assert.equal(await page.locator('#selectedColorName').textContent(), 'Sage green');
    assert.equal(await page.locator('#totalPrice').textContent(), '₹12,998');
    const opener = page.getByRole('button', {name:'Get quotation'});
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.ok(await opener.evaluate(el => document.activeElement === el));
    await page.keyboard.press('Enter');
    await dialog.getByLabel('Full name').fill('Demo Tester');
    await dialog.getByLabel('Email address').fill('demo@example.test');
    const link = await dialog.getByRole('link', {name:'Open saved design snapshot'}).getAttribute('href');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', {name:/Download quotation PDF/}).click()
    ]);
    assert.match(download.suggestedFilename(), /^CaseCraft-Quote-.*\.pdf$/);
    const pdf = await fs.readFile(await download.path());
    assert.match(pdf.toString('latin1'), /^%PDF/);
    await page.goto(link);
    assert.equal(await page.locator('#totalPrice').textContent(), '₹12,998');
    assert.equal(await page.locator('#selectedColorName').textContent(), 'Sage green');
    assert.deepEqual(pageErrors, []);
    console.log('Mobile fallback, quote download, keyboard focus and saved design passed.');
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
