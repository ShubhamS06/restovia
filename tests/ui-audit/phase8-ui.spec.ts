import { expect, request as playwrightRequest, test, type APIRequestContext } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ path: 'apps/server/.env' });

const webURL = process.env.AUDIT_BASE_URL ?? 'http://localhost:5174';
const apiURL = 'http://localhost:4000/api/v1';
const screenshotDir = 'docs/audit/screenshots';
const foodPhotos = ['photo-1547592180-85f173990554','photo-1601050690597-df0568f70950','photo-1544025162-d76694265947','photo-1555939594-58d7cb561ad1','photo-1562967914-608f82629710','photo-1603894584373-5ac82b2ae398','photo-1516684732162-798a0062be99','photo-1668236543090-82eba5ee5976','photo-1589301760014-d929f3979dbc','photo-1509440159596-0249088772ff','photo-1461023058943-07fcbe16d735','photo-1553530666-ba11a7da3888','photo-1553530666-ba11a7da3888','photo-1578985545062-69928b1d9587'];
const sampleDishes = ['Samosa','Veg Spring Rolls','Chicken Tikka','Chicken 65','Hara Bhara Kebab','Dal Makhani','Butter Chicken','Palak Paneer','Chole Bhature','Kadai Paneer','Egg Curry','Veg Biryani','Chicken Dum Biryani','Paneer Biryani','Jeera Rice','Steamed Rice','Masala Dosa','Idli Sambar','Mysore Masala Dosa','Medu Vada','Butter Naan','Garlic Naan','Tandoori Roti','Cold Coffee','Fresh Lime Soda','Mango Lassi','Gulab Jamun','Gajar Halwa','Rasmalai'];
const foodPhotoByDish: Record<string, string> = { 'Butter Chicken':'photo-1603894584373-5ac82b2ae398','Butter Naan':'photo-1509440159596-0249088772ff','Chicken 65':'photo-1562967914-608f82629710','Paneer Tikka':'photo-1547592180-85f173990554','Samosa':'photo-1601050690597-df0568f70950','Chicken Tikka':'photo-1555939594-58d7cb561ad1' };
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const email = `phase8-ui-${suffix}@example.test`;
const slug = `phase8-ui-${suffix}`;
let tenantId = '';

async function data<T>(api: APIRequestContext, method: 'get' | 'post' | 'patch' | 'put', path: string, body?: unknown, token?: string): Promise<T> {
  const response = await api[method](`${apiURL}${path}`, { ...(body === undefined ? {} : { data: body }), ...(token ? { headers: { authorization: `Bearer ${token}` } } : {}) });
  const json = await response.json().catch(() => ({}));
  expect(response.ok(), `${method.toUpperCase()} ${path}: ${JSON.stringify(json)}`).toBeTruthy();
  return json.data as T;
}

