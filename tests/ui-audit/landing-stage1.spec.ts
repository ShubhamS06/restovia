import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const screenshotDir = 'docs/marketing/screenshots';

test('Phase 9 Restrovia landing page content, navigation and responsive layout', async ({ page }) => {
  test.setTimeout(60000);
  await mkdir(screenshotDir, { recursive: true });
  const errors: string[] = [];
  const apiErrors: string[] = [];
  await page.route('**/api/v1/auth/refresh', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, error: { code: 'NO_SESSION', message: 'No saved session' } }) }));
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error' && !/images\.unsplash\.com|401 \(Unauthorized\)/i.test(message.text())) errors.push(message.text()); });
  page.on('response', (response) => { const path = new URL(response.url()).pathname; if (response.status() >= 400 && path.startsWith('/api/') && !path.endsWith('/auth/refresh')) apiErrors.push(`${response.status()} ${response.url()}`); });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Your restaurant. Your rules. One platform.' })).toBeVisible();
  await expect(page.getByText('Serve better. Manage smarter. Grow faster.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Everything your service team needs, in one workspace.' })).toBeAttached();
  await expect(page.getByRole('heading', { name: 'Choose the workspace size that fits.' })).toBeAttached();
  await expect(page.locator('.mk-footer')).toBeAttached();
  await expect(page.getByRole('link', { name: 'Start free trial' }).first()).toHaveAttribute('href', '/register');
  await expect(page.locator('.marketing-app-screen img')).toBeVisible();
  await expect.poll(async () => page.locator('.marketing-app-screen img').evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.screenshot({ path: `${screenshotDir}/landing-desktop.png`, fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('heading', { name: 'Your restaurant. Your rules. One platform.' })).toBeVisible();
  await page.screenshot({ path: `${screenshotDir}/landing-mobile.png`, fullPage: true });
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
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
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
  await expect.poll(async () => page.locator('.marketing-app-screen img').evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  expect(apiErrors).toEqual([]);
  expect(errors).toEqual([]);
});
