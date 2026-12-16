import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const baseURL = process.env.AUDIT_BASE_URL ?? 'http://localhost:5174';
const screenshotDir = 'docs/audit/screenshots';

test('health, routing, responsive layout, browser errors and evidence', async ({ page, request }) => {
  await mkdir(screenshotDir, { recursive: true });
  const findings = { baseURL, backend: {} as Record<string, number | string>, consoleErrors: [] as string[], failedRequests: [] as string[], badResponses: [] as string[], routes: [] as Array<Record<string, string>>, viewports: [] as Array<Record<string, number | boolean>> };
  page.on('console', (message) => { if (message.type() === 'error') findings.consoleErrors.push(message.text()); });
  page.on('pageerror', (error) => findings.consoleErrors.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (req) => findings.failedRequests.push(`${req.method()} ${req.url()} :: ${req.failure()?.errorText ?? 'failed'}`));
  page.on('response', (res) => { if (res.status() >= 400) findings.badResponses.push(`${res.status()} ${res.request().method()} ${res.url()}`); });

  for (const path of ['/health', '/api/v1/health', '/ready']) {
    try { const response = await request.get(`http://localhost:4000${path}`); findings.backend[path] = response.status(); }
    catch (error) { findings.backend[path] = error instanceof Error ? error.message : String(error); }
  }
  const socket = await request.get('http://localhost:4000/socket.io/?EIO=4&transport=polling').catch(() => null);
  findings.backend.socketIo = socket ? socket.status() : 'unreachable';

  for (const path of ['/', '/login', '/register', '/pos', '/waiter', '/kitchen', '/tables', '/operations', '/platform-admin']) {
    await page.goto(`${baseURL}${path}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(150);
    findings.routes.push({ requested: path, actual: new URL(page.url()).pathname, title: await page.title().catch(() => '') });
    const filename = path === '/' ? 'dashboard-desktop.png' : `${path.replaceAll('/', '') || 'home'}-desktop.png`;
    await page.screenshot({ path: `${screenshotDir}/${filename}`, fullPage: true }).catch(() => undefined);
  }

  await page.goto(`${baseURL}/login`, { waitUntil: 'networkidle' });
  const loginFields = await page.locator('input').evaluateAll((inputs) => inputs.map((input) => ({ type: (input as HTMLInputElement).type, label: input.getAttribute('aria-label'), placeholder: (input as HTMLInputElement).placeholder })));
  await page.screenshot({ path: `${screenshotDir}/login-desktop.png`, fullPage: true });
  for (const viewport of [{ width: 1920, height: 1080 }, { width: 1440, height: 900 }, { width: 1366, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto(`${baseURL}/login`, { waitUntil: 'networkidle' });
    const geometry = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, height: document.documentElement.clientHeight, bodyHeight: document.body.scrollHeight, font: getComputedStyle(document.body).fontSize }));
    findings.viewports.push({ ...viewport, horizontalOverflow: geometry.scrollWidth > geometry.width, bodyFontPx: Number.parseFloat(geometry.font), ...geometry });
    await page.screenshot({ path: `${screenshotDir}/login-${viewport.width}x${viewport.height}.png`, fullPage: true });
  }
  await page.goto(`${baseURL}/`, { waitUntil: 'networkidle' });
  await page.screenshot({ path: `${screenshotDir}/dashboard-1920x1080.png`, fullPage: true }).catch(() => undefined);
  console.log(JSON.stringify({ findings, loginFields }, null, 2));
  expect(findings.routes.length).toBeGreaterThan(0);
});
