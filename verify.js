// Playwright verification – Squiggly end-to-end flows
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const SS_DIR = path.join(__dirname, 'verify-screenshots');
fs.mkdirSync(SS_DIR, { recursive: true });
let idx = 0;
const ss = async (page, name) => {
  const p = path.join(SS_DIR, `${String(++idx).padStart(2,'0')}-${name}.png`);
  await page.screenshot({ path: p });
  console.log(`  📸 ${path.basename(p)}`);
};

// Poll until location.pathname matches, or throw
const waitPath = async (page, expected, ms = 10000) => {
  const t = Date.now();
  while (Date.now() - t < ms) {
    const cur = await page.evaluate(() => location.pathname);
    if (cur === expected || cur.startsWith(expected + '/')) return;
    await page.waitForTimeout(200);
  }
  const cur = await page.evaluate(() => location.pathname);
  if (cur !== expected) throw new Error(`waitPath: expected ${expected}, got ${cur}`);
};

// Click a sidebar nav link by label text (avoids ambiguity with "View all" etc)
const nav = (page, label) => page.locator('aside nav').getByRole('link', { name: label });

// Fill an Input component by its label text
const fillLabel = async (page, label, value) => {
  const container = page.locator('div').filter({ hasText: new RegExp(`^${label}$`) }).last();
  await container.locator('input').fill(value);
};

