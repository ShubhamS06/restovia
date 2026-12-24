import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const screenshotDir = 'docs/marketing/screenshots';

test('Restrovia public landing page content, navigation and responsive layout', async ({ page }) => {
  test.setTimeout(60000);
  await mkdir(screenshotDir, { recursive: true });
  const errors: string[] = [];
  const apiErrors: string[] = [];
  await page.route('**/api/v1/auth/refresh', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, error: { code: 'NO_SESSION', message: 'No saved session' } }) }));
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error' && !/images\.unsplash\.com|401 \(Unauthorized\)/i.test(message.text())) errors.push(message.text()); });
  page.on('response', (response) => { const path = new URL(response.url()).pathname; if (response.status() >= 400 && path.startsWith('/api/') && !path.endsWith('/auth/refresh')) apiErrors.push(`${response.status()} ${response.url()}`); });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg');
  await expect(page.getByRole('link', { name: 'Restrovia home' }).locator('svg')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Great restaurants deserve exceptional technology.' })).toBeVisible();
  await expect(page.getByText('One powerful platform to manage every order, every table and every outlet.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Built around the way you serve.' })).toBeAttached();
  await expect(page.getByRole('heading', { name: 'A plan for the next step.' })).toBeAttached();
  await expect(page.locator('.mk-footer')).toBeAttached();
  await expect(page.getByRole('link', { name: 'Start free trial' }).first()).toHaveAttribute('href', '/register');
  await expect(page.locator('.marketing-device-frame img')).toBeVisible();
  await expect.poll(async () => page.locator('.marketing-device-frame img').evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('tab', { name: /Kitchen display/ }).click();
  await expect(page.getByRole('tabpanel')).toContainText('Kitchen display');
  await expect(page.getByRole('tabpanel').locator('img')).toHaveAttribute('alt', /kitchen display/i);
  await page.getByRole('tab', { name: /POS & billing/ }).click();
  await page.getByRole('button', { name: /Yearly/ }).click();
  await expect(page.getByRole('button', { name: /Yearly/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /Monthly/ }).click();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.screenshot({ path: `${screenshotDir}/landing-logo-final-desktop.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'Great restaurants deserve exceptional technology.' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${screenshotDir}/landing-logo-final-mobile.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });

  await page.getByRole('button', { name: /Product/ }).click();
  await expect(page.getByRole('region', { name: 'product menu' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Point of sale/ })).toHaveAttribute('href', '/pos');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: 'product menu' })).toHaveCount(0);
  await page.getByRole('button', { name: /Solutions/ }).click();
  await expect(page.getByRole('region', { name: 'solutions menu' })).toBeVisible();
  await page.getByRole('button', { name: /Pricing/ }).click();
  await expect(page.getByRole('region', { name: 'pricing menu' })).toBeVisible();
  await page.getByRole('link', { name: /See plans/ }).click();
  await expect(page).toHaveURL(/#pricing$/);
  await page.getByRole('link', { name: 'Start free trial' }).first().click();
  await expect(page).toHaveURL(/\/register$/);
  await expect(page.getByRole('heading', { name: 'Create your workspace' })).toBeVisible();
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible();
  await expect(page.locator('.auth-brand svg')).toBeVisible();
  await page.screenshot({ path: `${screenshotDir}/brand-login-final.png`, fullPage: true });
  await page.goto('/app');
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/pos');
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  for (const viewport of [{ width: 1920, height: 1080, name: '1920' }, { width: 1440, height: 900, name: '1440' }, { width: 1024, height: 900, name: '1024' }, { width: 768, height: 1024, name: '768' }, { width: 390, height: 844, name: '390' }, { width: 360, height: 780, name: '360' }]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(dimensions.scrollWidth, `horizontal overflow at ${viewport.width}px`).toBeLessThanOrEqual(dimensions.width);
    if (viewport.name === '390') {
      await page.getByRole('button', { name: 'Open navigation' }).click();
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
      await page.getByRole('link', { name: 'Features', exact: true }).click();
      await expect(page).toHaveURL(/#features$/);
    }
  }

  await page.goto('/');
  await expect.poll(async () => page.locator('.marketing-device-frame img').evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.locator('.marketing-page img').evaluateAll((images) => images.forEach((image) => { (image as HTMLImageElement).loading = 'eager'; }));
  await expect.poll(async () => page.locator('.marketing-page img').evaluateAll((images) => images.filter((image) => !(image as HTMLImageElement).complete || (image as HTMLImageElement).naturalWidth === 0).length)).toBe(0);
  expect(apiErrors).toEqual([]);
  expect(errors).toEqual([]);
});