test('Phase 8 POS, QR menu, waiter and responsive image states', async ({ page, request }) => {
  test.setTimeout(120_000);
  const api = await playwrightRequest.newContext();
  await mkdir(screenshotDir, { recursive: true });
  const errors: string[] = [];
  const apiErrors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() >= 400 && new URL(response.url()).pathname.startsWith('/api/')) apiErrors.push(`${response.status()} ${response.url()}`); });
  const signup = await data<{ tenant: { id: string; slug: string }; developmentVerificationUrl: string }>(api, 'post', '/auth/register', { name: 'Restrovia Demo Owner', email, password: 'PhaseEight-QA-2026!', tenantName: 'Restrovia Preview Restaurant', tenantSlug: slug });
  tenantId = signup.tenant.id;
  await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/restovia');
  await mongoose.connection.collection('subscriptions').updateOne({ tenantId: new mongoose.Types.ObjectId(tenantId) }, { $set: { status: 'active', trialEndsAt: null, currentPeriodEndsAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) } });
  const verifyToken = new URL(signup.developmentVerificationUrl).searchParams.get('token');
  expect(verifyToken).toBeTruthy();
  await data(api, 'post', '/auth/verify-email', { token: verifyToken });
  const login = await data<{ accessToken: string }>(api, 'post', '/auth/login', { email, password: 'PhaseEight-QA-2026!', tenantSlug: slug });
  const token = login.accessToken;
  const profile = await data<Record<string, unknown>>(api, 'get', '/auth/me', undefined, token);
  const branch = (await data<Array<{ _id: string }>>(api, 'get', '/branches', undefined, token))[0]!;
  await data(api, 'patch', `/branches/${branch._id}`, { state: 'Karnataka' }, token);
  const category = await data<{ _id: string }>(api, 'post', '/categories', { name: 'Popular dishes' }, token);
  const dish = await data<{ _id: string }>(api, 'post', '/products', { categoryId: category._id, name: 'Paneer Tikka', sku: 'P8QA-PANEER', description: 'Tandoor-grilled paneer with coriander chutney and crisp onions.', pricePaise: 24500, gstRateBps: 500, foodType: 'veg', isBestseller: true, imageUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=82' }, token);
  const menuProducts = [dish._id];
  for (let index = 2; index <= 30; index += 1) {
    const name = sampleDishes[index - 2];
    const photoId = foodPhotoByDish[name] ?? foodPhotos[(index - 2) % foodPhotos.length];
    const product = await data<{ _id: string }>(api, 'post', '/products', { categoryId: category._id, name, sku: `P8QA-${String(index).padStart(2, '0')}`, description: 'Freshly prepared with aromatic Indian spices and seasonal ingredients.', pricePaise: (100 + index * 5) * 100, gstRateBps: index % 7 === 0 ? 1200 : 500, foodType: index % 4 === 0 ? 'non-veg' : 'veg', available: true, imageUrl: `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=82` }, token);
    menuProducts.push(product._id);
  }
  await data(api, 'post', '/menus', { name: 'All Day Menu', branchIds: [branch._id], productIds: menuProducts }, token);
  const posTable = await data<{ _id: string }>(api, 'post', '/tables', { branchId: branch._id, name: 'P8QA-POS', capacity: 4, section: 'QA dining' }, token);
  const qrTable = await data<{ _id: string }>(api, 'post', '/tables', { branchId: branch._id, name: 'P8QA-QR', capacity: 2, section: 'QA dining' }, token);
  const ingredient = await data<{ ingredient: { _id: string } }>(api, 'post', '/inventory/items', { branchId: branch._id, name: 'QA Paneer', sku: 'P8QA-STOCK', unit: 'kg', initialQuantity: 40, reorderLevel: 5, unitCostPaise: 12000 }, token);
  await data(api, 'put', '/inventory/recipes', { productId: dish._id, ingredients: [{ ingredientId: ingredient.ingredient._id, quantity: 0.25 }] }, token);
  const posQr = await data<{ url: string }>(api, 'post', `/tables/${qrTable._id}/qr-link`, undefined, token);
  const qrToken = new URL(posQr.url).pathname.split('/').at(-1)!;

  await page.route('**/api/v1/auth/refresh', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: { accessToken: token } }) }));
  await page.route('**/api/v1/auth/me', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: profile }) }));
  await page.goto(`${webURL}/pos`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.pos-product-card')).toHaveCount(30, { timeout: 10_000 });
  await expect(page.getByRole('heading', { name: 'POS terminal' })).toBeVisible();
  await page.locator('.pos-product-card img.product-image').evaluateAll((images) => images.slice(0, 6).forEach((image) => { (image as HTMLImageElement).loading = 'eager'; }));
  await expect.poll(async () => page.locator('.pos-product-card img.product-image').evaluateAll((images) => images.slice(0, 6).every((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)), { timeout: 20_000 }).toBeTruthy();
  for (const viewport of [{ width: 1440, height: 900, name: 'desktop' }, { width: 768, height: 1024, name: 'tablet' }, { width: 390, height: 844, name: 'mobile' }]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.evaluate(() => window.scrollTo(0, 0));
    const geometry = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, offenders: [...document.querySelectorAll<HTMLElement>('body *')].map((element) => ({ element: element.tagName, className: String(element.className), left: Math.round(element.getBoundingClientRect().left), right: Math.round(element.getBoundingClientRect().right), width: Math.round(element.getBoundingClientRect().width) })).filter((item) => item.right > document.documentElement.clientWidth + 2).sort((a, b) => b.right - a.right).slice(0, 8) }));
    if (geometry.scrollWidth > geometry.width) console.log(`Phase 8 ${viewport.name} overflow:`, JSON.stringify(geometry));
    expect(geometry.scrollWidth, `horizontal overflow at ${viewport.name}`).toBeLessThanOrEqual(geometry.width);
    await page.screenshot({ path: `${screenshotDir}/phase8-pos-${viewport.name}.png` });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.pos-product-card').filter({ hasText: 'Paneer Tikka' }).getByRole('button', { name: '+ Add' }).click();
  await page.getByLabel('Table').selectOption(posTable._id);
  await page.getByRole('button', { name: 'Open order' }).click();
  await expect(page.locator('.order-open-chip')).toBeVisible();
  await page.getByRole('button', { name: 'Collect payment & invoice' }).click();
  await expect(page.getByText(/Invoice INV-/)).toBeVisible({ timeout: 10_000 });
  const stockAfterCheckout = await data<Array<{ ingredientId: { _id: string }; quantity: number }>>(api, 'get', `/inventory/items?branchId=${branch._id}`, undefined, token);
  expect(stockAfterCheckout.find((stock) => stock.ingredientId._id === ingredient.ingredient._id)?.quantity).toBe(39.75);
  const ticketsAfterPos = await data<unknown[]>(api, 'get', `/kitchen/tickets?branchId=${branch._id}`, undefined, token);
  expect(ticketsAfterPos.length).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Close' }).click();

  const publicMenu = await data<{ products: Array<{ name: string }> }>(api, 'get', `/public/qr/${qrToken}`);
  expect(publicMenu.products).toHaveLength(30);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webURL}/qr/${qrToken}`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.qr-product-card')).toHaveCount(30, { timeout: 10_000 });
  await page.getByRole('button', { name: 'Customise · Add' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Spice preference').selectOption('Mild');
  await page.getByRole('button', { name: /Add ·/ }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${screenshotDir}/phase8-qr-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  const mobileGeometry = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
  expect(mobileGeometry.scrollWidth, 'QR menu horizontal overflow on mobile').toBeLessThanOrEqual(mobileGeometry.width);
  await page.screenshot({ path: `${screenshotDir}/phase8-qr-mobile.png` });
  await page.getByRole('button', { name: /View your meal/i }).click();
  await page.getByLabel('Your name').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${screenshotDir}/phase8-qr-checkout-mobile.png` });
  await page.getByLabel('Your name').fill('QA Guest');
  await page.getByLabel('Phone').fill('9000000042');
  await page.getByRole('button', { name: 'Send order to kitchen' }).click();
  await expect(page.getByRole('heading', { name: /with the kitchen/i })).toBeVisible({ timeout: 10_000 });
  const ticketsAfterQr = await data<unknown[]>(api, 'get', `/kitchen/tickets?branchId=${branch._id}`, undefined, token);
  expect(ticketsAfterQr.length).toBeGreaterThan(ticketsAfterPos.length);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${webURL}/waiter`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Floor & tables' })).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('P8QA-QR')).toBeVisible();
  await page.screenshot({ path: `${screenshotDir}/phase8-waiter-desktop.png` });
  await page.locator('.waiter-product').first().waitFor();
  await page.locator('img.product-image').evaluateAll((images) => images.forEach((image) => { (image as HTMLImageElement).loading = 'eager'; }));
  await expect.poll(async () => (await page.locator('img.product-image').evaluateAll((images) => images.every((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))), { timeout: 10_000 }).toBeTruthy();
  const imageStatus = await page.locator('img.product-image').evaluateAll((images) => images.map((image) => ({ complete: (image as HTMLImageElement).complete, width: (image as HTMLImageElement).naturalWidth })));
  expect(imageStatus.every((image) => image.complete && image.width > 0), 'product images should load or show their fallback').toBeTruthy();
  await page.goto(`${webURL}/kitchen`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Kitchen tickets' })).toBeVisible({ timeout: 10_000 });
  const queuedLane = page.locator('.kitchen-column').nth(0);
  const preparingLane = page.locator('.kitchen-column').nth(1);
  await expect(queuedLane.getByText('Paneer Tikka', { exact: true })).toBeVisible();
  await queuedLane.getByRole('button', { name: 'Start preparing' }).first().click();
  await expect(preparingLane.getByText('Paneer Tikka', { exact: true })).toBeVisible({ timeout: 10_000 });
  expect(await page.evaluate(() => window.scrollY), 'workspace route navigation resets scroll to the page heading').toBe(0);
  for (const viewport of [{ width: 768, height: 1024, name: 'tablet' }, { width: 390, height: 844, name: 'mobile' }]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const geometry = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(geometry.scrollWidth, `kitchen horizontal overflow at ${viewport.name}`).toBeLessThanOrEqual(geometry.width);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: `${screenshotDir}/phase8-kitchen-desktop.png` });
  expect(apiErrors, 'API failures').toEqual([]);
  expect(errors.filter((error) => !/images\.unsplash\.com/i.test(error)), 'browser errors').toEqual([]);
});

test.afterAll(async () => {
  if (!tenantId) return;
  if (mongoose.connection.readyState === 0) await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/restovia');
  const id = new mongoose.Types.ObjectId(tenantId);
  const collections = await mongoose.default.connection.db!.listCollections().toArray();
  await Promise.all(collections.map((collection) => mongoose.default.connection.db!.collection(collection.name).deleteMany({ tenantId: id })));
  const user = await mongoose.default.connection.collection('users').findOne({ email });
  if (user?._id) await mongoose.default.connection.collection('sessions').deleteMany({ userId: user._id });
  await mongoose.default.connection.collection('users').deleteOne({ email });
  await mongoose.default.connection.collection('tenants').deleteOne({ _id: id });
  await mongoose.disconnect();
});