async function run() {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  const consoleErrors = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => consoleErrors.push(`PAGE ERROR: ${e.message}`));

  const DASH  = 'http://localhost:5173';
  const API   = 'http://localhost:3001';
  const TS    = Date.now();
  const EMAIL = `v${TS}@sq.dev`;
  const PASS  = 'pass1234';
  const STORE = `Verify ${TS}`;

  const results = [];
  const pass = (msg) => { results.push(`✅ ${msg}`); console.log(`✅ ${msg}`); };
  const fail = (msg) => { results.push(`❌ ${msg}`); console.log(`❌ ${msg}`); };

  try {
    // ── 1: Unauthenticated → /login ─────────────────────────────────────
    console.log('\n── 1: Auth redirect ──');
    await page.goto(DASH, { waitUntil: 'domcontentloaded' });
    await waitPath(page, '/login');
    await ss(page, 'login-page');
    pass('/ → /login redirect works');
    const loginHeading = await page.locator('text=Welcome back').isVisible();
    if (loginHeading) pass('Login page renders correctly');
    else fail('Login page missing heading');

    // ── 2: Register ──────────────────────────────────────────────────────
    console.log('\n── 2: Register new merchant ──');
    await page.goto(`${DASH}/register`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    const inputs = page.locator('input');
    await inputs.nth(0).fill('Verify Merchant');
    await inputs.nth(1).fill(EMAIL);
    await inputs.nth(2).fill(PASS);
    await inputs.nth(3).fill(STORE);
    await page.waitForTimeout(400);
    await ss(page, 'register-filled');

    await page.locator('button[type="submit"]').click();
    await waitPath(page, '/', 12000);   // registration + DB write can be slow
    await page.waitForLoadState('networkidle');
    await ss(page, 'dashboard-after-register');
    pass('Register → dashboard');

    const h1 = await page.locator('h1').first().textContent().catch(() => '');
    if (h1.includes('Dashboard')) pass(`Dashboard h1 = "${h1}"`);
    else fail(`Dashboard h1 = "${h1}"`);

    const storeName = await page.locator('aside').locator(`text=${STORE}`).isVisible();
    if (storeName) pass('Store name visible in sidebar');
    else fail('Store name missing from sidebar');

    // ── 3: Add product ───────────────────────────────────────────────────
    console.log('\n── 3: Add product ──');
    await nav(page, 'Products').click();
    await waitPath(page, '/products');
    await page.waitForLoadState('networkidle');
    await ss(page, 'products-empty');
    pass('Products page loads');

    await page.getByRole('button', { name: /add product/i }).first().click();
    await page.waitForTimeout(500);

    // Fill the modal using label-scoped containers
    await fillLabel(page, 'Product name', 'Verify T-Shirt');
    // Price is the first number input in the modal
    const priceInput = page.locator('dialog input[type=number], [role=dialog] input[type=number]');
    await page.locator('input[type="number"]').first().fill('599');
    // Stock — 3rd number input (price, comparePrice, stock)
    await page.locator('input[type="number"]').nth(2).fill('30');
    await ss(page, 'product-form');

    // Submit the form (the modal "Add product" button)
    await page.locator('[role=dialog] button[type=submit], .modal button[type=submit]').click()
      .catch(() => page.getByRole('button', { name: /^Add product$/ }).last().click());
    await page.waitForTimeout(2500);
    await page.waitForLoadState('networkidle');
    await ss(page, 'product-created');

    const productRow = await page.locator('text=Verify T-Shirt').first().isVisible().catch(() => false);
    if (productRow) pass('"Verify T-Shirt" in products list');
    else fail('"Verify T-Shirt" not found in list');

    // ── 4: Create buy link ───────────────────────────────────────────────
    console.log('\n── 4: Buy links ──');
    await nav(page, 'Buy Links').click();
    await waitPath(page, '/buy-links');
    await page.waitForLoadState('networkidle');
    await ss(page, 'buy-links-empty');
    pass('Buy Links page loads');

    await page.getByRole('button', { name: /create link/i }).click();
    await page.waitForTimeout(600);

    // Select the product from the modal dropdown
    await page.locator('select').first().selectOption({ label: 'Verify T-Shirt' });
    await page.locator('select').nth(1).selectOption('INSTAGRAM_POST');
    await ss(page, 'buy-link-form');

    await page.getByRole('button', { name: /^Create link$/ }).last().click();
    await page.waitForTimeout(2500);
    await page.waitForLoadState('networkidle');
    await ss(page, 'buy-link-created');

    const linkCard = await page.locator('text=Verify T-Shirt').first().isVisible().catch(() => false);
    if (linkCard) pass('Buy link card visible');
    else fail('Buy link card missing');

    // Grab short code from the <code> element
    let shortCode = null;
    for (const el of await page.locator('code').all()) {
      const t = await el.textContent().catch(() => '');
      if (t.includes('/checkout/')) { shortCode = t.split('/').pop()?.trim(); break; }
    }
    if (shortCode) pass(`Short code: ${shortCode}`);
    else fail('Could not extract short code');

    // ── 5: Checkout resolves ─────────────────────────────────────────────
    console.log('\n── 5: Checkout page ──');
    if (shortCode) {
      const page2 = await ctx.newPage();
      await page2.goto(`${API}/checkout/${shortCode}`, { waitUntil: 'networkidle' });
      const body = await page2.textContent('body');
      const json = JSON.parse(body || '{}');
      if (json.code === 0 && json.data?.product?.name === 'Verify T-Shirt') {
        pass(`Checkout API: product="${json.data.product.name}", store="${json.data.store.name}"`);
      } else {
        fail(`Checkout API bad: ${body?.substring(0, 200)}`);
      }
      await ss(page2, 'checkout-api');

      // ── 6: Place order through checkout ─────────────────────────────
      console.log('\n── 6: Place order ──');
      const orderResult = await page2.evaluate(async ({ api, code }) => {
        const r = await fetch(`${api}/checkout/${code}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: 'Test Buyer',
            customerPhone: '+911234567890',
            shippingAddress: { line1: '1 MG Road', city: 'Bangalore' },
            quantity: 1
          })
        });
        return r.json();
      }, { api: API, code: shortCode });

      await page2.close();

      if (orderResult.code === 0) {
        pass(`Order placed: ${orderResult.data.orderNumber}`);
      } else {
        fail(`Order failed: ${JSON.stringify(orderResult)}`);
      }

      // ── 7: Order appears in dashboard ─────────────────────────────
      console.log('\n── 7: Order in dashboard ──');
      await nav(page, 'Orders').click();
      await waitPath(page, '/orders');
      await page.waitForLoadState('networkidle');
      await ss(page, 'orders-with-order');
      pass('Orders page loads');

      const orderNum = orderResult.data?.orderNumber;
      if (orderNum) {
        const visible = await page.locator(`text=${orderNum}`).first().isVisible().catch(() => false);
        if (visible) pass(`Order ${orderNum} visible in orders list`);
        else fail(`Order ${orderNum} NOT visible`);
      }

      // ── 8: Dashboard home shows the order ─────────────────────────
      await nav(page, 'Dashboard').click();
      await waitPath(page, '/');
      await page.waitForLoadState('networkidle');
      await ss(page, 'dashboard-with-data');

      const recentOrders = await page.locator('text=Recent orders').isVisible();
      if (recentOrders) pass('"Recent orders" section on dashboard');
      else fail('"Recent orders" missing');

      // Check if order appears (might be 0 paid, but listed as pending)
      const orderInRecent = await page.locator(`text=${orderNum}`).first().isVisible().catch(() => false);
      if (orderInRecent) pass(`Order ${orderNum} on dashboard home`);
      else fail(`Order ${orderNum} not on dashboard home`);
    }

    // ── 9: Probe all other pages ──────────────────────────────────────
    console.log('\n── 9: Page probes ──');
    const probes = [
      ['/customers', 'Customers'], ['/inbox', 'Inbox'], ['/analytics', 'Analytics'],
      ['/books', 'Books'], ['/pos', 'POS'], ['/settings', 'Settings'],
      ['/automation', 'Automation'], ['/broadcasts', 'Broadcasts'],
    ];
    for (const [p, label] of probes) {
      await nav(page, label).click();
      await waitPath(page, p);
      await page.waitForTimeout(600);
      const h = await page.locator('h1').first().textContent().catch(() => null);
      if (h) pass(`${label}: h1="${h}"`);
      else fail(`${label}: blank or no h1`);
      await ss(page, `page-${label.toLowerCase().replace(' ','')}`);
    }

  } catch (err) {
    fail(`Script error: ${err.message}`);
    console.error(err.stack);
    await ss(page, 'crash').catch(() => {});
  }

  // ── Summary ──────────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════════');
  results.forEach(r => console.log(r));
  if (consoleErrors.length) {
    console.log(`\n⚠️  Browser errors (${consoleErrors.length}):`);
    consoleErrors.slice(0, 6).forEach(e => console.log('   ', e.substring(0, 140)));
  }
  const passed = results.filter(r => r.startsWith('✅')).length;
  const failed = results.filter(r => r.startsWith('❌')).length;
  console.log(`\n${passed} passed · ${failed} failed`);
  console.log(`Screenshots → ${SS_DIR}`);
  await browser.close();
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(e => { console.error(e); process.exit(1); });
